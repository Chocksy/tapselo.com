import { VIES_COUNTRY_CODES, type ViesCountryCode } from "./constants.ts";

const COUNTRY_SET = new Set<string>(VIES_COUNTRY_CODES);

export function isViesCountryCode(code: string): code is ViesCountryCode {
  return COUNTRY_SET.has(code.toUpperCase());
}

/** Keep only characters commonly present in VAT numbers (no country prefix). */
export function normalizeVatDigits(raw: string): string {
  return raw.replace(/[^0-9A-Za-z+*]/g, "").toUpperCase();
}

export interface ParsedVatInput {
  countryCode: ViesCountryCode;
  vatNumber: string;
}

/**
 * Accepts «DE123456789», «de 123 456 789» or separate country + number fields.
 */
export function parseVatInput(countryRaw: string, numberRaw: string): ParsedVatInput | null {
  const trimmedNumber = numberRaw.trim();
  const trimmedCountry = countryRaw.trim().toUpperCase();

  if (/^[A-Z]{2}/.test(trimmedNumber) && trimmedNumber.length > 2) {
    const prefix = trimmedNumber.slice(0, 2).toUpperCase();
    const rest = normalizeVatDigits(trimmedNumber.slice(2));
    if (isViesCountryCode(prefix) && rest.length > 0) {
      return { countryCode: prefix, vatNumber: rest };
    }
  }

  if (!isViesCountryCode(trimmedCountry)) return null;
  const digits = normalizeVatDigits(trimmedNumber);
  if (digits.length === 0) return null;
  return { countryCode: trimmedCountry, vatNumber: digits };
}

export function normalizeRequester(countryRaw: string, numberRaw: string): ParsedVatInput | null {
  const c = countryRaw.trim();
  const n = numberRaw.trim();
  if (!c && !n) return null;
  return parseVatInput(c, n);
}