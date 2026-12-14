import type { DraftRecord } from "./types.ts";
import type { EvidentaDeseuriPayload, EvidentaDeseuriRow } from "../unelte/evidenta-deseuri-types.ts";
import { escapeHtml, fmtQty, renderShell } from "./page.ts";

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
.doc-subtitle{font-size:11pt;text-align:center;font-weight:700;margin:0 0 6mm}
.cap-title{font-size:10pt;font-weight:700;margin:5mm 0 2mm;text-transform:uppercase}
table.doc-evidenta{font-size:7.5pt}
table.doc-evidenta th,table.doc-evidenta td{padding:1.2mm 1mm;border:1px solid #000;vertical-align:middle}
table.doc-evidenta th{font-weight:600;text-align:center}
table.doc-evidenta td.num{text-align:right;white-space:nowrap}
.waste-block{break-inside:avoid-page;margin-bottom:8mm}
.waste-block+.waste-block{break-before:page}
.meta-grid{display:grid;grid-template-columns:1fr 1fr;gap:2mm 6mm;font-size:10pt;margin-bottom:4mm}
.meta-grid b{font-weight:600}
.note-leg{font-size:7pt;line-height:1.35;margin-top:2mm}
`;

export interface RenderOptions {
  local?: boolean;
  blank?: boolean;
}

function qtyCell(n: number | undefined, blank: boolean): string {
  if (blank || n === undefined || !Number.isFinite(n) || n === 0) return "";
  return escapeHtml(fmtQty(n));
}

function stockRemaining(row: EvidentaDeseuriRow): number | undefined {
  const g = row.qty_generated;
  if (g === undefined || !Number.isFinite(g)) return undefined;
  const v = row.qty_valorificat ?? 0;
  const e = row.qty_eliminat ?? 0;
  const s = g - v - e;
  return Number.isFinite(s) ? s : undefined;
}

function capitol1Rows(p: EvidentaDeseuriPayload, row: EvidentaDeseuriRow, blank: boolean): string {
  const m = p.month;
  return MONTH_NAMES.map((name, i) => {
    const nr = i + 1;
    const fill = !blank && nr === m;
    const gen = fill ? row.qty_generated : undefined;
    const val = fill ? row.qty_valorificat : undefined;
    const elim = fill ? row.qty_eliminat : undefined;
    const stoc = fill ? stockRemaining(row) : undefined;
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
<td>${fill ? escapeHtml([row.valorificare_operation, row.valorificare_contract].filter(Boolean).join(" — ")) : ""}</td>
<td>${fill ? escapeHtml(row.valorificare_agent ?? "") : ""}</td>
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
<td>${fill ? escapeHtml([row.eliminare_operation, row.eliminare_contract].filter(Boolean).join(" — ")) : ""}</td>
<td>${fill ? escapeHtml(row.eliminare_agent ?? "") : ""}</td>
</tr>`;
  }).join("\n");
}

function renderWasteBlock(p: EvidentaDeseuriPayload, row: EvidentaDeseuriRow, blank: boolean): string {
  const code = blank ? "" : escapeHtml(row.code);
  const name = blank ? "" : escapeHtml(row.name);
  const state = blank ? "" : escapeHtml(row.physical_state ?? "");
  const unit = blank ? "" : escapeHtml(row.unit ?? "");
  const company = blank ? "" : escapeHtml(p.company);
  const year = blank ? "" : escapeHtml(String(p.year));

  return `<div class="waste-block">
<h2 class="doc-subtitle">EVIDENȚA GESTIUNII DEȘEURILOR</h2>
<div class="meta-grid">
<div><b>Agentul economic:</b> ${company}</div>
<div><b>Anul:</b> ${year}</div>
<div><b>Tipul de deșeu:</b> ${name}</div>
<div><b>Cod</b> (conform codificării din anexa nr. 2 / lista art. 7 OUG 92/2021): ${code}</div>
<div><b>Starea fizică:</b> ${state}</div>
<div><b>Unitatea de măsură:</b> ${unit}</div>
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
<th>Operația de valorificare (Anexa IIB Legea 426/2001)</th>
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
<th>Operația de eliminare (Anexa IIA Legea 426/2001)</th>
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
  const header =
    p.company_tax_id || p.location
      ? `<p class="doc-meta"><span><b>CUI:</b> ${escapeHtml(p.company_tax_id ?? "")}</span><span><b>Punct de lucru:</b> ${escapeHtml(p.location ?? "")}</span></p>`
      : "";
  const body = `${header}
${rows.map((r) => renderWasteBlock(p, r, blank)).join("\n")}`;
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