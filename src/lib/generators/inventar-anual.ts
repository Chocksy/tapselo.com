// Inventar anual magazin: listă de inventariere + proces-verbal rezultate (engine renderShell).

import type { DraftRecord, InventarAnualLine, InventarAnualListaPayload, InventarAnualMember, InventarAnualPvPayload } from "./types.ts";
import { escapeHtml, fmtMoney, fmtQty, formatDate, renderShell } from "./page.ts";

export interface InventarRenderOptions {
  local?: boolean;
  blank?: boolean;
  blankRows?: number;
}

export const BLANK_INVENTAR_LISTA: InventarAnualListaPayload = {
  gestiune: "",
  date: "",
  lines: [],
  commission: [{ name: "", role: "" }],
  manager_name: "",
};

export const BLANK_INVENTAR_PV: InventarAnualPvPayload = {
  doc_date: "",
  commission_members: [{ name: "", role: "" }],
  decision_number: "",
  decision_date: "",
  gestiune: "",
  start_date: "",
  end_date: "",
  plus_results: "",
  minus_results: "",
  conclusions: "",
  causes_and_measures: "",
  depreciated_stock: "",
  decommission_proposals: "",
  storage_findings: "",
};

function invCss(): string {
  return `
.invan h2.doc-section{margin:4mm 0 2mm;font-size:11pt;text-transform:uppercase}
.invan .lead{font-size:9.5pt;margin:0 0 4mm;text-align:justify}
.invan .meta table{width:100%;border-collapse:collapse;font-size:9pt;margin:0 0 4mm}
.invan .meta td{border:1px solid #000;padding:1.5mm 2mm;vertical-align:top}
.invan .meta .lbl{width:32%;font-weight:700;background:#f8fafc}
.invan .block{margin:5mm 0 0;font-size:9.5pt}
.invan .declaration{margin-top:8mm;padding:3mm;border:1px solid #000;font-size:9.5pt}
.invan .signs{display:flex;flex-wrap:wrap;gap:6mm;margin-top:8mm;font-size:9pt}
.invan .signs>div{flex:1 1 40%;min-width:70mm}
.invan .signs span{display:block;margin-top:12mm;border-top:1px solid #000;padding-top:1mm;font-size:8pt;color:#475569}
.invan-blank .blank-line{display:inline-block;min-width:45mm;border-bottom:1px dotted #000;height:1.1em;vertical-align:bottom}
.invan-blank .blank-line.s{min-width:18mm}
.invan-blank .blank-line.m{min-width:32mm}
.invan-blank td{height:8mm}
.invan .page-break{break-before:page;page-break-before:always;margin-top:6mm}
`;
}

function unitHeader(p: { company?: string; company_tax_id?: string }, blank: boolean): string {
  if (blank) return "";
  const c = p.company?.trim();
  if (!c) return "";
  const cui = p.company_tax_id?.trim() ? ` — CUI ${escapeHtml(p.company_tax_id.trim())}` : "";
  return `<p class="lead"><b>${escapeHtml(c)}</b>${cui}</p>`;
}

function listaLinesHtml(lines: InventarAnualLine[], blank: boolean, rows: number): string {
  const head = `<thead><tr>
<th scope="col">Nr.</th>
<th scope="col">Produs / material</th>
<th scope="col">U/M</th>
<th scope="col">Cantitate faptică</th>
<th scope="col">Preț</th>
<th scope="col">Observații</th>
</tr></thead>`;
  const body = blank
    ? Array.from({ length: rows }, (_, i) => {
        const n = i + 1;
        return `<tr><td class="ctr">${n}</td><td></td><td></td><td></td><td></td><td></td></tr>`;
      }).join("")
    : lines
        .map((l, i) => {
          const price = l.unit_price != null ? escapeHtml(fmtMoney(l.unit_price)) : "—";
          const obs = l.observations?.trim() ? escapeHtml(l.observations.trim()) : "—";
          return `<tr>
<td class="ctr">${i + 1}</td>
<td>${escapeHtml(l.name)}</td>
<td class="ctr">${escapeHtml(l.unit)}</td>
<td class="num">${escapeHtml(fmtQty(l.quantity))}</td>
<td class="num">${price}</td>
<td>${obs}</td>
</tr>`;
        })
        .join("");
  return `<table class="doc">${head}<tbody>${body}</tbody></table>`;
}

function membersSigns(title: string, members: InventarAnualMember[], blank: boolean, extraLabel?: string): string {
  const blocks = blank
    ? Array.from({ length: 3 }, () => {
        return `<div>
<p><b>Nume:</b> <span class="blank-line m"></span></p>
<p><b>Funcție:</b> <span class="blank-line s"></span></p>
<span>Semnătură</span>
</div>`;
      }).join("")
    : members
        .filter((m) => m.name.trim())
        .map((m) => {
          const role = m.role?.trim() ? `<p><b>Funcție:</b> ${escapeHtml(m.role.trim())}</p>` : "";
          return `<div>
<p><b>${escapeHtml(m.name.trim())}</b></p>
${role}
<span>Semnătură</span>
</div>`;
        })
        .join("");
  const suffix = extraLabel ? `<p class="note muted">${escapeHtml(extraLabel)}</p>` : "";
  return `<h2 class="doc-section">${title}</h2><div class="signs">${blocks || `<div><span class="blank-line m"></span><span>Semnătură</span></div>`}</div>${suffix}`;
}

function listaBody(p: InventarAnualListaPayload, blank: boolean, rows: number): string {
  const date = blank ? "" : (formatDate(p.date) ?? p.date);
  const nr = p.list_number?.trim();
  if (blank) {
    return `<div class="inv-an invan invan-blank">
<h1 class="doc-title">Listă de inventariere</h1>
<p class="doc-code">Model necompletat — completare în prezența comisiei de inventariere.</p>
${unitHeader(p, true)}
<table class="doc meta"><tbody>
<tr><td class="lbl">Gestiune</td><td></td></tr>
<tr><td class="lbl">Data inventarierii</td><td></td></tr>
<tr><td class="lbl">Nr. listă (opțional)</td><td></td></tr>
</tbody></table>
${listaLinesHtml(p.lines, true, rows)}
${membersSigns("Semnături comisie de inventariere", p.commission, true)}
${membersSigns("Gestionar", [{ name: p.manager_name, role: p.manager_role }], true, "Gestionar")}
<div class="page-break declaration">
<h2 class="doc-section">Declarația gestionarului</h2>
<p>Subsemnatul(a) <span class="blank-line m"></span>, gestionar, declar că toate bunurile din gestiunea de mai sus au fost inventariate în prezența mea.</p>
<p><b>Obiecții (dacă există):</b> <span class="blank-line" style="min-width:100mm"></span></p>
<p class="muted">Data: <span class="blank-line s"></span> Semnătura: <span class="blank-line m"></span></p>
</div>
</div>`;
  }

  const decl =
    p.manager_declaration?.trim() ||
    `Subsemnatul(a) ${p.manager_name}, în calitate de gestionar, declar că toate bunurile din gestiunea ${p.gestiune} au fost inventariate în prezența mea.`;
  const objections = p.manager_objections?.trim()
    ? `<p><b>Obiecții:</b> ${escapeHtml(p.manager_objections.trim())}</p>`
    : `<p><b>Obiecții:</b> nu am obiecții.</p>`;
  const mgrRole = p.manager_role?.trim() ? `, ${escapeHtml(p.manager_role.trim())}` : "";

  return `<div class="inv-an invan">
<h1 class="doc-title">Listă de inventariere</h1>
${unitHeader(p, false)}
<table class="doc meta"><tbody>
<tr><td class="lbl">Gestiune</td><td>${escapeHtml(p.gestiune)}</td></tr>
<tr><td class="lbl">Data inventarierii</td><td>${escapeHtml(date)}</td></tr>
${nr ? `<tr><td class="lbl">Nr. listă</td><td>${escapeHtml(nr)}</td></tr>` : ""}
</tbody></table>
${listaLinesHtml(p.lines, false, 0)}
${membersSigns("Semnături comisie de inventariere", p.commission, false)}
<div class="signs">
<div>
<p><b>Gestionar:</b> ${escapeHtml(p.manager_name)}${mgrRole}</p>
<span>Semnătură gestionar</span>
</div>
</div>
<div class="declaration">
<h2 class="doc-section">Declarația gestionarului</h2>
<p>${escapeHtml(decl)}</p>
${objections}
<p class="muted">Data: ${escapeHtml(date)}</p>
</div>
</div>`;
}

function pvField(label: string, value: string, blank: boolean): string {
  if (blank) {
    return `<tr><td class="lbl">${label}</td><td></td></tr>`;
  }
  return `<tr><td class="lbl">${label}</td><td>${escapeHtml(value)}</td></tr>`;
}

function pvTextBlock(title: string, value: string, blank: boolean): string {
  if (blank) {
    return `<h2 class="doc-section">${title}</h2><p class="block"><span class="blank-line" style="min-width:150mm;display:block;min-height:12mm"></span></p>`;
  }
  const v = value.trim() || "—";
  return `<h2 class="doc-section">${title}</h2><p class="block">${escapeHtml(v).replace(/\n/g, "<br/>")}</p>`;
}

function pvBody(p: InventarAnualPvPayload, blank: boolean): string {
  const docDate = blank ? "" : (formatDate(p.doc_date) ?? p.doc_date);
  const decDate = blank ? "" : (formatDate(p.decision_date) ?? p.decision_date);
  const start = blank ? "" : (formatDate(p.start_date) ?? p.start_date);
  const end = blank ? "" : (formatDate(p.end_date) ?? p.end_date);
  const members = blank
    ? ""
    : p.commission_members
        .filter((m) => m.name.trim())
        .map((m) => (m.role?.trim() ? `${m.name.trim()} (${m.role.trim()})` : m.name.trim()))
        .join("; ") || "—";

  if (blank) {
    return `<div class="inv-an invan invan-blank">
<h1 class="doc-title">Proces-verbal privind rezultatele inventarierii</h1>
<p class="doc-code">Model necompletat — conform procedurii interne și Normelor OMFP nr. 2.861/2009.</p>
${unitHeader(p, true)}
<table class="doc meta"><tbody>
${pvField("Data întocmirii", "", true)}
${pvField("Membri comisie", "", true)}
${pvField("Nr. decizie numire comisie", "", true)}
${pvField("Data decizie", "", true)}
${pvField("Gestiune", "", true)}
${pvField("Data începerii inventarierii", "", true)}
${pvField("Data terminării inventarierii", "", true)}
</tbody></table>
${pvTextBlock("Rezultate — plusuri", "", true)}
${pvTextBlock("Rezultate — lipsuri", "", true)}
${pvTextBlock("Concluzii", "", true)}
${pvTextBlock("Cauze, persoane vinovate și măsuri propuse", "", true)}
${pvTextBlock("Stocuri depreciate / fără mișcare / greu vandabile", "", true)}
${pvTextBlock("Propuneri de scoatere din funcțiune", "", true)}
${pvTextBlock("Constatări privind păstrarea și depozitarea", "", true)}
${membersSigns("Semnături comisie", p.commission_members, true)}
</div>`;
  }

  return `<div class="inv-an invan">
<h1 class="doc-title">Proces-verbal privind rezultatele inventarierii</h1>
${unitHeader(p, false)}
<table class="doc meta"><tbody>
${pvField("Data întocmirii", docDate, false)}
${pvField("Membri comisie", members, false)}
${pvField("Nr. decizie numire comisie", p.decision_number, false)}
${pvField("Data decizie", decDate, false)}
${pvField("Gestiune", p.gestiune, false)}
${pvField("Data începerii inventarierii", start, false)}
${pvField("Data terminării inventarierii", end, false)}
</tbody></table>
${pvTextBlock("Rezultate — plusuri", p.plus_results, false)}
${pvTextBlock("Rezultate — lipsuri", p.minus_results, false)}
${pvTextBlock("Concluzii", p.conclusions, false)}
${pvTextBlock("Cauze, persoane vinovate și măsuri propuse", p.causes_and_measures, false)}
${pvTextBlock("Stocuri depreciate / fără mișcare / greu vandabile", p.depreciated_stock, false)}
${pvTextBlock("Propuneri de scoatere din funcțiune", p.decommission_proposals, false)}
${pvTextBlock("Constatări privind păstrarea și depozitarea", p.storage_findings, false)}
${membersSigns("Semnături comisie de inventariere", p.commission_members, false)}
</div>`;
}

export function inventarListaDocxBlocks(p: InventarAnualListaPayload): string[] {
  const date = formatDate(p.date) ?? p.date;
  const lines: string[] = [
    "LISTĂ DE INVENTARIERE",
    p.company?.trim() ? p.company + (p.company_tax_id ? ` — CUI ${p.company_tax_id}` : "") : "",
    `Gestiune: ${p.gestiune}`,
    `Data: ${date}`,
    p.list_number?.trim() ? `Nr. listă: ${p.list_number}` : "",
    "",
    "PRODUSE",
  ];
  p.lines.forEach((l, i) => {
    const price = l.unit_price != null ? ` — preț ${fmtMoney(l.unit_price)} lei` : "";
    const obs = l.observations?.trim() ? ` — obs.: ${l.observations.trim()}` : "";
    lines.push(`${i + 1}. ${l.name} — ${fmtQty(l.quantity)} ${l.unit}${price}${obs}`);
  });
  lines.push("", "COMISIE");
  p.commission.forEach((m) => lines.push(`${m.name}${m.role ? `, ${m.role}` : ""} — semnătură: ________`));
  lines.push("", `Gestionar: ${p.manager_name}${p.manager_role ? `, ${p.manager_role}` : ""}`);
  lines.push(
    "",
    "DECLARAȚIA GESTIONARULUI",
    p.manager_declaration?.trim() ||
      `Declar că toate bunurile din gestiunea ${p.gestiune} au fost inventariate în prezența mea.`,
    p.manager_objections?.trim() ? `Obiecții: ${p.manager_objections.trim()}` : "Obiecții: nu am obiecții.",
  );
  return lines;
}

export function inventarPvDocxBlocks(p: InventarAnualPvPayload): string[] {
  const docDate = formatDate(p.doc_date) ?? p.doc_date;
  const lines: string[] = [
    "PROCES-VERBAL PRIVIND REZULTATELE INVENTARIERII",
    p.company?.trim() ? p.company + (p.company_tax_id ? ` — CUI ${p.company_tax_id}` : "") : "",
    `Data întocmirii: ${docDate}`,
    `Decizie nr. ${p.decision_number} din ${formatDate(p.decision_date) ?? p.decision_date}`,
    `Gestiune: ${p.gestiune}`,
    `Perioada: ${formatDate(p.start_date) ?? p.start_date} — ${formatDate(p.end_date) ?? p.end_date}`,
    "",
    "Membri comisie:",
    ...p.commission_members.map((m) => `— ${m.name}${m.role ? `, ${m.role}` : ""}`),
    "",
    `Plusuri: ${p.plus_results.trim() || "—"}`,
    `Lipsuri: ${p.minus_results.trim() || "—"}`,
    `Concluzii: ${p.conclusions.trim() || "—"}`,
    `Cauze și măsuri: ${p.causes_and_measures.trim() || "—"}`,
    `Stocuri depreciate: ${p.depreciated_stock.trim() || "—"}`,
    `Scoatere din funcțiune: ${p.decommission_proposals.trim() || "—"}`,
    `Păstrare/depozitare: ${p.storage_findings.trim() || "—"}`,
  ];
  return lines;
}

export function renderInventarAnualLista(
  p: InventarAnualListaPayload,
  draft: DraftRecord,
  opts: InventarRenderOptions = {},
): string {
  const rows = opts.blankRows ?? 12;
  return renderShell({
    kind: "inventar_anual_lista",
    title: opts.blank ? "Listă de inventariere (model necompletat)" : `Listă de inventariere — ${p.gestiune}`,
    expiresAt: draft.expires_at,
    body: listaBody(p, Boolean(opts.blank), rows),
    css: invCss(),
    margin: "12mm",
    pageSize: "A4",
    sheetClass: opts.blank ? "blank" : undefined,
    local: opts.local,
    printLabel: "Printați / Salvați PDF",
  });
}

export function renderInventarAnualPv(
  p: InventarAnualPvPayload,
  draft: DraftRecord,
  opts: InventarRenderOptions = {},
): string {
  return renderShell({
    kind: "inventar_anual_pv",
    title: opts.blank ? "Proces-verbal inventariere (model necompletat)" : "Proces-verbal privind rezultatele inventarierii",
    expiresAt: draft.expires_at,
    body: pvBody(p, Boolean(opts.blank)),
    css: invCss(),
    margin: "12mm",
    pageSize: "A4",
    sheetClass: opts.blank ? "blank" : undefined,
    local: opts.local,
    printLabel: "Printați / Salvați PDF",
  });
}