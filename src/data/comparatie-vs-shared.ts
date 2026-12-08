/** Shared types and copy constants for /comparatie/* vs pages. */

export const COMPARATIE_ACCESSED_RO = "8 decembrie 2026";

export type ComparatieCell = {
  answer: string;
  href: string;
  label?: string;
  secondary?: { href: string; label?: string };
};

/** Decision table: SmartBill POS | Oblio | Tapselo (sources per cell). */
export type ComparatieTripleRow = {
  criterion: string;
  smartbill: ComparatieCell;
  oblio: ComparatieCell;
  tapselo: ComparatieCell;
  highlight?: boolean;
};
