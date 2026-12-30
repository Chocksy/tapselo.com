// Server side of /api/efactura/pdf (Pages Function): upload → invoice XML → ANAF converter → PDF.
// Nothing is stored or logged; the XML goes to ANAF only to render the PDF.

import { jsonResponse } from "../cui-anaf/proxy.ts";
import { AnafRequestThrottle } from "../cui-anaf/throttle.ts";
import { classifyAnafResponse, converterUrl } from "./anaf-response.ts";
import {
  ANAF_TIMEOUT_MS,
  MAX_UPLOAD_BYTES,
  MSG_ANAF_INVALID,
  MSG_ANAF_REJECTED,
  MSG_ANAF_UNAVAILABLE,
  MSG_BAD_METHOD,
  MSG_RATE_LIMIT,
  MSG_TOO_LARGE,
  VALIDATION_HEADER,
  VALIDATION_MESSAGES_HEADER,
} from "./constants.ts";
import { pdfFilename, readInvoiceInput, type EfacturaDocType } from "./input.ts";

export interface EfacturaPdfDeps {
  fetch: typeof fetch;
  throttle: AnafRequestThrottle;
  timeoutMs?: number;
}

export type AnafCallResult =
  | { kind: "pdf"; pdf: Uint8Array }
  | { kind: "errors"; messages: string[] }
  | { kind: "rejected" }
  | { kind: "unavailable" };

export type ConvertResult =
  | { ok: true; pdf: Uint8Array; validated: boolean; validationMessages: string[] }
  | { ok: false; status: number; error: string; details: string[] };

const NO_STORE = { "Cache-Control": "no-store" };

export function errorResponse(status: number, error: string, details: string[] = [], headers: Record<string, string> = {}): Response {
  return jsonResponse({ error, details }, status, { ...NO_STORE, ...headers });
}

export async function callAnafConverter(
  xml: Uint8Array,
  docType: EfacturaDocType,
  skipValidation: boolean,
  deps: EfacturaPdfDeps,
): Promise<AnafCallResult> {
  await deps.throttle.acquire();
  let res: Response;
  let body: Uint8Array;
  try {
    res = await deps.fetch(converterUrl(docType, skipValidation), {
      method: "POST",
      headers: { "Content-Type": "text/plain", Accept: "application/pdf, application/json" },
      body: xml,
      signal: AbortSignal.timeout(deps.timeoutMs ?? ANAF_TIMEOUT_MS),
    });
    body = new Uint8Array(await res.arrayBuffer());
  } catch {
    return { kind: "unavailable" };
  }
  const outcome = classifyAnafResponse(body);
  if (outcome.kind === "pdf") return { kind: "pdf", pdf: body };
  if (outcome.kind === "errors") return outcome;
  if (outcome.kind === "rejected") return { kind: "rejected" };
  return { kind: "unavailable" };
}

function dedupe(list: string[]): string[] {
  return [...new Set(list)];
}

/**
 * Validating path first; /DA (no validation) only when that returned no PDF.
 * A network failure or timeout is not retried on /DA: ANAF is down, not the invoice.
 */
export async function convertInvoiceXml(
  xml: Uint8Array,
  docType: EfacturaDocType,
  deps: EfacturaPdfDeps,
): Promise<ConvertResult> {
  const first = await callAnafConverter(xml, docType, false, deps);
  if (first.kind === "pdf") return { ok: true, pdf: first.pdf, validated: true, validationMessages: [] };
  if (first.kind === "unavailable") return { ok: false, status: 502, error: MSG_ANAF_UNAVAILABLE, details: [] };

  const validationMessages = first.kind === "errors" ? first.messages : [];
  const second = await callAnafConverter(xml, docType, true, deps);
  if (second.kind === "pdf") return { ok: true, pdf: second.pdf, validated: false, validationMessages };

  const details = dedupe([...validationMessages, ...(second.kind === "errors" ? second.messages : [])]);
  if (first.kind === "errors" || second.kind === "errors") {
    return { ok: false, status: 422, error: MSG_ANAF_INVALID, details };
  }
  if (first.kind === "rejected" || second.kind === "rejected") {
    return { ok: false, status: 502, error: MSG_ANAF_REJECTED, details };
  }
  return { ok: false, status: 502, error: MSG_ANAF_UNAVAILABLE, details };
}

/** Header-safe (ASCII) list of ANAF messages, capped so the header stays small. */
export function encodeValidationMessages(messages: string[], maxChars = 4000): string {
  let list = messages.slice(0, 5);
  let out = encodeURIComponent(JSON.stringify(list));
  while (out.length > maxChars && list.length > 0) {
    list = list.slice(0, -1);
    out = encodeURIComponent(JSON.stringify(list));
  }
  return out;
}

export async function handleEfacturaPdfPost(request: Request, deps: EfacturaPdfDeps): Promise<Response> {
  if (request.method !== "POST") {
    return errorResponse(405, MSG_BAD_METHOD, [], { Allow: "POST" });
  }
  const declared = Number(request.headers.get("Content-Length") ?? "0");
  if (declared > MAX_UPLOAD_BYTES) return errorResponse(413, MSG_TOO_LARGE);

  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.length > MAX_UPLOAD_BYTES) return errorResponse(413, MSG_TOO_LARGE);

  const input = readInvoiceInput(bytes);
  if (!input.ok) return errorResponse(400, input.error);

  if (deps.throttle.retryAfterSeconds() > 0) {
    return errorResponse(429, MSG_RATE_LIMIT, [], { "Retry-After": "1" });
  }

  const result = await convertInvoiceXml(input.xml, input.docType, deps);
  if (!result.ok) return errorResponse(result.status, result.error, result.details);

  const headers: Record<string, string> = {
    "Content-Type": "application/pdf",
    "Content-Disposition": `attachment; filename="${pdfFilename(input.invoiceNumber, input.docType)}"`,
    "X-Content-Type-Options": "nosniff",
    "X-Robots-Tag": "noindex",
    [VALIDATION_HEADER]: result.validated ? "validated" : "skipped",
    ...NO_STORE,
  };
  if (!result.validated && result.validationMessages.length > 0) {
    headers[VALIDATION_MESSAGES_HEADER] = encodeValidationMessages(result.validationMessages);
  }
  return new Response(result.pdf, { status: 200, headers });
}
