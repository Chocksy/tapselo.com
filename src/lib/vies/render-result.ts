import type { ViesCheckResult } from "./types.ts";
import { VIES_PUBLIC_PAGE_URL } from "./constants.ts";
import { internalPath } from "../internal-url.ts";

function formatRequestDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("ro-RO", {
    timeZone: "Europe/Bucharest",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(d);
}

export function renderViesResultHtml(
  result: ViesCheckResult,
  escapeHtml: (s: string) => string,
): string {
  const statusLabel =
    result.status === "valid"
      ? "Valid"
      : result.status === "invalid"
        ? "Invalid"
        : "Serviciul nu răspunde";

  const badgeClass =
    result.status === "valid"
      ? "border-emerald-300 bg-emerald-50 text-emerald-950"
      : result.status === "invalid"
        ? "border-amber-300 bg-amber-50 text-amber-950"
        : "border-sky-300 bg-sky-50 text-sky-950";

  const rows: Array<{ label: string; value: string }> = [
    { label: "Țară", value: result.countryCode },
    { label: "Număr TVA (fără prefix)", value: result.vatNumber },
    { label: "Cod complet", value: `${result.countryCode}${result.vatNumber}` },
    { label: "Data cererii (VIES)", value: formatRequestDate(result.requestDate) },
  ];

  if (result.requestIdentifier) {
    rows.push({ label: "Număr de consultare", value: result.requestIdentifier });
  }

  if (result.name) rows.push({ label: "Denumire publicată", value: result.name });
  if (result.address) rows.push({ label: "Adresă publicată", value: result.address });

  const dl = rows
    .map(
      (r) =>
        `<dt class="font-semibold text-primary">${escapeHtml(r.label)}</dt><dd class="mt-1 text-text-secondary">${escapeHtml(r.value)}</dd>`,
    )
    .join("");

  const nameNote =
  result.status === "valid" && !result.name && !result.address
    ? `<p class="mt-4 text-sm text-text-secondary">Statul membru nu publică denumirea sau adresa în VIES pentru acest număr.</p>`
    : "";

  const footer = `<p class="mt-6 text-sm text-text-secondary">Datele provin din <a href="${escapeHtml(VIES_PUBLIC_PAGE_URL)}" target="_blank" rel="noopener noreferrer" class="font-semibold text-accent underline-offset-2 hover:underline">serviciul oficial VIES</a> al Comisiei Europene, nu dintr-o bază de date Tapselo. Pentru firme din România, vedeți și <a href="${escapeHtml(internalPath("/unelte/verificare-cui/"))}" class="font-semibold text-accent underline-offset-2 hover:underline">verificarea CUI ANAF</a>.</p>`;

  return `<p class="mb-4 rounded-lg border px-4 py-3 text-sm font-semibold ${badgeClass}" role="status">${escapeHtml(statusLabel)}</p>
<p class="mb-4 text-sm text-text-secondary">${escapeHtml(result.detail)}</p>
<dl class="grid gap-4 sm:grid-cols-2">${dl}</dl>${nameNote}${footer}`;
}