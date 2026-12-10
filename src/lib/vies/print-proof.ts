import type { ViesCheckResult } from "./types.ts";
import { VIES_PUBLIC_PAGE_URL } from "./constants.ts";

function formatRequestDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("ro-RO", {
    timeZone: "Europe/Bucharest",
    dateStyle: "full",
    timeStyle: "medium",
  }).format(d);
}

export function viesProofDocumentHtml(result: ViesCheckResult, printedAt = new Date()): string {
  const status =
    result.status === "valid" ? "Valid" : result.status === "invalid" ? "Invalid" : "Serviciul nu răspunde";
  const rows = [
    ["Rezultat VIES", status],
    ["Țară", result.countryCode],
    ["Număr TVA", `${result.countryCode}${result.vatNumber}`],
    ["Data cererii VIES", formatRequestDate(result.requestDate)],
    ["Tipărit la", formatRequestDate(printedAt.toISOString())],
  ];
  if (result.requestIdentifier) rows.push(["Număr de consultare", result.requestIdentifier]);
  if (result.name) rows.push(["Denumire publicată", result.name]);
  if (result.address) rows.push(["Adresă publicată", result.address]);

  const bodyRows = rows
    .map(
      ([k, v]) =>
        `<tr><th style="text-align:left;padding:6px 10px;border:1px solid #ccc;background:#f7f7f7;">${escape(k)}</th><td style="padding:6px 10px;border:1px solid #ccc;">${escape(v)}</td></tr>`,
    )
    .join("");

  return `<!DOCTYPE html><html lang="ro"><head><meta charset="utf-8"><title>Dovadă verificare VIES</title>
<style>body{font-family:system-ui,sans-serif;margin:24px;color:#111}h1{font-size:1.25rem}p{font-size:0.9rem;line-height:1.45}table{border-collapse:collapse;width:100%;font-size:0.9rem}</style></head><body>
<h1>Verificare cod TVA intracomunitar (VIES)</h1>
<p>Informațiile de mai jos reflectă răspunsul <a href="${VIES_PUBLIC_PAGE_URL}">serviciului oficial VIES</a> al Comisiei Europene la momentul cererii. Tapselo nu este proprietarul datelor și nu garantează efecte juridice ale acestei printări.</p>
<table>${bodyRows}</table>
<p>${escape(result.detail)}</p>
</body></html>`;
}

function escape(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}