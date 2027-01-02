import type { LabelProduct, LabelsPayload } from "../generators/types.ts";
import { renderLabels, unitPrice } from "../generators/labels.ts";
import { parseRoNumber } from "./parse.ts";
import { resolveEan13Input } from "./barcode-generator.ts";
import { isValidEan13 } from "../ean13.ts";

export const ROW_COPIES_MIN = 1;
export const ROW_COPIES_MAX = 21;
export const MAX_PRODUCT_ROWS = 63;
export const MAX_LABELS_WITH_COPIES = 210;

export const HINT_UNIT_QTY = "Completează cantitatea din ambalaj pentru prețul pe kg sau litru.";
export const WARN_PRIOR_PRICE = "Prețul anterior trebuie să fie mai mare decât prețul de vânzare.";
export const MSG_TOO_MANY_LABELS = "Maximum 210 de etichete (număr de rânduri × copii). Reduce numărul de etichete per rând sau șterge rânduri.";
export const MSG_ROW_COPIES_MAX = "Poți imprima cel mult 21 de etichete per rând; am setat numărul la 21.";

export type SaleUnit = "buc" | "kg" | "l";
export type PackUnit = "g" | "kg" | "ml" | "cl" | "l" | "buc";

export interface ShelfLabelRowInput {
  name: string;
  priceRaw: string;
  saleUnit: SaleUnit;
  packQtyRaw: string;
  packUnit: PackUnit | "";
  soldBulk: boolean;
  eanRaw: string;
  previousPriceRaw: string;
  copiesRaw: string;
}

export interface RowValidation {
  eanWarning: string | null;
  previousPriceWarning: string | null;
  unitHint: boolean;
}

export function clampRowCopies(n: number): number {
  if (!Number.isFinite(n)) return ROW_COPIES_MIN;
  return Math.min(ROW_COPIES_MAX, Math.max(ROW_COPIES_MIN, Math.round(n)));
}

export function validateShelfLabelRow(
  row: ShelfLabelRowInput,
  parsedPrice: number | null,
): RowValidation {
  let eanWarning: string | null = null;
  const eanDigits = row.eanRaw.trim();
  if (eanDigits) {
    const r = resolveEan13Input(eanDigits);
    if (!r.ok) eanWarning = r.message;
  }
  let previousPriceWarning: string | null = null;
  if (row.previousPriceRaw.trim() && parsedPrice !== null) {
    const prior = parseRoNumber(row.previousPriceRaw, 2);
    if (prior.kind === "ok" && prior.value <= parsedPrice) {
      previousPriceWarning = WARN_PRIOR_PRICE;
    }
  }
  const packQty = parseRoNumber(row.packQtyRaw, 3);
  const hasPack =
    !row.soldBulk && row.saleUnit === "buc" && packQty.kind === "ok" && packQty.value > 0 && row.packUnit;
  const probe: Pick<LabelProduct, "price" | "unit" | "unit_quantity" | "unit_label"> = {
    price: parsedPrice ?? 0,
    unit: row.saleUnit,
    unit_quantity: hasPack ? packQty.value : undefined,
    unit_label: hasPack ? row.packUnit : undefined,
  };
  const unitHint = parsedPrice !== null && parsedPrice > 0 && !row.soldBulk && !unitPrice(probe);
  return { eanWarning, previousPriceWarning, unitHint };
}

/** When bulk is on, sale unit must be kg or l (never buc). */
export function normalizeShelfLabelRow(row: ShelfLabelRowInput): ShelfLabelRowInput {
  if (!row.soldBulk) return row;
  if (row.saleUnit === "buc") return { ...row, saleUnit: "kg" };
  return row;
}

export function rowToLabelProduct(row: ShelfLabelRowInput): LabelProduct | null {
  row = normalizeShelfLabelRow(row);
  const price = parseRoNumber(row.priceRaw, 2);
  if (price.kind !== "ok" || price.value <= 0) return null;
  const name = row.name.trim();
  if (!name) return null;

  const packQty = parseRoNumber(row.packQtyRaw, 3);
  const hasPack =
    !row.soldBulk && row.saleUnit === "buc" && packQty.kind === "ok" && packQty.value > 0 && row.packUnit;

  let ean: string | undefined;
  const eanRaw = row.eanRaw.trim();
  if (eanRaw) {
    const r = resolveEan13Input(eanRaw);
    if (r.ok) ean = r.value;
    else if (/^\d{13}$/.test(eanRaw.replace(/[\s-]/g, ""))) {
      ean = eanRaw.replace(/[\s-]/g, "");
    }
  }

  let previous_price: number | undefined;
  if (row.previousPriceRaw.trim()) {
    const prior = parseRoNumber(row.previousPriceRaw, 2);
    if (prior.kind === "ok" && prior.value > price.value) previous_price = prior.value;
  }

  return {
    name,
    price: price.value,
    unit: row.saleUnit,
    unit_quantity: hasPack ? packQty.value : undefined,
    unit_label: hasPack ? row.packUnit : undefined,
    ean,
    sold_bulk: row.soldBulk || undefined,
    previous_price,
  };
}

export function expandRowCopies(products: LabelProduct[], copies: number[]): LabelProduct[] {
  const out: LabelProduct[] = [];
  for (let i = 0; i < products.length; i++) {
    const n = clampRowCopies(copies[i] ?? 1);
    for (let c = 0; c < n; c++) out.push(products[i]);
  }
  return out;
}

export function totalLabelCount(copies: number[]): number {
  return copies.reduce((sum, c) => sum + clampRowCopies(c), 0);
}

export function renderLocalShelfLabelsHtml(products: LabelProduct[], layout: "21" | "8" = "21"): string {
  const draft = { kind: "labels", payload: { products }, expires_at: null };
  return renderLabels({ products }, draft, { local: true, layout });
}

/** EAN used on label only when check digit is valid (matches renderer). */
export function eanForLabel(eanRaw: string): string | undefined {
  const r = resolveEan13Input(eanRaw);
  if (r.ok) return r.value;
  const digits = eanRaw.replace(/[\s-]/g, "");
  if (/^\d{13}$/.test(digits) && isValidEan13(digits)) return digits;
  return undefined;
}

export function labelsPayloadFromRows(rows: ShelfLabelRowInput[]): { payload: LabelsPayload; copies: number[] } | null {
  const products: LabelProduct[] = [];
  const copies: number[] = [];
  for (const row of rows) {
    if (!row.name.trim() && !row.priceRaw.trim()) continue;
    const p = rowToLabelProduct(row);
    if (!p) return null;
    products.push(p);
    const c = parseRoNumber(row.copiesRaw, 0);
    copies.push(c.kind === "ok" ? c.value : ROW_COPIES_MIN);
  }
  if (!products.length) return null;
  return { payload: { products }, copies };
}

/** Full print HTML from form rows (expanded copies); null when required fields missing. */
export function buildShelfLabelsSheetFromRows(
  rows: ShelfLabelRowInput[],
  layout: "21" | "8" = "21",
): string | null {
  const parsed = labelsPayloadFromRows(rows);
  if (!parsed) return null;
  const expanded = expandRowCopies(parsed.payload.products, parsed.copies);
  return renderLocalShelfLabelsHtml(expanded, layout);
}