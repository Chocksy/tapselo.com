import { ANAF_OPERATOR_REGISTERS_URL } from "../cui-anaf/constants.ts";

/** Official European Commission VIES REST endpoints (VoW). */
export const VIES_CHECK_URL =
  "https://ec.europa.eu/taxation_customs/vies/rest-api/check-vat-number";
export const VIES_CHECK_TEST_URL =
  "https://ec.europa.eu/taxation_customs/vies/rest-api/check-vat-test-service";

export const VIES_PUBLIC_PAGE_URL = "https://ec.europa.eu/taxation_customs/vies/";

export const ANAF_VAT_REGISTRY_URL = ANAF_OPERATOR_REGISTERS_URL;

/** Minimum gap between user submits in the browser (client cooldown). */
export const VIES_CLIENT_COOLDOWN_MS = 5_000;

/** Serializes outbound VIES calls per isolate (server). */
export const VIES_MIN_MS_BETWEEN_REQUESTS = 2_000;

export const VIES_LOOKUP_TIMEOUT_MS = 20_000;

/** Member states supported by VIES (prefix on the VAT number). EL = Greece; XI = Northern Ireland (goods). */
export const VIES_COUNTRY_CODES = [
  "AT",
  "BE",
  "BG",
  "CY",
  "CZ",
  "DE",
  "DK",
  "EE",
  "EL",
  "ES",
  "FI",
  "FR",
  "HR",
  "HU",
  "IE",
  "IT",
  "LT",
  "LU",
  "LV",
  "MT",
  "NL",
  "PL",
  "PT",
  "RO",
  "SE",
  "SI",
  "SK",
  "XI",
] as const;

export type ViesCountryCode = (typeof VIES_COUNTRY_CODES)[number];

export const VIES_COUNTRY_LABELS: Record<ViesCountryCode, string> = {
  AT: "Austria",
  BE: "Belgia",
  BG: "Bulgaria",
  CY: "Cipru",
  CZ: "Cehia",
  DE: "Germania",
  DK: "Danemarca",
  EE: "Estonia",
  EL: "Grecia",
  ES: "Spania",
  FI: "Finlanda",
  FR: "Franța",
  HR: "Croația",
  HU: "Ungaria",
  IE: "Irlanda",
  IT: "Italia",
  LT: "Lituania",
  LU: "Luxemburg",
  LV: "Letonia",
  MT: "Malta",
  NL: "Țările de Jos",
  PL: "Polonia",
  PT: "Portugalia",
  RO: "România",
  SE: "Suedia",
  SI: "Slovenia",
  SK: "Slovacia",
  XI: "Irlanda de Nord (mărfuri)",
};