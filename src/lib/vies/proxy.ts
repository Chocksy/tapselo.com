// Server-side VIES proxy for tapselo.com (Pages Function). No persistence of checked VAT numbers.

import { AnafRequestThrottle } from "../cui-anaf/throttle.ts";
import {
  VIES_CHECK_TEST_URL,
  VIES_CHECK_URL,
  VIES_LOOKUP_TIMEOUT_MS,
  VIES_MIN_MS_BETWEEN_REQUESTS,
} from "./constants.ts";
import { normalizeRequester, parseVatInput } from "./normalize.ts";
import {
  interpretViesResponseText,
  MSG_VIES_BAD_RESPONSE,
  MSG_VIES_INVALID_INPUT,
  MSG_VIES_UNAVAILABLE,
} from "./parse.ts";
import type { ViesCheckResult, ViesErrorCode } from "./types.ts";

export const MSG_BAD_METHOD = "Metodă neacceptată.";
export const MSG_RATE_LIMIT = "Prea multe verificări. Așteptați câteva secunde și încercați din nou.";

const globalThrottle = new AnafRequestThrottle(VIES_MIN_MS_BETWEEN_REQUESTS);

export function jsonResponse(
  body: unknown,
  status: number,
  extraHeaders: Record<string, string> = {},
): Response {
  const text = JSON.stringify(body).replace(/</g, "\\u003c");
  return new Response(text, {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

export function proxyError(
  code: ViesErrorCode,
  message: string,
  status: number,
  headers: Record<string, string> = {},
): Response {
  return jsonResponse({ error: message, code }, status, headers);
}

export interface ViesCheckBody {
  countryCode?: string;
  vatNumber?: string;
  requesterMemberStateCode?: string;
  requesterNumber?: string;
  /** When true, call the EC test service (CI / dev only). */
  testService?: boolean;
}

export interface ViesProxyDeps {
  fetch: typeof fetch;
  throttle?: AnafRequestThrottle;
  checkUrl?: string;
  testCheckUrl?: string;
}

function buildEcPayload(parsed: ReturnType<typeof parseVatInput>, body: ViesCheckBody): Record<string, string> {
  if (!parsed) throw new Error("invalid");
  const out: Record<string, string> = {
    countryCode: parsed.countryCode,
    vatNumber: parsed.vatNumber,
  };
  const requester = normalizeRequester(body.requesterMemberStateCode ?? "", body.requesterNumber ?? "");
  if (requester) {
    out.requesterMemberStateCode = requester.countryCode;
    out.requesterNumber = requester.vatNumber;
  }
  return out;
}

export async function fetchViesCheck(
  body: ViesCheckBody,
  deps: ViesProxyDeps,
): Promise<
  | { ok: true; result: ViesCheckResult }
  | { ok: false; status: number; error: string; code: ViesErrorCode }
> {
  const parsed = parseVatInput(body.countryCode ?? "", body.vatNumber ?? "");
  if (!parsed) {
    return { ok: false, status: 400, error: MSG_VIES_INVALID_INPUT, code: "invalid_input" };
  }

  const throttle = deps.throttle ?? globalThrottle;
  const retry = throttle.retryAfterSeconds();
  if (retry > 0) {
    return { ok: false, status: 429, error: MSG_RATE_LIMIT, code: "rate_limit" };
  }

  let ecPayload: Record<string, string>;
  try {
    ecPayload = buildEcPayload(parsed, body);
  } catch {
    return { ok: false, status: 400, error: MSG_VIES_INVALID_INPUT, code: "invalid_input" };
  }

  const useTest = body.testService === true;
  const url = useTest ? (deps.testCheckUrl ?? VIES_CHECK_TEST_URL) : (deps.checkUrl ?? VIES_CHECK_URL);

  await throttle.acquire();

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), VIES_LOOKUP_TIMEOUT_MS);
  let res: Response;
  try {
    res = await deps.fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(ecPayload),
      signal: controller.signal,
    });
  } catch {
    clearTimeout(timer);
    return { ok: false, status: 503, error: MSG_VIES_UNAVAILABLE, code: "vies_unavailable" };
  }
  clearTimeout(timer);

  const text = await res.text();
  if (!res.ok) {
    return { ok: false, status: 503, error: MSG_VIES_UNAVAILABLE, code: "vies_unavailable" };
  }

  const interpreted = interpretViesResponseText(text, parsed);
  if ("kind" in interpreted && interpreted.kind === "failure") {
    const code: ViesErrorCode =
      interpreted.code === "bad_response" ? "bad_response" : "vies_unavailable";
    const status = code === "bad_response" ? 502 : 503;
    return {
      ok: false,
      status,
      error: interpreted.message,
      code,
    };
  }

  return { ok: true, result: interpreted };
}

export async function handleViesCheckPost(
  request: Request,
  deps: ViesProxyDeps,
): Promise<Response> {
  if (request.method !== "POST") {
    return proxyError("invalid_input", MSG_BAD_METHOD, 405);
  }

  let body: ViesCheckBody;
  try {
    body = (await request.json()) as ViesCheckBody;
  } catch {
    return proxyError("invalid_input", MSG_VIES_INVALID_INPUT, 400);
  }

  if (body.testService === true && !allowTestService(request)) {
    return proxyError("invalid_input", MSG_VIES_INVALID_INPUT, 400);
  }

  const outcome = await fetchViesCheck(body, deps);
  if (!outcome.ok) {
    const headers: Record<string, string> = {};
    if (outcome.code === "rate_limit") {
      headers["Retry-After"] = String(Math.max(1, deps.throttle?.retryAfterSeconds() ?? 1));
    }
    return proxyError(outcome.code, outcome.error, outcome.status, headers);
  }

  return jsonResponse(outcome.result, 200);
}

/** Test service only in local preview/dev or when explicitly enabled in the worker. */
function allowTestService(request: Request): boolean {
  const host = new URL(request.url).hostname;
  if (host === "127.0.0.1" || host === "localhost") return true;
  return (globalThis as { VIES_ALLOW_TEST?: boolean }).VIES_ALLOW_TEST === true;
}