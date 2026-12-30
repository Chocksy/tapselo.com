import type { WasteCodeEntry } from "./evidenta-deseuri-types.ts";

/** Fold Romanian diacritics for case-insensitive search (e.g. hartie → hârtie). */
export function foldRoSearch(s: string): string {
  return s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
}

/** Six-digit EU waste code with spaces: `15 01 01`. */
export function normalizeWasteCode(raw: string): string {
  const d = raw.replace(/\D/g, "");
  if (d.length !== 6) return raw.trim();
  return `${d.slice(0, 2)} ${d.slice(2, 4)} ${d.slice(4, 6)}`;
}

function codeDigits(code: string): string {
  return code.replace(/\D/g, "");
}

export function wasteEntryMatchesQuery(entry: WasteCodeEntry, rawQuery: string): boolean {
  const q = rawQuery.trim();
  if (q.length < 2) return false;
  const qFold = foldRoSearch(q);
  const qDigits = q.replace(/\D/g, "");
  if (qDigits.length >= 4) {
    const entryDigits = codeDigits(entry.code);
    if (entryDigits.includes(qDigits) || entry.code.includes(q)) return true;
  }
  if (entry.code.includes(q)) return true;
  if (foldRoSearch(entry.name).includes(qFold)) return true;
  return false;
}

export function filterWasteEntries(entries: WasteCodeEntry[], rawQuery: string, limit = 12): WasteCodeEntry[] {
  const q = rawQuery.trim();
  if (q.length < 2) return [];
  return entries.filter((e) => wasteEntryMatchesQuery(e, q)).slice(0, limit);
}