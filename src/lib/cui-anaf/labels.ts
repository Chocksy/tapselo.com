import type { CompanyInfo } from "./types.ts";
import { companyDisplayRows as rowsForProfile } from "./display-profiles.ts";

export { yn, efacturaRegistryValue, type CompanyDisplayRow } from "./display-common.ts";

export function companyDisplayRows(c: CompanyInfo) {
  return rowsForProfile(c, "full");
}