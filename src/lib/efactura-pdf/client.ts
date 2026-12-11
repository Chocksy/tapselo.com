// Browser side of the e-Factura → PDF tool: posts the file to /api/efactura/pdf and reads the answer.

import { MAX_UPLOAD_BYTES, MSG_ANAF_UNAVAILABLE, MSG_TOO_LARGE, VALIDATION_HEADER, VALIDATION_MESSAGES_HEADER } from "./constants.ts";

export const EFACTURA_PDF_ENDPOINT = "/api/efactura/pdf";
export const ACCEPTED_EXTENSIONS = [".xml", ".zip"];
export const MSG_NETWORK = "Nu am putut trimite fișierul. Verifică conexiunea la internet și încearcă din nou.";
export const MSG_WRONG_EXTENSION = "Alege un fișier .xml (e-Factura) sau .zip (descărcat din SPV).";

export type ConvertOutcome =
  | { ok: true; blob: Blob; filename: string; validated: boolean; validationMessages: string[] }
  | { ok: false; error: string; details: string[] };

export function hasAcceptedExtension(name: string): boolean {
  const lower = name.toLowerCase();
  return ACCEPTED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

/** filename="factura-X.pdf" from Content-Disposition; falls back to the upload name. */
export function filenameFromDisposition(header: string | null, uploadName: string): string {
  const m = /filename="?([^";]+)"?/i.exec(header ?? "");
  if (m) return m[1];
  const base = uploadName.replace(/\.(xml|zip)$/i, "") || "factura";
  return `${base}.pdf`;
}

export function decodeValidationMessages(header: string | null): string[] {
  if (!header) return [];
  try {
    const list = JSON.parse(decodeURIComponent(header));
    return Array.isArray(list) ? list.filter((m): m is string => typeof m === "string") : [];
  } catch {
    return [];
  }
}

/** Checks done before upload (the server repeats them). */
export function precheckFile(file: { name: string; size: number }): string | null {
  if (!hasAcceptedExtension(file.name)) return MSG_WRONG_EXTENSION;
  if (file.size > MAX_UPLOAD_BYTES) return MSG_TOO_LARGE;
  return null;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function convertFileViaApi(
  file: Blob & { name: string },
  endpoint = EFACTURA_PDF_ENDPOINT,
  fetchImpl: typeof fetch = fetch,
): Promise<ConvertOutcome> {
  for (let attempt = 0; attempt < 4; attempt++) {
    let res: Response;
    try {
      res = await fetchImpl(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/octet-stream" },
        body: file,
      });
    } catch {
      return { ok: false, error: MSG_NETWORK, details: [] };
    }

    if (res.status === 429 && attempt < 3) {
      const wait = Number(res.headers.get("Retry-After") ?? "1");
      await sleep((Number.isFinite(wait) && wait > 0 ? wait : 1) * 1000 + 200);
      continue;
    }

    if (res.ok && (res.headers.get("Content-Type") ?? "").startsWith("application/pdf")) {
      return {
        ok: true,
        blob: await res.blob(),
        filename: filenameFromDisposition(res.headers.get("Content-Disposition"), file.name),
        validated: res.headers.get(VALIDATION_HEADER) !== "skipped",
        validationMessages: decodeValidationMessages(res.headers.get(VALIDATION_MESSAGES_HEADER)),
      };
    }

    try {
      const body = (await res.json()) as { error?: unknown; details?: unknown };
      const details = Array.isArray(body.details) ? body.details.filter((d): d is string => typeof d === "string") : [];
      return { ok: false, error: typeof body.error === "string" ? body.error : MSG_ANAF_UNAVAILABLE, details };
    } catch {
      return { ok: false, error: MSG_ANAF_UNAVAILABLE, details: [] };
    }
  }
  return { ok: false, error: MSG_ANAF_UNAVAILABLE, details: [] };
}
