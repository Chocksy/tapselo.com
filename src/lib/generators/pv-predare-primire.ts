// Proces-verbal de predare-primire — practică de piață pentru magazine (fără formular oficial unic).
// Reuses renderShell / fmt* from page.ts (same engine as aviz, borderou, pv-anulare-bon).

import type { DraftRecord, PvPredarePrimireLine, PvPredarePrimirePayload, PvPredarePrimirePreset } from "./types.ts";
import { roundMoney } from "./validate.ts";
import { escapeHtml, fmtMoney, fmtQty, formatDate, renderShell } from "./page.ts";

export interface PvPredareRenderOptions {
  local?: boolean;
  blank?: boolean;
  blankRows?: number;
}

export const BLANK_PV_PREDARE: PvPredarePrimirePayload = {
  preset: "marfa",
  doc_number: "",
  date: "",
  place: "",
  predator: { name: "", role: "" },
  primitor: { name: "", role: "" },
  lines: [],
  show_values: true,
};

export const PRESET_LABEL: Record<PvPredarePrimirePreset, string> = {
  marfa: "Mărfuri / bunuri",
  gestiune: "Predare gestiune (schimbare gestionar)",
  echipament: "Echipament / casă de marcat",
  inventar: "Obiecte de inventar",
  documente: "Documente",
  alte: "Alte bunuri",
};

export const PRESET_INTRO: Record<PvPredarePrimirePreset, string> = {
  marfa:
    "prin prezentul proces-verbal se consemnează predarea-primirea mărfurilor/bunurilor enumerate mai jos, în vederea evidenței interne și a continuității gestiunii.",
  gestiune:
    "prin prezentul proces-verbal se consemnează predarea-primirea gestiunii magazinului/punctului de lucru, inclusiv responsabilitățile de inventar și de casă, între persoanele menționate.",
  echipament:
    "prin prezentul proces-verbal se consemnează predarea-primirea echipamentului (inclusiv casa de marcat fiscală și accesoriile), cu starea la momentul predării.",
  inventar:
    "prin prezentul proces-verbal se consemnează predarea-primirea obiectelor de inventar, cu cantități și starea acestora.",
  documente:
    "prin prezentul proces-verbal se consemnează predarea-primirea documentelor enumerate (contracte, registre, foi de parcurs etc.).",
  alte:
    "prin prezentul proces-verbal se consemnează predarea-primirea bunurilor enumerate mai jos, conform procedurii interne a unității.",
};

function lineValue(l: PvPredarePrimireLine): number | null {
  if (l.unit_value == null || Number.isNaN(l.unit_value)) return null;
  return roundMoney(l.quantity * l.unit_value);
}

export function pvPredareTotals(lines: PvPredarePrimireLine[]): number | null {
  let any = false;
  let sum = 0;
  for (const l of lines) {
    const v = lineValue(l);
    if (v == null) return null;
    any = true;
    sum += v;
  }
  return any ? roundMoney(sum) : null;
}

function pvCss(): string {
  return `
.pvpp h2.doc-section{margin:4mm 0 2mm;font-size:11pt;text-transform:uppercase}
.pvpp .lead{font-size:9.5pt;margin:0 0 4mm;text-align:justify}
.pvpp .meta table{width:100%;border-collapse:collapse;font-size:9pt;margin:0 0 4mm}
.pvpp .meta td{border:1px solid #000;padding:1.5mm 2mm;vertical-align:top}
.pvpp .meta .lbl{width:28%;font-weight:700;background:#f8fafc}
.pvpp .parties{display:flex;gap:6mm;margin:0 0 4mm;font-size:9.5pt}
.pvpp .parties>div{flex:1;border:1px solid #000;padding:2mm 3mm}
.pvpp .parties h3{margin:0 0 2mm;font-size:10pt;text-transform:uppercase}
.pvpp .obs{margin:4mm 0 0;font-size:9.5pt}
.pvpp-blank .blank-line{display:inline-block;min-width:45mm;border-bottom:1px dotted #000;height:1.1em;vertical-align:bottom}
.pvpp-blank .blank-line.s{min-width:18mm}
.pvpp-blank .blank-line.m{min-width:32mm}
.pvpp-blank td{height:8mm}
.pvpp .doc-code{margin:0 0 3mm;text-align:center;font-size:8pt;color:#475569}
`;
}

function linesHtml(p: PvPredarePrimirePayload, blank: boolean, rows: number): string {
  const showVal = p.show_values;
  const head = `<thead><tr>
<th scope="col">Nr. crt.</th>
<th scope="col">Denumire</th>
<th scope="col">U/M</th>
<th scope="col">Cantitate</th>
${showVal ? `<th scope="col">Preț/valoare unitară</th><th scope="col">Valoare</th>` : ""}
<th scope="col">Stare</th>
</tr></thead>`;
  const dataRows = blank
    ? Array.from({ length: rows }, (_, i) => {
        const n = i + 1;
        return `<tr>
<td class="ctr">${n}</td>
<td></td><td></td><td></td>
${showVal ? `<td></td><td></td>` : ""}
<td></td>
</tr>`;
      }).join("")
    : p.lines
        .map((l, i) => {
          const val = lineValue(l);
          return `<tr>
<td class="ctr">${i + 1}</td>
<td>${escapeHtml(l.name)}</td>
<td class="ctr">${escapeHtml(l.unit)}</td>
<td class="num">${escapeHtml(fmtQty(l.quantity))}</td>
${
  showVal
    ? `<td class="num">${l.unit_value != null ? escapeHtml(fmtMoney(l.unit_value)) : "—"}</td>
<td class="num">${val != null ? escapeHtml(fmtMoney(val)) : "—"}</td>`
    : ""
}
<td>${escapeHtml(l.condition ?? "—")}</td>
</tr>`;
        })
        .join("");

  const total = !blank && showVal ? pvPredareTotals(p.lines) : null;
  const foot =
    total != null
      ? `<tfoot><tr>
<td colspan="5" class="ctr"><b>Total valoare</b></td>
<td class="num"><b>${escapeHtml(fmtMoney(total))} lei</b></td>
<td></td>
</tr></tfoot>`
      : "";

  return `<table class="doc">${head}<tbody>${dataRows}</tbody>${foot}</table>`;
}

function partyBlock(title: string, party: PvPredarePrimirePayload["predator"], blank: boolean): string {
  if (blank) {
    return `<div>
<h3>${title}</h3>
<p><b>Nume:</b> <span class="blank-line m"></span></p>
<p><b>Funcție:</b> <span class="blank-line m"></span></p>
<p><b>CUI (opțional):</b> <span class="blank-line s"></span></p>
<p class="muted">Semnătură: <span class="blank-line m"></span></p>
</div>`;
  }
  const cui = party.tax_id?.trim() ? `<p><b>CUI:</b> ${escapeHtml(party.tax_id.trim())}</p>` : "";
  const role = party.role?.trim() ? `<p><b>Funcție:</b> ${escapeHtml(party.role.trim())}</p>` : "";
  return `<div>
<h3>${title}</h3>
<p><b>Nume:</b> ${escapeHtml(party.name)}</p>
${role}
${cui}
<p class="muted">Semnătură: _________________________</p>
</div>`;
}

function blankBody(p: PvPredarePrimirePayload): string {
  const preset = PRESET_LABEL[p.preset];
  return `<div class="pvpp pvpp-blank">
<h1 class="doc-title">Proces-verbal de predare-primire</h1>
<p class="doc-code">Model necompletat — ${escapeHtml(preset)}. Nu este un formular impus de lege; completați procedura internă a firmei.</p>
<table class="doc meta"><tbody>
<tr><td class="lbl">Nr. proces-verbal</td><td></td></tr>
<tr><td class="lbl">Data</td><td></td></tr>
<tr><td class="lbl">Locul (localitate / punct de lucru)</td><td></td></tr>
<tr><td class="lbl">Unitate (opțional)</td><td></td></tr>
</tbody></table>
<p class="lead">${escapeHtml(PRESET_INTRO[p.preset])}</p>
<h2 class="doc-section">Părți</h2>
<div class="parties">
${partyBlock("Predător", p.predator, true)}
${partyBlock("Primitor", p.primitor, true)}
</div>
<h2 class="doc-section">Situația predată-primită</h2>
${linesHtml(p, true, 8)}
<p class="obs"><b>Observații:</b> <span class="blank-line" style="min-width:120mm"></span></p>
</div>`;
}

function filledBody(p: PvPredarePrimirePayload): string {
  const date = formatDate(p.date) ?? p.date;
  const subject = p.subject?.trim() || PRESET_LABEL[p.preset];
  const unit =
    p.company?.trim() ?
      `<p class="lead"><b>${escapeHtml(p.company.trim())}</b>${p.company_tax_id?.trim() ? ` — CUI ${escapeHtml(p.company_tax_id.trim())}` : ""}</p>`
    : "";
  const obs = p.observations?.trim()
    ? `<p class="obs"><b>Observații:</b> ${escapeHtml(p.observations.trim())}</p>`
    : "";

  return `<div class="pvpp">
<h1 class="doc-title">Proces-verbal de predare-primire</h1>
<p class="doc-code">${escapeHtml(subject)} — document de evidență internă</p>
${unit}
<table class="doc meta"><tbody>
<tr><td class="lbl">Nr. proces-verbal</td><td>${escapeHtml(p.doc_number)}</td></tr>
<tr><td class="lbl">Data</td><td>${escapeHtml(date)}</td></tr>
<tr><td class="lbl">Locul</td><td>${escapeHtml(p.place)}</td></tr>
</tbody></table>
<p class="lead">Subsemnații, ${escapeHtml(PRESET_INTRO[p.preset])}</p>
<h2 class="doc-section">Părți</h2>
<div class="parties">
${partyBlock("Predător", p.predator, false)}
${partyBlock("Primitor", p.primitor, false)}
</div>
<h2 class="doc-section">Situația predată-primită</h2>
${linesHtml(p, false, 0)}
${obs}
<p class="note muted">Am luat la cunoștință conținutul procesului-verbal și confirmăm predarea-primirea prin semnăturile de mai sus.</p>
</div>`;
}

/** Plain-text blocks for Word export. */
export function pvPredarePrimireDocxBlocks(p: PvPredarePrimirePayload): string[] {
  const date = formatDate(p.date) ?? p.date;
  const subject = p.subject?.trim() || PRESET_LABEL[p.preset];
  const lines: string[] = [
    "PROCES-VERBAL DE PREDARE-PRIMIRE",
    subject,
    "",
    p.company?.trim() ? p.company + (p.company_tax_id ? ` — CUI ${p.company_tax_id}` : "") : "",
    `Nr.: ${p.doc_number}   Data: ${date}   Loc: ${p.place}`,
    "",
    PRESET_INTRO[p.preset],
    "",
    "PREDĂTOR",
    `${p.predator.name}${p.predator.role ? `, ${p.predator.role}` : ""}${p.predator.tax_id ? `, CUI ${p.predator.tax_id}` : ""}`,
    "Semnătură: _________________",
    "",
    "PRIMITOR",
    `${p.primitor.name}${p.primitor.role ? `, ${p.primitor.role}` : ""}${p.primitor.tax_id ? `, CUI ${p.primitor.tax_id}` : ""}`,
    "Semnătură: _________________",
    "",
    "LISTA PREDATĂ-PRIMITĂ",
  ];
  p.lines.forEach((l, i) => {
    const val = lineValue(l);
    const parts = [
      `${i + 1}.`,
      l.name,
      `${fmtQty(l.quantity)} ${l.unit}`,
      l.condition ? `stare: ${l.condition}` : "",
    ];
    if (p.show_values && l.unit_value != null) parts.push(`val. unitară ${fmtMoney(l.unit_value)} lei`);
    if (p.show_values && val != null) parts.push(`valoare ${fmtMoney(val)} lei`);
    lines.push(parts.filter(Boolean).join(" — "));
  });
  const total = p.show_values ? pvPredareTotals(p.lines) : null;
  if (total != null) lines.push("", `Total valoare: ${fmtMoney(total)} lei`);
  if (p.observations?.trim()) lines.push("", `Observații: ${p.observations.trim()}`);
  return lines;
}

export function renderPvPredarePrimire(
  p: PvPredarePrimirePayload,
  draft: DraftRecord,
  opts: PvPredareRenderOptions = {},
): string {
  const body = opts.blank ? blankBody(p) : filledBody(p);
  const title = opts.blank
    ? "Proces-verbal predare-primire (model necompletat)"
    : `Proces-verbal predare-primire nr. ${p.doc_number}`;
  return renderShell({
    kind: "pv_predare_primire",
    title,
    expiresAt: draft.expires_at,
    body,
    css: pvCss(),
    margin: "12mm",
    pageSize: "A4",
    sheetClass: opts.blank ? "blank" : undefined,
    local: opts.local,
    printLabel: "Printați / Salvați PDF",
  });
}