import type { EvidentaDeseuriRow } from "./evidenta-deseuri-types.ts";

export function stockRemaining(row: EvidentaDeseuriRow): number | undefined {
  const g = row.qty_generated;
  if (g === undefined || !Number.isFinite(g)) return undefined;
  const v = row.qty_valorificat ?? 0;
  const e = row.qty_eliminat ?? 0;
  const s = g - v - e;
  return Number.isFinite(s) ? s : undefined;
}

/** Throws if generated − valorificat − eliminat would be negative. */
export function assertNonNegativeStock(row: EvidentaDeseuriRow, rowLabel: string): void {
  if (row.qty_generated === undefined) return;
  const st = stockRemaining(row);
  if (st !== undefined && st < 0) {
    throw new Error(`${rowLabel}: cantitatea rămasă în stoc nu poate fi negativă.`);
  }
  const q = [row.qty_generated, row.qty_valorificat, row.qty_eliminat, row.qty_predat];
  for (const n of q) {
    if (n !== undefined && n < 0) throw new Error(`${rowLabel}: cantitățile nu pot fi negative.`);
  }
}