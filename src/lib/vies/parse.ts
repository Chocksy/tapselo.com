import type { ViesCountryCode } from "./constants.ts";
import type { ViesCheckResult, ViesResultStatus } from "./types.ts";

const PLACEHOLDER = /^(---|\*+)$/;

export function viesFieldPublished(value: string | undefined | null): string | null {
  if (value == null) return null;
  const t = value.trim();
  if (!t || PLACEHOLDER.test(t)) return null;
  return t;
}

type ViesRawSuccess = {
  countryCode?: string;
  vatNumber?: string;
  requestDate?: string;
  valid?: boolean;
  requestIdentifier?: string;
  name?: string;
  address?: string;
};

type ViesRawErrorWrapper = { error?: string; message?: string };
type ViesRawFailure = {
  actionSucceed?: boolean;
  errorWrappers?: ViesRawErrorWrapper[];
};

const UNAVAILABLE_ERRORS = new Set([
  "SERVICE_UNAVAILABLE",
  "MS_UNAVAILABLE",
  "MS_MAX_CONCURRENT_REQ",
  "GLOBAL_MAX_CONCURRENT_REQ",
  "TIMEOUT",
  "SERVER_BUSY",
]);

const BLOCKED_ERRORS = new Set(["IP_BLOCKED", "VAT_BLOCKED"]);

export const MSG_VIES_UNAVAILABLE =
  "Serviciul statului membru nu răspunde sau este temporar indisponibil. Nu înseamnă că numărul este invalid; reîncercați peste câteva minute.";
export const MSG_VIES_BLOCKED =
  "Serviciul VIES a refuzat cererea (limită temporară sau model de utilizare). Așteptați câteva minute și încercați din nou, fără a repeta aceeași verificare în buclă.";
export const MSG_VIES_INVALID_INPUT = "Selectați țara și introduceți numărul de TVA fără prefix, sau lipiți un cod complet (ex. DE123456789).";
export const MSG_VIES_BAD_RESPONSE = "Nu am putut interpreta răspunsul serviciului VIES. Reîncercați peste câteva minute.";

function unavailableDetail(code: string, message?: string): string {
  if (BLOCKED_ERRORS.has(code)) return MSG_VIES_BLOCKED;
  if (UNAVAILABLE_ERRORS.has(code)) return MSG_VIES_UNAVAILABLE;
  if (message && message.trim().length > 0) return MSG_VIES_UNAVAILABLE;
  return MSG_VIES_UNAVAILABLE;
}

export function interpretViesResponseText(
  text: string,
  fallback: { countryCode: ViesCountryCode; vatNumber: string },
): ViesCheckResult | { kind: "failure"; code: string; message: string } {
  let json: unknown;
  try {
    json = JSON.parse(text) as ViesRawSuccess & ViesRawFailure;
  } catch {
    return { kind: "failure", code: "bad_response", message: MSG_VIES_BAD_RESPONSE };
  }

  const fail = json as ViesRawFailure;
  if (fail.actionSucceed === false && Array.isArray(fail.errorWrappers) && fail.errorWrappers.length > 0) {
    const first = fail.errorWrappers[0];
    const code = (first.error ?? "SERVICE_UNAVAILABLE").toUpperCase();
    return { kind: "failure", code, message: unavailableDetail(code, first.message) };
  }

  const body = json as ViesRawSuccess;
  if (typeof body.valid !== "boolean") {
    return { kind: "failure", code: "bad_response", message: MSG_VIES_BAD_RESPONSE };
  }

  const countryCode = (body.countryCode ?? fallback.countryCode).toUpperCase() as ViesCountryCode;
  const vatNumber = body.vatNumber ?? fallback.vatNumber;
  const valid = body.valid;
  const status: ViesResultStatus = valid ? "valid" : "invalid";

  return {
    status,
    countryCode,
    vatNumber,
    requestDate: body.requestDate ?? new Date().toISOString(),
    valid,
    requestIdentifier: (body.requestIdentifier ?? "").trim(),
    name: viesFieldPublished(body.name),
    address: viesFieldPublished(body.address),
    detail: valid
      ? "Numărul apare ca valid în serviciul oficial VIES la data cererii."
      : "Codul nu apare ca valid în VIES la această dată (nu înseamnă automat că partenerul nu există). Verificați cu partenerul și cu documentele primite.",
  };
}