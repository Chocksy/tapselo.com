// Ordin de deplasare (delegație) — model practic de piață, generat local în browser.

import type { DraftRecord, OrdinDeDeplasarePayload, OrdinDeplasareScopPreset } from "./types.ts";
import { escapeHtml, formatDate, renderShell } from "./page.ts";

export interface OrdinDeDeplasareRenderOptions {
  local?: boolean;
  blank?: boolean;
}

export const BLANK_ORDIN_DEPLASARE: OrdinDeDeplasarePayload = {
  doc_number: "",
  date: "",
  company: "",
  employee_name: "",
  employee_role: "",
  destination_city: "",
  scop_preset: "ridicare_marfa",
  departure_date: "",
  return_date: "",
  transport: "",
};

export const SCOP_PRESET_LABEL: Record<OrdinDeplasareScopPreset, string> = {
  ridicare_marfa: "Ridicare marfă de la furnizor",
  depunere_numerar: "Depunere numerar la bancă",
  curs: "Curs / instruire",
  intalnire_furnizor: "Întâlnire cu furnizor",
  altul: "Alt scop (completați mai jos)",
};

export function ordinDeplasareScopText(p: OrdinDeDeplasarePayload): string {
  if (p.scop_preset === "altul") return p.scop_detail?.trim() || "—";
  const base = SCOP_PRESET_LABEL[p.scop_preset];
  const extra = p.scop_detail?.trim();
  return extra ? `${base} — ${extra}` : base;
}

function destinationText(p: OrdinDeDeplasarePayload, blank: boolean): string {
  if (blank) return "";
  const parts: string[] = [];
  if (p.destination_country?.trim()) parts.push(p.destination_country.trim());
  if (p.destination_city.trim()) parts.push(p.destination_city.trim());
  if (p.destination_detail?.trim()) parts.push(p.destination_detail.trim());
  return parts.join(", ");
}

function ordinCss(): string {
  return `
.odd h2.doc-section{margin:4mm 0 2mm;font-size:11pt;text-transform:uppercase}
.odd p,.odd td{font-size:9.5pt}
.odd .meta table{width:100%;border-collapse:collapse;margin:0 0 4mm}
.odd .meta td{border:1px solid #000;padding:1.5mm 2mm;vertical-align:top}
.odd .meta .lbl{width:32%;font-weight:700;background:#f8fafc}
.odd .lead{margin:0 0 4mm;text-align:justify;line-height:1.45}
.odd .visa{margin-top:6mm;border:1px solid #000;padding:3mm;min-height:22mm}
.odd .sign-row{display:flex;gap:8mm;margin-top:6mm}
.odd .sign-row>div{flex:1;border-top:1px solid #000;padding-top:2mm;min-height:14mm;font-size:9pt}
.odd-blank .blank-line{display:inline-block;min-width:40mm;border-bottom:1px dotted #000;height:1.1em;vertical-align:bottom}
.odd-blank .blank-line.s{min-width:22mm}
.odd-blank .blank-line.l{min-width:85mm}
`;
}

function blankBody(): string {
  return `<div class="odd odd-blank">
<h1 class="doc-title">Ordin de deplasare (delegație)</h1>
<p class="doc-code muted">Model necompletat — completați de mână sau folosiți generatorul online. Nu este un formular cu cod unic impus pentru toate situațiile.</p>
<table class="doc meta"><tbody>
<tr><td class="lbl">Unitatea (denumire)</td><td></td></tr>
<tr><td class="lbl">CUI (opțional)</td><td></td></tr>
<tr><td class="lbl">Nr. ordin / Data</td><td></td></tr>
<tr><td class="lbl">Salariat (nume, funcție)</td><td></td></tr>
<tr><td class="lbl">Țară / oraș / destinație</td><td></td></tr>
<tr><td class="lbl">Scopul deplasării</td><td></td></tr>
<tr><td class="lbl">Perioada (plecare — sosire)</td><td></td></tr>
<tr><td class="lbl">Mijloc de transport</td><td></td></tr>
<tr><td class="lbl">Diurnă / mențiuni (opțional)</td><td></td></tr>
<tr><td class="lbl">Observații</td><td></td></tr>
</tbody></table>
<p class="lead">Subsemnatul/a reprezentant al unității, deleg pe salariatul menționat să se deplaseze la destinația indicată, în scopul arătat și în perioada menționată.</p>
<div class="sign-row">
<div><b>Aprobare conducere</b><br/>Nume, funcție, semnătură, ștampilă</div>
<div><b>Salariat delegat</b><br/>Semnătură pe plecare</div>
</div>
<div class="visa">
<b>Viza la destinație</b> (completată la locul deplasării, dacă folosiți acest spațiu): semnătură / ștampilă, dată
</div>
</div>`;
}

function filledBody(p: OrdinDeDeplasarePayload): string {
  const date = formatDate(p.date) ?? p.date;
  const dep = formatDate(p.departure_date) ?? p.departure_date;
  const ret = formatDate(p.return_date) ?? p.return_date;
  const dest = destinationText(p, false);
  const scop = ordinDeplasareScopText(p);
  const companyLine = p.company.trim()
    ? `<p class="lead"><b>${escapeHtml(p.company.trim())}</b>${p.company_tax_id?.trim() ? ` — CUI ${escapeHtml(p.company_tax_id.trim())}` : ""}</p>`
    : "";
  const perDiem = p.per_diem_note?.trim()
    ? `<tr><td class="lbl">Diurnă / mențiuni</td><td>${escapeHtml(p.per_diem_note.trim())}</td></tr>`
    : "";
  const obs = p.observations?.trim()
    ? `<p class="lead"><b>Observații:</b> ${escapeHtml(p.observations.trim())}</p>`
    : "";
  const approver =
    p.approver_name?.trim() || p.approver_role?.trim()
      ? `${escapeHtml(p.approver_name?.trim() ?? "")}${p.approver_role?.trim() ? `, ${escapeHtml(p.approver_role.trim())}` : ""}`
      : "_________________________";

  return `<div class="odd">
<h1 class="doc-title">Ordin de deplasare (delegație)</h1>
<p class="doc-code muted">Nr. ${escapeHtml(p.doc_number)} din ${escapeHtml(date)}</p>
${companyLine}
<table class="doc meta"><tbody>
<tr><td class="lbl">Salariat delegat</td><td>${escapeHtml(p.employee_name)}${p.employee_role.trim() ? `, ${escapeHtml(p.employee_role.trim())}` : ""}</td></tr>
<tr><td class="lbl">Destinația</td><td>${escapeHtml(dest || "—")}</td></tr>
<tr><td class="lbl">Scopul deplasării</td><td>${escapeHtml(scop)}</td></tr>
<tr><td class="lbl">Perioada</td><td>plecare ${escapeHtml(dep)} — sosire ${escapeHtml(ret)}</td></tr>
<tr><td class="lbl">Mijloc de transport</td><td>${escapeHtml(p.transport.trim() || "—")}</td></tr>
${perDiem}
</tbody></table>
<p class="lead">Se deleagă persoana menționată să se deplaseze la destinația indicată, în scopul arătat și în perioada de mai sus, în interesul unității.</p>
${obs}
<div class="sign-row">
<div><b>Aprobare conducere</b><br/>${approver}<br/>Semnătură și ștampilă: _________________________</div>
<div><b>Salariat delegat</b><br/>${escapeHtml(p.employee_name)}<br/>Semnătură (plecare): _________________________</div>
</div>
<div class="visa">
<b>Viza la destinație</b> (de completat la destinație, dacă este cazul):<br/>
Semnătură / ștampilă: _________________________ &nbsp;&nbsp; Data: _______________
</div>
</div>`;
}

/** Plain-text blocks for Word export. */
export function ordinDeDeplasareDocxBlocks(p: OrdinDeDeplasarePayload): string[] {
  const date = formatDate(p.date) ?? p.date;
  const dep = formatDate(p.departure_date) ?? p.departure_date;
  const ret = formatDate(p.return_date) ?? p.return_date;
  const dest = destinationText(p, false);
  const lines: string[] = [
    "ORDIN DE DEPLASARE (DELEGAȚIE)",
    "",
    p.company.trim() ? p.company + (p.company_tax_id?.trim() ? ` — CUI ${p.company_tax_id.trim()}` : "") : "",
    `Nr.: ${p.doc_number}   Data: ${date}`,
    "",
    `Salariat: ${p.employee_name}${p.employee_role.trim() ? `, ${p.employee_role.trim()}` : ""}`,
    `Destinația: ${dest || "—"}`,
    `Scop: ${ordinDeplasareScopText(p)}`,
    `Perioada: ${dep} — ${ret}`,
    `Mijloc de transport: ${p.transport.trim() || "—"}`,
  ];
  if (p.per_diem_note?.trim()) lines.push(`Diurnă / mențiuni: ${p.per_diem_note.trim()}`);
  if (p.observations?.trim()) lines.push(`Observații: ${p.observations.trim()}`);
  lines.push(
    "",
    "Aprobare conducere: _________________________",
    "Salariat (plecare): _________________________",
    "",
    "Viza la destinație: _________________________   Data: _______________",
  );
  return lines;
}

export function renderOrdinDeDeplasare(
  p: OrdinDeDeplasarePayload,
  draft: DraftRecord,
  opts: OrdinDeDeplasareRenderOptions = {},
): string {
  const body = opts.blank ? blankBody() : filledBody(p);
  const title = opts.blank
    ? "Ordin de deplasare (model necompletat)"
    : `Ordin de deplasare nr. ${p.doc_number}`;
  return renderShell({
    kind: "ordin_de_deplasare",
    title,
    expiresAt: draft.expires_at,
    body,
    css: ordinCss(),
    margin: "12mm",
    pageSize: "A4",
    sheetClass: opts.blank ? "blank" : undefined,
    local: opts.local,
    printLabel: "Printați / Salvați PDF",
  });
}