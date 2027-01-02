// Shelf labels (kind "labels"): A4 grid, 3 x 7 labels per page. Each label has the name,
// the big price, the unit price (per kg / l / buc, mandatory on the shelf) and an EAN-13
// barcode when the code is valid.

import { ean13Svg, isValidEan } from "../ean13.ts";
import type { DraftRecord, LabelProduct, LabelsPayload } from "./types.ts";
import { roundMoney } from "./validate.ts";
import { escapeHtml, fmtMoney, renderShell } from "./page.ts";

export interface UnitPrice {
  value: number;
  per: "kg" | "l" | "buc";
}

export interface RenderLabelsOptions {
  /** Built in the browser by /unelte (no public-draft notice). */
  local?: boolean;
  /** Larger 2×4 layout; browser-only, default AI grid stays 3×7. */
  layout?: "21" | "8";
}

const TO_BASE: Record<string, { factor: number; per: UnitPrice["per"] }> = {
  g: { factor: 0.001, per: "kg" },
  kg: { factor: 1, per: "kg" },
  ml: { factor: 0.001, per: "l" },
  cl: { factor: 0.01, per: "l" },
  l: { factor: 1, per: "l" },
  buc: { factor: 1, per: "buc" },
};

/**
 * Price per kg / l / piece.
 * - unit_quantity + unit_label: 250 g at 12,50 -> 50,00 lei/kg
 * - sold by kg or l (unit "kg" / "l") without a quantity: the price is already per unit
 * - otherwise null (the label shows an empty line to fill in by hand)
 */
export function unitPrice(p: Pick<LabelProduct, "price" | "unit" | "unit_quantity" | "unit_label">): UnitPrice | null {
  if (p.unit_quantity && p.unit_label && TO_BASE[p.unit_label]) {
    const { factor, per } = TO_BASE[p.unit_label];
    const base = p.unit_quantity * factor;
    if (base <= 0) return null;
    return { value: roundMoney(p.price / base), per };
  }
  const u = (p.unit ?? "").trim().toLowerCase();
  if (u === "kg" || u === "l") return { value: roundMoney(p.price), per: u };
  return null;
}

function contentLabel(p: LabelProduct): string {
  if (!p.unit_quantity || !p.unit_label) return "";
  return `${String(p.unit_quantity).replace(".", ",")} ${p.unit_label}`;
}

/** Split fmtMoney output at the decimal comma (handles thousands dots). */
export function leiBaniParts(price: number): [lei: string, bani: string] {
  const formatted = fmtMoney(price);
  const comma = formatted.lastIndexOf(",");
  if (comma === -1) return [formatted, "00"];
  return [formatted.slice(0, comma), formatted.slice(comma + 1)];
}

interface LabelRenderOpts {
  /** Browser /unelte: omit the dotted hand-fill unit line when unitPrice is null. */
  omitEmptyUnitLine?: boolean;
}

function renderLabel(p: LabelProduct, opts?: LabelRenderOpts): string {
  const up = unitPrice(p);
  const svg = p.ean && p.ean.length === 13 ? ean13Svg(p.ean) : null;
  // EAN-8 and invalid codes: digits only, no barcode.
  const eanText = p.ean && !svg ? p.ean : "";
  const content = contentLabel(p);
  const prior =
    p.previous_price !== undefined && p.previous_price > p.price
      ? `<p class="prior">Preț anterior: <s>${escapeHtml(fmtMoney(p.previous_price))} lei</s></p>`
      : "";

  if (p.sold_bulk) {
    const bulkUp = up ?? {
      value: roundMoney(p.price),
      per: p.unit === "l" ? ("l" as const) : ("kg" as const),
    };
    const [lei, bani] = leiBaniParts(bulkUp.value);
    return `<article class="lbl lbl-bulk">
<h2>${escapeHtml(p.name)}${content ? ` <small>${escapeHtml(content)}</small>` : ""}</h2>
<p class="price"><b>${escapeHtml(lei)}</b><sup>,${escapeHtml(bani)}</sup><span>lei / ${escapeHtml(bulkUp.per)}</span></p>
${prior}
${svg ? `<div class="bc">${svg}</div>` : eanText ? `<p class="ean">EAN ${escapeHtml(eanText)}</p>` : ""}
</article>`;
  }

  const [lei, bani] = leiBaniParts(p.price);
  const upLine =
    up && !(opts?.omitEmptyUnitLine && up.value === roundMoney(p.price))
      ? `<p class="up">Preț unitar: <b>${escapeHtml(fmtMoney(up.value))} lei / ${escapeHtml(up.per)}</b></p>`
      : opts?.omitEmptyUnitLine
        ? ""
        : `<p class="up">Preț unitar: ............ lei / kg</p>`;
  return `<article class="lbl">
<h2>${escapeHtml(p.name)}${content ? ` <small>${escapeHtml(content)}</small>` : ""}</h2>
<p class="price"><b>${escapeHtml(lei)}</b><sup>,${escapeHtml(bani)}</sup><span>lei / ${escapeHtml(p.unit)}</span></p>
${upLine}
${prior}
${svg ? `<div class="bc">${svg}</div>` : eanText ? `<p class="ean">EAN ${escapeHtml(eanText)}</p>` : ""}
</article>`;
}

const CSS_21 = `
.labels{display:grid;grid-template-columns:repeat(3,1fr);gap:0;border-top:1px dashed #94a3b8;border-left:1px dashed #94a3b8}
.lbl{display:flex;flex-direction:column;height:38mm;padding:2mm 3mm;border-right:1px dashed #94a3b8;border-bottom:1px dashed #94a3b8;overflow:hidden;break-inside:avoid}
.lbl h2{margin:0;font-size:9.5pt;line-height:1.2;font-weight:700;max-height:2.4em;overflow:hidden;overflow-wrap:anywhere}
.lbl h2 small{font-weight:400;color:#334155}
.price{display:flex;align-items:flex-start;gap:.5mm;margin:1mm 0 0;line-height:1}
.price b{font-size:24pt;font-weight:900;letter-spacing:-.02em}
.price sup{font-size:12pt;font-weight:800;margin-top:1mm}
.price span{align-self:flex-end;margin-left:1.5mm;font-size:8pt;font-weight:700}
.up{margin:1mm 0 0;font-size:7.5pt}
.prior{margin:1mm 0 0;font-size:7.5pt;color:#475569}
.prior s{text-decoration:line-through}
.bc{margin-top:auto;height:11mm}
.bc svg{display:block;height:100%;width:auto}
.ean{margin:auto 0 0;font-size:7pt;font-family:ui-monospace,Menlo,Consolas,monospace}
.lbl-note{margin:0 0 3mm;font-size:9pt}
@media print{.labels{border-color:#cbd5e1}.lbl{border-color:#cbd5e1}.lbl-note{display:none}}
`;

/** CSS pixels at 96dpi for a 210mm-wide A4 sheet (preview iframe natural width). */
export const LABEL_SHEET_A4_WIDTH_PX = Math.round((210 / 25.4) * 96);

/** Screen preview + print polish for browser-built sheets only (not MCP /g drafts). */
const CSS_LOCAL_SCREEN = `
@media screen{
body[data-kind="labels"]{background:#fff}
body[data-kind="labels"] .sheet{width:210mm;max-width:210mm;min-width:210mm;margin:0;padding:8mm 6mm;box-shadow:none}
body[data-kind="labels"] .g-banner .g-print{display:none !important}
}
`;

/** EAN-13 barcode size on browser print sheets. Checked by decoding the PDF; no handheld scanner test yet. */
export const LABEL_BARCODE_MIN_WIDTH_MM = 18;
export const LABEL_BARCODE_MIN_HEIGHT_MM = 10;

/** Browser /unelte only: 21-up title + barcode tradeoffs without changing stored MCP drafts. */
const CSS_21_LOCAL_EXTRA = `
.lbl h2{
  display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;
  overflow:hidden;text-overflow:ellipsis;word-break:break-word;
  max-height:none!important;line-height:1.15;min-height:0;
  flex:0 1 auto;
}
.lbl:has(.up):has(.prior) h2{-webkit-line-clamp:1}
.lbl .price{margin:.5mm 0 0}
.lbl .up{margin:.35mm 0 0;font-size:7pt;line-height:1.15}
.lbl:has(.prior) .prior{margin:.35mm 0 1mm;font-size:7pt;line-height:1.15}
.lbl .price,.lbl .up,.lbl .prior{flex-shrink:0}
.lbl .bc{
  margin-top:auto;flex-shrink:0;
  height:${LABEL_BARCODE_MIN_HEIGHT_MM}mm;min-height:${LABEL_BARCODE_MIN_HEIGHT_MM}mm;max-height:${LABEL_BARCODE_MIN_HEIGHT_MM}mm;
  display:flex;align-items:flex-end;justify-content:flex-start;width:100%;
}
.lbl .bc svg{
  display:block;flex-shrink:0;
  height:${LABEL_BARCODE_MIN_HEIGHT_MM}mm;min-height:${LABEL_BARCODE_MIN_HEIGHT_MM}mm;
  width:auto;min-width:${LABEL_BARCODE_MIN_WIDTH_MM}mm;
}
.lbl .price span{max-width:13mm;line-height:1.05;flex-shrink:0}
`;

const CSS_8_LOCAL_EXTRA = `
.lbl h2{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;text-overflow:ellipsis;word-break:break-word;max-height:none;line-height:1.15}
.lbl .up,.lbl .prior{font-size:8pt;line-height:1.15}
.lbl:has(.prior) .prior{margin-bottom:1mm}
.lbl .price{flex-wrap:wrap;row-gap:.5mm}
.lbl .price b{max-width:100%;font-size:28pt}
.lbl .price span{align-self:flex-end;margin-left:0;max-width:none;white-space:nowrap}
.lbl .bc{
  margin-top:auto;flex-shrink:0;
  height:${LABEL_BARCODE_MIN_HEIGHT_MM}mm;min-height:${LABEL_BARCODE_MIN_HEIGHT_MM}mm;max-height:${LABEL_BARCODE_MIN_HEIGHT_MM}mm;
  display:flex;align-items:flex-end;
}
.lbl .bc svg{
  display:block;flex-shrink:0;
  height:${LABEL_BARCODE_MIN_HEIGHT_MM}mm;min-height:${LABEL_BARCODE_MIN_HEIGHT_MM}mm;
  width:auto;min-width:${LABEL_BARCODE_MIN_WIDTH_MM}mm;
}
`;

const CSS_8 = `
.labels{display:grid;grid-template-columns:repeat(2,1fr);gap:0;border-top:1px dashed #94a3b8;border-left:1px dashed #94a3b8}
.lbl{display:flex;flex-direction:column;min-height:68mm;padding:4mm 5mm;border-right:1px dashed #94a3b8;border-bottom:1px dashed #94a3b8;overflow:hidden;break-inside:avoid}
.lbl h2{margin:0;font-size:12pt;line-height:1.25;font-weight:700;max-height:2.5em;overflow:hidden;overflow-wrap:anywhere}
.lbl h2 small{font-weight:400;color:#334155}
.price{display:flex;align-items:flex-start;gap:.5mm;margin:2mm 0 0;line-height:1}
.price b{font-size:32pt;font-weight:900;letter-spacing:-.02em}
.price sup{font-size:16pt;font-weight:800;margin-top:2mm}
.price span{align-self:flex-end;margin-left:2mm;font-size:10pt;font-weight:700}
.up{margin:2mm 0 0;font-size:9pt}
.prior{margin:2mm 0 0;font-size:9pt;color:#475569}
.prior s{text-decoration:line-through}
.bc{margin-top:auto;height:14mm}
.bc svg{display:block;height:100%;width:auto}
.ean{margin:auto 0 0;font-size:8pt;font-family:ui-monospace,Menlo,Consolas,monospace}
.lbl-note{margin:0 0 3mm;font-size:9pt}
@media print{.labels{border-color:#cbd5e1}.lbl{border-color:#cbd5e1}.lbl-note{display:none}}
`;

export function renderLabels(p: LabelsPayload, draft: DraftRecord, opts?: RenderLabelsOptions): string {
  const local = opts?.local === true;
  const layout = opts?.layout === "8" && local ? "8" : "21";
  const note = local
    ? layout === "8"
      ? `<p class="lbl-note no-print muted">Taie etichetele pe liniile punctate. 8 etichete pe pagină A4.</p>`
      : `<p class="lbl-note no-print muted">Taie etichetele pe liniile punctate. 21 de etichete pe pagină A4.</p>`
    : `<p class="lbl-note no-print muted">Taie etichetele pe liniile punctate. ${p.products.length} etichete, 21 pe pagină A4.</p>`;
  const body = `${note}
<section class="labels">
${p.products.map((prod) => renderLabel(prod, local ? { omitEmptyUnitLine: true } : undefined)).join("\n")}
</section>`;
  const localExtra = local ? CSS_LOCAL_SCREEN + (layout === "8" ? CSS_8_LOCAL_EXTRA : CSS_21_LOCAL_EXTRA) : "";
  return renderShell({
    kind: "labels",
    title: "Etichete de raft",
    expiresAt: draft.expires_at,
    body,
    css: (layout === "8" ? CSS_8 : CSS_21) + localExtra,
    margin: "8mm 6mm",
    local,
  });
}

export function labelsSummary(p: LabelsPayload): string {
  const noUnit = p.products.filter((x) => !unitPrice(x)).map((x) => x.name);
  const badEan = p.products.filter((x) => x.ean && !isValidEan(x.ean)).map((x) => x.name);
  const lines = [`${p.products.length} etichete de raft (21 pe pagină A4).`];
  if (badEan.length) lines.push(`Cod EAN invalid (cifră de control greșită), afișat fără cod de bare: ${badEan.join(", ")}.`);
  if (noUnit.length) {
    lines.push(`Fără preț unitar (lipsește cantitatea, de ex. unit_quantity 250 + unit_label "g"): ${noUnit.join(", ")}.`);
  }
  return lines.join("\n");
}