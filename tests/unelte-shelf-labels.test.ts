// Run after `npm run build` for page HTML checks (TAP-ETICHETE-PRET).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderLabels, unitPrice } from "../src/lib/generators/labels.ts";
import { MOCK_DRAFTS } from "../src/lib/generators/mock.ts";
import { renderDraft } from "../src/lib/generators/render.ts";
import {
  HINT_UNIT_QTY,
  MSG_TOO_MANY_LABELS,
  WARN_PRIOR_PRICE,
  buildShelfLabelsSheetFromRows,
  expandRowCopies,
  normalizeShelfLabelRow,
  renderLocalShelfLabelsHtml,
  rowToLabelProduct,
  totalLabelCount,
  validateShelfLabelRow,
  type ShelfLabelRowInput,
} from "../src/lib/unelte/shelf-labels.ts";
import { resolveEan13Input } from "../src/lib/unelte/barcode-generator.ts";

const dist = (p: string) => readFileSync(join(process.cwd(), "dist", p, "index.html"), "utf8");
const PAGE = "unelte/generator-etichete-pret";

const TITLE = "Generator etichete de preț pentru raft, de printat | Tapselo";
const META =
  "Generator etichete de raft gratuit: completezi denumirea, prețul și gramajul, iar prețul pe kg sau litru se calculează singur. Printezi pe A4, fără cont.";
const H1 = "Generator etichete de preț pentru raft";
const CTA_BODY =
  "În Tapselo setezi prețul de vânzare o dată, iar casa de marcat folosește aceeași valoare.";

/** Must not imply Tapselo shelf labels are printed from the POS catalog/nomenclator. */
const CATALOG_LABEL_CLAIMS = [
  /tipărește etichetele din nomenclator/i,
  /etichete(?:le)?\s+din\s+(?:catalog|nomenclator)/i,
  /din\s+(?:catalog|nomenclator).{0,40}etichete/i,
  /nomenclator.{0,40}etichete(?:le)?\s+de\s+raft/i,
];

const FAQ_QS = [
  "Cum fac etichete de preț pentru raft?",
  "Trebuie să scriu prețul pe kg sau pe litru pe eticheta de raft?",
  "Ce preț anterior trec pe eticheta unui produs la reducere?",
  "Câte etichete încap pe o foaie A4?",
  "Generatorul de etichete este gratuit?",
  "Pot face etichete de raft și cu asistentul AI Tapselo?",
];

const FORBIDDEN = [
  "e-Factura",
  "e-factura",
  "ş",
  "ţ",
  "OpenLabelMaker",
  "tipărește etichetele din nomenclator",
  "din catalog",
  "gratuit cât timp e în beta",
];

test("MCP labels HTML unchanged without local / extra fields (snapshot)", () => {
  const a = renderDraft(MOCK_DRAFTS.labels, "Ab3dEf7hJk").html;
  const b = renderLabels(MOCK_DRAFTS.labels.payload, MOCK_DRAFTS.labels);
  assert.equal(a, b);
});

test("unit price examples from brief", () => {
  const u1 = unitPrice({ price: 12.5, unit: "buc", unit_quantity: 250, unit_label: "g" });
  assert.equal(u1?.value, 50);
  assert.equal(u1?.per, "kg");
  const u2 = unitPrice({ price: 3.5, unit: "buc", unit_quantity: 140, unit_label: "g" });
  assert.equal(u2?.value, 25);
});

test("bulk row shows only unit price in label HTML", () => {
  const html = renderLocalShelfLabelsHtml([
    { name: "Mușchi porc", price: 39.9, unit: "kg", sold_bulk: true },
  ]);
  assert.match(html, /lei \/ kg/);
  assert.doesNotMatch(html, /Preț unitar:/);
  assert.doesNotMatch(html, /lei \/ buc/);
});

test("bulk with buc sale unit normalizes to kg and never renders lei / buc", () => {
  const row: ShelfLabelRowInput = {
    name: "Vrac",
    priceRaw: "10",
    saleUnit: "buc",
    packQtyRaw: "",
    packUnit: "",
    soldBulk: true,
    eanRaw: "",
    previousPriceRaw: "",
    copiesRaw: "1",
  };
  assert.equal(normalizeShelfLabelRow(row).saleUnit, "kg");
  const html = buildShelfLabelsSheetFromRows([row])!;
  assert.match(html, /lei \/ kg/);
  assert.doesNotMatch(html, /lei \/ buc/);
  assert.doesNotMatch(html, /Preț unitar:/);
});

test("print HTML reflects latest row data (not a stale snapshot)", () => {
  const base: ShelfLabelRowInput = {
    name: "Produs",
    priceRaw: "5",
    saleUnit: "buc",
    packQtyRaw: "250",
    packUnit: "g",
    soldBulk: false,
    eanRaw: "",
    previousPriceRaw: "",
    copiesRaw: "1",
  };
  const first = buildShelfLabelsSheetFromRows([base])!;
  const updated = buildShelfLabelsSheetFromRows([{ ...base, priceRaw: "7,50" }])!;
  assert.notEqual(first, updated);
  assert.match(updated, /<b>7<\/b><sup>,50<\/sup>/);
});

test("invalid EAN: warning message and no barcode SVG", () => {
  const bad = resolveEan13Input("5901234123458");
  assert.equal(bad.ok, false);
  if (bad.ok) return;
  assert.match(bad.message, /Cifra de control/);
  const html = renderLocalShelfLabelsHtml([{ name: "Test", price: 5, unit: "buc", ean: "5901234123458" }]);
  assert.doesNotMatch(html, /<svg class="ean"/);
});

test("previous price warning and validation strings", () => {
  const v = validateShelfLabelRow(
    {
      name: "X",
      priceRaw: "10",
      saleUnit: "buc",
      packQtyRaw: "",
      packUnit: "",
      soldBulk: false,
      eanRaw: "",
      previousPriceRaw: "9",
      copiesRaw: "1",
    },
    10,
  );
  assert.equal(v.previousPriceWarning, WARN_PRIOR_PRICE);
  const row = rowToLabelProduct({
    name: "Promo",
    priceRaw: "10",
    saleUnit: "buc",
    packQtyRaw: "",
    packUnit: "",
    soldBulk: false,
    eanRaw: "",
    previousPriceRaw: "15",
    copiesRaw: "1",
  });
  assert.ok(row);
  const html = renderLocalShelfLabelsHtml([row!]);
  assert.match(html, /Preț anterior: <s>15,00 lei<\/s>/);
});

test("21 labels per page grid class count", () => {
  const products = Array.from({ length: 21 }, (_, i) => ({
    name: `P${i}`,
    price: 1 + i * 0.1,
    unit: "buc",
    unit_quantity: 250,
    unit_label: "g",
  }));
  const html = renderLocalShelfLabelsHtml(products);
  assert.equal((html.match(/<article class="lbl">/g) ?? []).length, 21);
  assert.match(html, /grid-template-columns:repeat\(3,1fr\)/);
});

test("copies expansion respects 210 cap message", () => {
  assert.equal(totalLabelCount(Array(10).fill(21)), 210);
  assert.ok(MSG_TOO_MANY_LABELS.includes("210"));
  const expanded = expandRowCopies([{ name: "A", price: 1, unit: "buc" }], [3]);
  assert.equal(expanded.length, 3);
});

test("generator etichete: title, meta, H1 exact", () => {
  const html = dist(PAGE);
  assert.match(html, new RegExp(`<title>${TITLE.replace(/[|]/g, "\\|")}</title>`));
  assert.match(html, new RegExp(`name="description" content="${META.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`));
  assert.match(html, new RegExp(`<h1[^>]*>${H1}</h1>`));
  assert.ok(html.includes(HINT_UNIT_QTY));
  assert.doesNotMatch(html, /sl-preview-btn/);
  assert.match(html, /sl-preview-scaler/);
  assert.match(html, /<link rel="canonical" href="https:\/\/tapselo\.com\/unelte\/generator-etichete-pret\/">/);
  assert.doesNotMatch(html, /noindex/i);
});

test("local 21-up HTML includes enlarged barcode CSS without MCP snapshot change", () => {
  const local = renderLocalShelfLabelsHtml([{ name: "T", price: 1, unit: "buc" }]);
  assert.match(local, /\.lbl \.bc\{height:13mm/);
  const mcp = renderLabels(MOCK_DRAFTS.labels.payload, MOCK_DRAFTS.labels);
  assert.doesNotMatch(mcp, /\.lbl \.bc\{height:13mm/);
});

test("generator etichete: visible FAQ matches FAQPage JSON-LD", () => {
  const html = dist(PAGE);
  for (const q of FAQ_QS) {
    assert.ok(html.includes(q), `missing FAQ question: ${q}`);
  }
  const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g);
  assert.ok(ldMatch?.length);
  const faqLd = ldMatch!
    .map((s) => JSON.parse(s.replace(/<script type="application\/ld\+json">/, "").replace(/<\/script>/, "")))
    .find((j) => j["@type"] === "FAQPage");
  assert.ok(faqLd);
  const main = faqLd.mainEntity as { name: string; acceptedAnswer: { text: string } }[];
  assert.equal(main.length, FAQ_QS.length);
  for (let i = 0; i < FAQ_QS.length; i++) {
    assert.equal(main[i].name, FAQ_QS[i]);
    assert.ok(html.includes(main[i].acceptedAnswer.text), `visible answer for ${FAQ_QS[i]}`);
  }
});

test("generator etichete: forbidden phrases absent in tool and guide body", () => {
  const html = dist(PAGE);
  const start = html.indexOf('id="shelf-labels-tool"');
  const end = html.indexOf('id="related-title"');
  assert.ok(start > 0 && end > start);
  const slice = html.slice(start, end);
  for (const phrase of FORBIDDEN) {
    assert.ok(!slice.includes(phrase), `forbidden phrase found: ${phrase}`);
  }
});

test("generator etichete: CTA body and no catalog-origin label claims", () => {
  const html = dist(PAGE);
  assert.ok(html.includes(CTA_BODY), "missing ToolShell ctaBody");
  for (const pattern of CATALOG_LABEL_CLAIMS) {
    assert.doesNotMatch(html, pattern, `catalog label claim matched: ${pattern}`);
  }
});

test("llms.txt lists generator etichete pret", () => {
  const txt = readFileSync(join(process.cwd(), "dist", "llms.txt"), "utf8");
  assert.match(
    txt,
    /- \[Generator etichete de preț pentru raft\]\(https:\/\/tapselo\.com\/unelte\/generator-etichete-pret\/\):/,
  );
});