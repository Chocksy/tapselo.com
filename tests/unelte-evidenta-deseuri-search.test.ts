import assert from "node:assert/strict";
import { test } from "node:test";
import {
  filterWasteEntries,
  foldRoSearch,
  normalizeWasteCode,
} from "../src/lib/unelte/evidenta-deseuri-search.ts";
import { assertNonNegativeStock } from "../src/lib/unelte/evidenta-deseuri-validate.ts";
import type { WasteCodeEntry } from "../src/lib/unelte/evidenta-deseuri-types.ts";

const SAMPLE: WasteCodeEntry[] = [
  { code: "15 01 01", name: "ambalaje de hârtie și carton", chapter: "15", hazardous: false },
  { code: "20 01 08", name: "deșeuri biodegradabile", chapter: "20", hazardous: false },
];

test("normalizeWasteCode: digits without spaces", () => {
  assert.equal(normalizeWasteCode("150101"), "15 01 01");
  assert.equal(normalizeWasteCode("15 01 01"), "15 01 01");
});

test("filterWasteEntries: diacritics and digit-only code query", () => {
  const byDiacritic = filterWasteEntries(SAMPLE, "hartie");
  assert.equal(byDiacritic[0]?.code, "15 01 01");
  const byDigits = filterWasteEntries(SAMPLE, "150101");
  assert.equal(byDigits[0]?.code, "15 01 01");
});

test("foldRoSearch strips combining marks", () => {
  assert.ok(foldRoSearch("hârtie").includes("hartie"));
});

test("assertNonNegativeStock rejects negative remainder", () => {
  assert.throws(
    () =>
      assertNonNegativeStock(
        { code: "x", name: "y", qty_generated: 10, qty_valorificat: 8, qty_eliminat: 5 },
        "Rând 1",
      ),
    /negativă/,
  );
});