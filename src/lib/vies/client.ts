import type { ViesCheckResult, ViesErrorCode, ViesLookupOutcome } from "./types.ts";
import { VIES_CLIENT_COOLDOWN_MS, VIES_LOOKUP_TIMEOUT_MS } from "./constants.ts";
import {
  MSG_VIES_BAD_RESPONSE,
  MSG_VIES_INVALID_INPUT,
  MSG_VIES_UNAVAILABLE,
} from "./parse.ts";

export const VIES_MESSAGES: Record<ViesErrorCode, string> = {
  invalid_input: MSG_VIES_INVALID_INPUT,
  vies_unavailable: MSG_VIES_UNAVAILABLE,
  rate_limit: "Prea multe verificări. Așteptați câteva secunde și încercați din nou.",
  network: "Nu am putut contacta serverul. Verificați conexiunea și încercați din nou.",
  bad_response: MSG_VIES_BAD_RESPONSE,
};

export interface ViesLookupPayload {
  countryCode: string;
  vatNumber: string;
  requesterMemberStateCode?: string;
  requesterNumber?: string;
}

type ApiErrorBody = { error?: string; code?: string };

function mapApiError(status: number, body: ApiErrorBody | null): ViesLookupOutcome {
  const code = (body?.code ?? "bad_response") as ViesErrorCode;
  if (code in VIES_MESSAGES) {
    return { ok: false, code, message: body?.error ?? VIES_MESSAGES[code] };
  }
  if (status === 429) {
    return { ok: false, code: "rate_limit", message: VIES_MESSAGES.rate_limit };
  }
  if (status === 400) {
    return { ok: false, code: "invalid_input", message: body?.error ?? VIES_MESSAGES.invalid_input };
  }
  if (status >= 500) {
    return { ok: false, code: "vies_unavailable", message: body?.error ?? VIES_MESSAGES.vies_unavailable };
  }
  return { ok: false, code: "bad_response", message: VIES_MESSAGES.bad_response };
}

async function readApiError(res: Response): Promise<ApiErrorBody | null> {
  const type = res.headers.get("content-type") ?? "";
  if (!type.includes("json")) return null;
  try {
    return (await res.json()) as ApiErrorBody;
  } catch {
    return null;
  }
}

let lastSubmitAt = 0;

export function clientCooldownRemainingMs(now = Date.now()): number {
  const elapsed = now - lastSubmitAt;
  return Math.max(0, VIES_CLIENT_COOLDOWN_MS - elapsed);
}

/** Browser lookup via same-origin Pages Function (VIES has no usable CORS for browsers). */
export async function lookupViesViaApi(
  payload: ViesLookupPayload,
  apiBase = "/api",
  fetchFn: typeof fetch = fetch,
): Promise<ViesLookupOutcome> {
  const wait = clientCooldownRemainingMs();
  if (wait > 0) {
    const sec = Math.ceil(wait / 1000);
    return {
      ok: false,
      code: "rate_limit",
      message: `Așteptați ${sec} secunde între verificări, apoi încercați din nou.`,
    };
  }

  const base = apiBase.replace(/\/+$/, "");
  const url = `${base}/vies/check`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), VIES_LOOKUP_TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetchFn(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
  } catch {
    clearTimeout(timer);
    return { ok: false, code: "network", message: VIES_MESSAGES.network };
  }
  clearTimeout(timer);

  lastSubmitAt = Date.now();

  if (!res.ok) {
    const body = await readApiError(res);
    return mapApiError(res.status, body);
  }

  try {
    const result = (await res.json()) as ViesCheckResult;
    if (!result || typeof result.valid !== "boolean" || !result.countryCode) {
      return { ok: false, code: "bad_response", message: VIES_MESSAGES.bad_response };
    }
    return { ok: true, result };
  } catch {
    return { ok: false, code: "bad_response", message: VIES_MESSAGES.bad_response };
  }
}