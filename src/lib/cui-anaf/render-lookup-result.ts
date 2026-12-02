import type { CompanyInfo } from "./types.ts";
import { companyDisplayRows, type CuiDisplayProfile } from "./display-profiles.ts";
import { inactiveRegistryStatus } from "./inactive-status.ts";

export function renderCompanyResultHtml(
  company: CompanyInfo,
  profile: CuiDisplayProfile,
  escapeHtml: (s: string) => string,
): string {
  const status = inactiveRegistryStatus(company);
  const badge =
    profile === "inactive"
      ? `<p class="mb-4 rounded-lg border px-4 py-3 text-sm ${
          status.kind === "inactive"
            ? "border-amber-300 bg-amber-50 text-amber-950"
            : status.kind === "reactivated"
              ? "border-sky-300 bg-sky-50 text-sky-950"
              : "border-border-light bg-surface text-text-secondary"
        }" role="status">${escapeHtml(status.detail)}</p>`
      : profile === "vat_on_cash"
        ? `<p class="mb-4 rounded-lg border border-border-light bg-surface px-4 py-3 text-sm text-text-secondary" role="status">${
            company.vat_on_cash
              ? "ANAF indică că firma aplică sistemul TVA la încasare la data interogării."
              : "ANAF nu marchează firma ca aplicând TVA la încasare la data interogării (poate fi neplătitor de TVA sau în alt regim)."
          }</p>`
        : "";

  const rows = companyDisplayRows(company, profile);
  const dl = rows
    .map(
      (r) =>
        `<dt class="font-semibold text-primary">${escapeHtml(r.label)}</dt><dd class="mt-1 text-text-secondary">${escapeHtml(r.value)}</dd>`,
    )
    .join("");
  return `${badge}<dl class="grid gap-4 sm:grid-cols-2">${dl}</dl>`;
}