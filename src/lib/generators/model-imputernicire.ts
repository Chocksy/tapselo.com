// Model împuternicire simplă (PF/PJ) — document practic, nu înlocuiește procura notarială.

import type { DraftRecord, ModelImputernicirePayload, ModelImputernicirePurpose } from "./types.ts";
import { escapeHtml, formatDate, renderShell } from "./page.ts";

export interface ModelImputernicireRenderOptions {
  local?: boolean;
  blank?: boolean;
}

export const BLANK_MODEL_IMPUTERNICIRE: ModelImputernicirePayload = {
  grantor_kind: "pf",
  grantor_name: "",
  agent_name: "",
  purpose: "ridicare_marfa",
  place: "",
  date: "",
};

export const PURPOSE_LABEL: Record<ModelImputernicirePurpose, string> = {
  ridicare_marfa: "Ridicare marfă / colet",
  ridicare_documente: "Ridicare documente",
  depunere_documente: "Depunere documente",
  reprezentare: "Reprezentare la o instituție",
  alt_scop: "Alt scop (completați în detaliu)",
};

export const PURPOSE_BODY: Record<ModelImputernicirePurpose, string> = {
  ridicare_marfa:
    "să ridice marfa / coletul de la furnizor sau curier, să semneze pentru primire și să ia orice documente de transport aferente, în numele și pe seama împuternicitorului",
  ridicare_documente:
    "să ridice documentele indicate de împuternicitor de la instituția sau persoana desemnată și să le predea împuternicitorului",
  depunere_documente:
    "să depună documentele indicate de împuternicitor la instituția desemnată și să obțină, dacă este cazul, confirmarea de primire",
  reprezentare:
    "să mă reprezinte la instituția indicată în detaliu, în limitele descrise în prezenta împuternicire",
  alt_scop: "",
};

function imCss(): string {
  return `
.im h2.doc-section{margin:5mm 0 2mm;font-size:11pt;text-transform:uppercase}
.im .lead{font-size:10pt;margin:0 0 4mm;text-align:justify;line-height:1.45}
.im .meta{margin:0 0 4mm;font-size:9.5pt}
.im .signs{margin-top:12mm}
.im-blank .blank-line{display:inline-block;min-width:40mm;border-bottom:1px dotted #000;height:1.1em;vertical-align:bottom}
.im-blank .blank-line.s{min-width:14mm}
.im-blank .blank-line.m{min-width:28mm}
.im-blank .blank-line.l{min-width:55mm}
.im .doc-code{margin:0 0 3mm;text-align:center;font-size:8pt;color:#475569}
`;
}

function val(v: string | undefined, blank: boolean, cls = "m"): string {
  const t = v?.trim();
  if (blank || !t) return `<span class="blank-line ${cls}"></span>`;
  return escapeHtml(t);
}

function idLine(
  series: string | undefined,
  number: string | undefined,
  issuer: string | undefined,
  blank: boolean,
): string {
  if (blank && !series?.trim() && !number?.trim() && !issuer?.trim()) {
    return `act de identitate seria <span class="blank-line s"></span> nr. <span class="blank-line s"></span>, eliberat de <span class="blank-line m"></span>`;
  }
  if (!series?.trim() && !number?.trim() && !issuer?.trim() && !blank) return "";
  return `act de identitate seria ${val(series, blank, "s")} nr. ${val(number, blank, "s")}, eliberat de ${val(issuer, blank, "m")}`;
}

function purposeText(p: ModelImputernicirePayload, blank: boolean): string {
  const base = PURPOSE_BODY[p.purpose];
  const detail = p.purpose_detail?.trim();
  if (p.purpose === "alt_scop") {
    if (blank) return `să: <span class="blank-line l"></span>`;
    return detail ? escapeHtml(detail) : "—";
  }
  if (blank) return escapeHtml(base);
  return detail ? `${escapeHtml(base)}; detalii: ${escapeHtml(detail)}` : escapeHtml(base);
}

function grantorIntro(p: ModelImputernicirePayload, blank: boolean): string {
  if (p.grantor_kind === "pj") {
    if (blank) {
      return `Subsemnată <span class="blank-line l"></span>, CUI <span class="blank-line s"></span>, reprezentată prin <span class="blank-line m"></span>, în calitate de <span class="blank-line m"></span>,`;
    }
    const parts = [
      p.grantor_company?.trim() ? `Subsemnată ${escapeHtml(p.grantor_company.trim())}` : "Subsemnată —",
      p.grantor_cui?.trim() ? `CUI ${escapeHtml(p.grantor_cui.trim())}` : "",
      p.grantor_rep_name?.trim() ? `reprezentată prin ${escapeHtml(p.grantor_rep_name.trim())}` : "",
      p.grantor_rep_role?.trim() ? `în calitate de ${escapeHtml(p.grantor_rep_role.trim())}` : "",
    ].filter(Boolean);
    return `${parts.join(", ")},`;
  }
  if (blank) {
    return `Subsemnatul/Subsemnata <span class="blank-line l"></span>, ${idLine(undefined, undefined, undefined, true)},`;
  }
  const id = idLine(p.grantor_id_series, p.grantor_id_number, p.grantor_id_issuer, false);
  const idPart = id ? `, ${id}` : "";
  return `Subsemnatul/Subsemnata ${escapeHtml(p.grantor_name)}${idPart},`;
}

function blankBody(p: ModelImputernicirePayload): string {
  return `<div class="im im-blank">
<h1 class="doc-title">Împuternicire</h1>
<p class="doc-code">Model necompletat — împuternicire simplă. Unele instituții cer formă notarială; verificați cerința la destinație.</p>
<p class="lead">${grantorIntro(p, true)}</p>
<p class="lead">împuternicesc pe <span class="blank-line l"></span>, ${idLine(undefined, undefined, undefined, true)},</p>
<p class="lead"><b>Obiectul împuternicirii:</b> ${purposeText(p, true)}</p>
<p class="meta"><b>Valabilitate:</b> <span class="blank-line m"></span></p>
<p class="meta"><b>Locul și data:</b> <span class="blank-line m"></span>, data <span class="blank-line s"></span></p>
<p class="meta"><b>Observații:</b> <span class="blank-line l"></span></p>
<div class="signs signs">
<div><b>Împuternicitor</b><span>Semnătură</span>${p.grantor_kind === "pj" ? "<span>Ștampilă (dacă folosiți)</span>" : ""}</div>
<div><b>Împuternicit</b><span>Semnătură</span></div>
</div>
</div>`;
}

function filledBody(p: ModelImputernicirePayload): string {
  const date = formatDate(p.date) ?? p.date;
  const agentId = idLine(p.agent_id_series, p.agent_id_number, p.agent_id_issuer, false);
  const agentIdPart = agentId ? `, ${agentId}` : "";
  const validity = p.validity?.trim()
    ? `<p class="meta"><b>Valabilitate:</b> ${escapeHtml(p.validity.trim())}</p>`
    : "";
  const obs = p.observations?.trim()
    ? `<p class="meta"><b>Observații:</b> ${escapeHtml(p.observations.trim())}</p>`
    : "";
  const stamp =
    p.grantor_kind === "pj" ? "<span>Ștampilă (dacă instituția o solicită)</span>" : "";

  return `<div class="im">
<h1 class="doc-title">Împuternicire</h1>
<p class="doc-code">Împuternicire simplă — verificați cerințele instituției destinatare</p>
<p class="lead">${grantorIntro(p, false)}</p>
<p class="lead">împuternicesc pe <b>${escapeHtml(p.agent_name)}</b>${agentIdPart},</p>
<p class="lead"><b>Obiectul împuternicirii:</b> ${purposeText(p, false)}.</p>
${validity}
<p class="meta"><b>Locul și data:</b> ${escapeHtml(p.place)}, data ${escapeHtml(date)}</p>
${obs}
<div class="signs signs">
<div><b>Împuternicitor</b><span>Semnătură</span>${stamp}</div>
<div><b>Împuternicit</b><span>Semnătură</span></div>
</div>
</div>`;
}

export function modelImputernicireDocxBlocks(p: ModelImputernicirePayload): string[] {
  const date = formatDate(p.date) ?? p.date;
  const lines: string[] = ["ÎMPUTERNICIRE", ""];

  if (p.grantor_kind === "pj") {
    lines.push(
      p.grantor_company?.trim() ?? "—",
      p.grantor_cui?.trim() ? `CUI ${p.grantor_cui.trim()}` : "",
      p.grantor_rep_name?.trim() ? `Reprezentant: ${p.grantor_rep_name.trim()}` : "",
      p.grantor_rep_role?.trim() ? `Funcție: ${p.grantor_rep_role.trim()}` : "",
    );
  } else {
    lines.push(p.grantor_name);
    const id = [p.grantor_id_series, p.grantor_id_number, p.grantor_id_issuer].filter((x) => x?.trim()).join(" ");
    if (id) lines.push(`Act identitate: ${id}`);
  }

  lines.push("", `Împuternicesc pe: ${p.agent_name}`);
  const agentId = [p.agent_id_series, p.agent_id_number, p.agent_id_issuer].filter((x) => x?.trim()).join(" ");
  if (agentId) lines.push(`Act identitate împuternicit: ${agentId}`);

  lines.push("", "Obiectul împuternicirii:");
  if (p.purpose === "alt_scop") lines.push(p.purpose_detail?.trim() || "—");
  else {
    lines.push(PURPOSE_BODY[p.purpose]);
    if (p.purpose_detail?.trim()) lines.push(`Detalii: ${p.purpose_detail.trim()}`);
  }

  if (p.validity?.trim()) lines.push("", `Valabilitate: ${p.validity.trim()}`);
  lines.push("", `Loc și data: ${p.place}, ${date}`);
  if (p.observations?.trim()) lines.push("", `Observații: ${p.observations.trim()}`);

  lines.push("", "Împuternicitor: Semnătură _________________");
  if (p.grantor_kind === "pj") lines.push("Ștampilă (dacă folosiți)");
  lines.push("", "Împuternicit: Semnătură _________________");

  return lines.filter((l) => l !== undefined);
}

export function renderModelImputernicire(
  p: ModelImputernicirePayload,
  draft: DraftRecord,
  opts: ModelImputernicireRenderOptions = {},
): string {
  const body = opts.blank ? blankBody(p) : filledBody(p);
  const title = opts.blank ? "Împuternicire (model necompletat)" : "Împuternicire";
  return renderShell({
    kind: "model_imputernicire",
    title,
    expiresAt: draft.expires_at,
    body,
    css: imCss(),
    margin: "14mm",
    pageSize: "A4",
    sheetClass: opts.blank ? "blank" : undefined,
    local: opts.local,
    printLabel: "Printați / Salvați PDF",
  });
}