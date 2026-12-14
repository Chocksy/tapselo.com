import type { DraftRecord } from "./types.ts";
import type { EvidentaDeseuriPayload, EvidentaDeseuriRow } from "../unelte/evidenta-deseuri-types.ts";
import { stockRemaining } from "../unelte/evidenta-deseuri-validate.ts";
import { trackedUrl } from "../mcp/links.ts";
import { escapeHtml, fmtQty, localDocumentHref, renderShell } from "./page.ts";

const MONTH_NAMES = [
  "Ianuarie",
  "Februarie",
  "Martie",
  "Aprilie",
  "Mai",
  "Iunie",
  "Iulie",
  "August",
  "Septembrie",
  "Octombrie",
  "Noiembrie",
  "Decembrie",
];

const EXTRA_CSS = `
.doc-title-main{font-size:13pt;text-align:center;letter-spacing:0.02em;margin:0 0 4mm}
.doc-subtitle{font-size:11pt;text-align:center;font-weight:700;margin:0 0 3mm}
.cap-title{font-size:8.5pt;font-weight:700;margin:1.5mm 0 0.75mm;text-transform:uppercase}
table.doc-evidenta{font-size:6.5pt}
table.doc-evidenta th,table.doc-evidenta td{padding:0.5mm 0.45mm;border:1px solid #000;vertical-align:middle}
table.doc-evidenta th{font-weight:600;text-align:center}
table.doc-evidenta thead{break-inside:avoid;break-after:avoid}
table.doc-evidenta td.num{text-align:right;white-space:nowrap}
.waste-block{margin-bottom:3mm}
.waste-block+.waste-block{break-before:page}
.waste-block-head{break-inside:avoid;break-after:avoid}
.doc-print-made{display:none;font-size:7pt;text-align:center;color:#64748b;margin-top:3mm;break-inside:avoid;break-before:avoid}
.doc-print-made a{color:#0f172a;font-weight:700;text-decoration:none}
@media print{
main.sheet>.g-footer{display:none!important}
.doc-print-made{display:block}
}
.meta-grid{display:grid;grid-template-columns:1fr 1fr;gap:1mm 4mm;font-size:8.5pt;margin-bottom:2mm}
.meta-grid b{font-weight:600}
.note-leg{font-size:6pt;line-height:1.25;margin-top:1mm}
`;

export interface RenderOptions {
  local?: boolean;
  blank?: boolean;
}

function qtyCell(n: number | undefined, blank: boolean): string {
  if (blank || n === undefined || !Number.isFinite(n) || n === 0) return "";
  return escapeHtml(fmtQty(n));
}

function capitol1Rows(p: EvidentaDeseuriPayload, row: EvidentaDeseuriRow, blank: boolean): string {
  const m = p.month;
  return MONTH_NAMES.map((name, i) => {
    const nr = i + 1;
    const fill = !blank && nr === m;
    const gen = fill ? row.qty_generated : undefined;
    const val = fill ? row.qty_valorificat : undefined;
    const elim = fill ? row.qty_eliminat : undefined;
    let stoc = fill ? stockRemaining(row) : undefined;
    if (fill && stoc !== undefined && stoc < 0) stoc = undefined;
    return `<tr>
<td class="ctr">${nr}</td>
<td>${escapeHtml(name)}</td>
<td class="num">${qtyCell(gen, blank)}</td>
<td class="num">${qtyCell(val, blank)}</td>
<td class="num">${qtyCell(elim, blank)}</td>
<td class="num">${qtyCell(stoc, blank)}</td>
</tr>`;
  }).join("\n");
}

function capitol3Rows(p: EvidentaDeseuriPayload, row: EvidentaDeseuriRow, blank: boolean): string {
  const m = p.month;
  return MONTH_NAMES.map((name, i) => {
    const nr = i + 1;
    const fill = !blank && nr === m;
    return `<tr>
<td class="ctr">${nr}</td>
<td>${escapeHtml(name)}</td>
<td class="num">${qtyCell(fill ? row.qty_valorificat : undefined, blank)}</td>
<td>${fill ? escapeHtml(row.valorificare_operation ?? "") : ""}</td>
<td>${fill ? escapeHtml([row.valorificare_agent, row.valorificare_contract].filter(Boolean).join(" — ")) : ""}</td>
</tr>`;
  }).join("\n");
}

function capitol4Rows(p: EvidentaDeseuriPayload, row: EvidentaDeseuriRow, blank: boolean): string {
  const m = p.month;
  return MONTH_NAMES.map((name, i) => {
    const nr = i + 1;
    const fill = !blank && nr === m;
    return `<tr>
<td class="ctr">${nr}</td>
<td>${escapeHtml(name)}</td>
<td class="num">${qtyCell(fill ? row.qty_eliminat : undefined, blank)}</td>
<td>${fill ? escapeHtml(row.eliminare_operation ?? "") : ""}</td>
<td>${fill ? escapeHtml([row.eliminare_agent, row.eliminare_contract].filter(Boolean).join(" — ")) : ""}</td>
</tr>`;
  }).join("\n");
}

function renderWasteBlock(
  p: EvidentaDeseuriPayload,
  row: EvidentaDeseuriRow,
  blank: boolean,
  printMadeLine = "",
): string {
  const code = blank ? "" : escapeHtml(row.code);
  const name = blank ? "" : escapeHtml(row.name);
  const state = blank ? "" : escapeHtml(row.physical_state ?? "");
  const unit = blank ? "" : escapeHtml(row.unit ?? "");
  const company = blank ? "" : escapeHtml(p.company);
  const year = blank ? "" : escapeHtml(String(p.year));
  const cui = blank ? "" : escapeHtml(p.company_tax_id ?? "");
  const loc = blank ? "" : escapeHtml(p.location ?? "");

  return `<div class="waste-block">
<div class="waste-block-head">
<h2 class="doc-subtitle">EVIDENȚA GESTIUNII DEȘEURILOR</h2>
<div class="meta-grid">
<div><b>Agentul economic:</b> ${company}</div>
<div><b>Anul:</b> ${year}</div>
<div><b>CUI:</b> ${cui}</div>
<div><b>Punct de lucru:</b> ${loc}</div>
<div><b>Tipul de deșeu:</b> ${name}</div>
<div><b>Cod deșeu</b> (lista deșeurilor, art. 7 OUG nr. 92/2021 și Decizia 2000/532/CE): ${code}</div>
<div><b>Starea fizică:</b> ${state}</div>
<div><b>Unitatea de măsură:</b> ${unit}</div>
</div>
</div>
<p class="cap-title">Capitolul 1 — Generarea deșeurilor</p>
<table class="doc doc-evidenta">
<thead>
<tr>
<th rowspan="2">Nr.</th>
<th rowspan="2">Luna</th>
<th colspan="4">Cantitatea de deșeuri</th>
</tr>
<tr>
<th>Generate</th>
<th>din care: valorificată</th>
<th>eliminată final</th>
<th>rămasă în stoc</th>
</tr>
</thead>
<tbody>
${capitol1Rows(p, row, blank)}
<tr>
<td></td>
<td><b>TOTAL AN</b></td>
<td class="num"></td>
<td class="num"></td>
<td class="num"></td>
<td class="num"></td>
</tr>
</tbody>
</table>
<p class="cap-title">Capitolul 3 — Valorificarea deșeurilor</p>
<table class="doc doc-evidenta">
<thead>
<tr>
<th>Nr.</th>
<th>Luna</th>
<th>Cantitatea de deșeu valorificată</th>
<th>Operația de valorificare (anexa nr. 3 OUG nr. 92/2021)</th>
<th>Agentul economic care efectuează operația</th>
</tr>
</thead>
<tbody>
${capitol3Rows(p, row, blank)}
<tr>
<td></td>
<td><b>TOTAL AN</b></td>
<td class="num"></td>
<td></td>
<td></td>
</tr>
</tbody>
</table>
<p class="cap-title">Capitolul 4 — Eliminarea deșeurilor</p>
<table class="doc doc-evidenta">
<thead>
<tr>
<th>Nr.</th>
<th>Luna</th>
<th>Cantitatea de deșeu eliminată</th>
<th>Operația de eliminare (anexa nr. 7 OUG nr. 92/2021)</th>
<th>Agentul economic care efectuează operația</th>
</tr>
</thead>
<tbody>
${capitol4Rows(p, row, blank)}
<tr>
<td></td>
<td><b>TOTAL AN</b></td>
<td class="num"></td>
<td></td>
<td></td>
</tr>
</tbody>
</table>
<p class="note-leg">Capitolul 2 (stocare provizorie, tratare și transport) din modelul oficial se completează când este cazul; pentru deșeuri predate direct către operatori autorizați, cantitățile se reflectă la capitolele 3 și 4.</p>
${printMadeLine}
</div>`;
}

export function renderEvidentaDeseuri(
  p: EvidentaDeseuriPayload,
  draft: DraftRecord,
  opts: RenderOptions = {},
): string {
  const blank = opts.blank ?? false;
  const rows = blank
    ? [{ code: "", name: "" }]
    : p.rows.length
      ? p.rows
      : [{ code: "", name: "" }];
  const madeHref = opts.local
    ? localDocumentHref("evidenta_deseuri")
    : trackedUrl("/", "g_evidenta_deseuri");
  const printMade = `<p class="doc-print-made">Generat cu <a href="${escapeHtml(madeHref)}">tapselo.com</a></p>`;
  const body = rows
    .map((r, i) => renderWasteBlock(p, r, blank, i === rows.length - 1 ? printMade : ""))
    .join("\n");
  const monthLabel = MONTH_NAMES[p.month - 1] ?? String(p.month);
  return renderShell({
    kind: "evidenta_deseuri",
    title: blank
      ? "Evidența gestiunii deșeurilor — model"
      : `Evidența gestiunii deșeurilor — ${monthLabel} ${p.year}`,
    expiresAt: draft.expires_at,
    body,
    css: EXTRA_CSS,
    local: opts.local,
    margin: "8mm",
  });
}