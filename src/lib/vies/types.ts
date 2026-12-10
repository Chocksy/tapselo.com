import type { ViesCountryCode } from "./constants.ts";

export type ViesLookupOutcome =
  | {
      ok: true;
      result: ViesCheckResult;
    }
  | {
      ok: false;
      code: ViesErrorCode;
      message: string;
    };

export type ViesErrorCode =
  | "invalid_input"
  | "vies_unavailable"
  | "rate_limit"
  | "network"
  | "bad_response";

export type ViesResultStatus = "valid" | "invalid" | "unavailable";

export interface ViesCheckResult {
  status: ViesResultStatus;
  countryCode: ViesCountryCode;
  vatNumber: string;
  /** ISO-ish timestamp from VIES. */
  requestDate: string;
  valid: boolean;
  requestIdentifier: string;
  name: string | null;
  address: string | null;
  /** User-facing detail for unavailable / edge cases. */
  detail: string;
}