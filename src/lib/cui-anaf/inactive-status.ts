import type { CompanyInfo } from "./types.ts";

const dash = (v: string | null | undefined) => (v && v.trim() ? v.trim() : null);

export type InactiveRegistryKind = "inactive" | "reactivated" | "not_listed";

export interface InactiveRegistryStatus {
  kind: InactiveRegistryKind;
  /** Short label for result tables, e.g. „În registrul inactivilor”. */
  headline: string;
  detail: string;
}

/** Interprets ANAF PlatitorTvaRest `stare_inactiv` for shop-facing copy. */
export function inactiveRegistryStatus(c: CompanyInfo): InactiveRegistryStatus {
  if (c.inactive) {
    const declared = dash(c.inactive_since) ?? dash(c.inactive_published_on);
    const detail = declared
      ? `Firma apare ca inactivă în datele publice ANAF la data interogării (publicare/înregistrare: ${declared}).`
      : "Firma apare ca inactivă în datele publice ANAF la data interogării.";
    return { kind: "inactive", headline: "În registrul contribuabililor inactivi", detail };
  }
  const reactivated = dash(c.inactive_reactivated_on);
  if (reactivated) {
    return {
      kind: "reactivated",
      headline: "Reactivată (nu mai este inactivă)",
      detail: `ANAF indică o dată de reactivare: ${reactivated}. Verificați întotdeauna la data facturii dacă furnizorul era încă inactiv.`,
    };
  }
  return {
    kind: "not_listed",
    headline: "Nu apare ca inactivă",
    detail: "La data interogării, ANAF nu marchează firma ca inactivă în registrul contribuabililor inactivi/reactivați.",
  };
}