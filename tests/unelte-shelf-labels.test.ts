// Run after `npm run build` for page HTML checks (TAP-ETICHETE-PRET).
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { resolveChromeExecutable } from "../scripts/playwright-chrome.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  LABEL_BARCODE_MIN_HEIGHT_MM,
  LABEL_BARCODE_MIN_WIDTH_MM,
  LABEL_SHEET_A4_WIDTH_PX,
  leiBaniParts,
  renderLabels,
  unitPrice,
} from "../src/lib/generators/labels.ts";
import { MOCK_DRAFTS } from "../src/lib/generators/mock.ts";
import { renderDraft } from "../src/lib/generators/render.ts";
import {
  HINT_UNIT_QTY,
  MSG_TOO_MANY_LABELS,
  WARN_PRIOR_PRICE,
  buildShelfLabelsSheetFromRows,
  expandRowCopies,
  labelsPayloadFromRows,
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

test("renderDraft and renderLabels give the same MCP labels HTML", () => {
  const a = renderDraft(MOCK_DRAFTS.labels, "Ab3dEf7hJk").html;
  const b = renderLabels(MOCK_DRAFTS.labels.payload, MOCK_DRAFTS.labels);
  assert.equal(a, b);
});

test("MCP labels HTML matches committed fixture", () => {
  const fixture = readFileSync(join(process.cwd(), "tests/fixtures/mcp-labels-mock.html"), "utf8");
  const html = renderLabels(MOCK_DRAFTS.labels.payload, MOCK_DRAFTS.labels);
  assert.equal(html, fixture);
});

const blankRow = (): ShelfLabelRowInput => ({
  name: "",
  priceRaw: "",
  saleUnit: "buc",
  packQtyRaw: "",
  packUnit: "",
  soldBulk: false,
  eanRaw: "",
  previousPriceRaw: "",
  copiesRaw: "1",
});

test("labelsPayloadFromRows skips blank rows", () => {
  const full: ShelfLabelRowInput = {
    ...blankRow(),
    name: "Simplu",
    priceRaw: "5",
  };
  const parsed = labelsPayloadFromRows([full, blankRow(), blankRow()]);
  assert.ok(parsed);
  assert.equal(parsed!.payload.products.length, 1);
  assert.equal(parsed!.copies.length, 1);
  const sheet = buildShelfLabelsSheetFromRows([full, blankRow(), blankRow()]);
  assert.ok(sheet);
  assert.equal((sheet!.match(/<article class="lbl">/g) ?? []).length, 1);
});

test("labelsPayloadFromRows rejects partially filled row", () => {
  assert.equal(labelsPayloadFromRows([{ ...blankRow(), name: "Doar nume" }]), null);
});

test("wrong unit price regressions (bulk and decimal qty)", () => {
  const bulkLeftoverQty: ShelfLabelRowInput = {
    ...blankRow(),
    name: "Vrac",
    priceRaw: "45",
    saleUnit: "buc",
    packQtyRaw: "250",
    packUnit: "g",
    soldBulk: true,
  };
  const bulkP = rowToLabelProduct(bulkLeftoverQty)!;
  assert.equal(bulkP.price, 45);
  const bulkHtml = renderLocalShelfLabelsHtml([bulkP]);
  assert.match(bulkHtml, /<b>45<\/b>/);
  assert.doesNotMatch(bulkHtml, /180/);

  const bulkBucLeft: ShelfLabelRowInput = {
    ...blankRow(),
    name: "Vrac 2",
    priceRaw: "6",
    saleUnit: "kg",
    packQtyRaw: "2",
    packUnit: "buc",
    soldBulk: true,
  };
  const bulk2 = rowToLabelProduct(bulkBucLeft)!;
  const html2 = renderLocalShelfLabelsHtml([bulk2]);
  assert.doesNotMatch(html2, /lei \/ buc/);
  assert.match(html2, /lei \/ kg/);

  const saleKgPackG: ShelfLabelRowInput = {
    ...blankRow(),
    name: "Făină",
    priceRaw: "50",
    saleUnit: "kg",
    packQtyRaw: "250",
    packUnit: "g",
  };
  const kgP = rowToLabelProduct(saleKgPackG)!;
  const html3 = renderLocalShelfLabelsHtml([kgP]);
  assert.doesNotMatch(html3, /200,00/);

  const dotQtyKg: ShelfLabelRowInput = {
    ...blankRow(),
    name: "Ulei",
    priceRaw: "12,50",
    saleUnit: "buc",
    packQtyRaw: "0.250",
    packUnit: "kg",
  };
  const dotP = rowToLabelProduct(dotQtyKg)!;
  assert.equal(dotP.unit_quantity, 0.25);
  const html4 = renderLocalShelfLabelsHtml([dotP]);
  assert.match(html4, /50,00 lei \/ kg/);
});

test("local labels omit unit line when unit price equals sale price", () => {
  const html = renderLocalShelfLabelsHtml([
    { name: "Apă 1 l", price: 8, unit: "buc", unit_quantity: 1, unit_label: "l" },
  ]);
  assert.doesNotMatch(html, /Preț unitar:/);
  assert.match(html, /<span>lei \/ buc<\/span>/);
  assert.match(html, /<b>8<\/b><sup>,00<\/sup>/);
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

test("leiBaniParts keeps decimals for thousands-grouped prices", () => {
  assert.deepEqual(leiBaniParts(1234.5), ["1.234", "50"]);
  const html = renderLocalShelfLabelsHtml([{ name: "Scump", price: 1234.5, unit: "buc" }]);
  assert.match(html, /<b>1\.234<\/b><sup>,50<\/sup>/);
  assert.match(html, /lei \/ buc/);
});

test("local labels omit empty unit price line; MCP keeps dotted placeholder", () => {
  const p = { name: "Simplu", price: 5, unit: "buc" as const };
  const local = renderLocalShelfLabelsHtml([p]);
  assert.doesNotMatch(local, /Preț unitar:/);
  const mcp = renderLabels({ products: [p] }, MOCK_DRAFTS.labels);
  assert.match(mcp, /Preț unitar: ............ lei \/ kg/);
});

const LONG_DISCOUNTED_NAME = "Ciocolată neagră cu migdale prăjite și alune";

test("local 21-up CSS clamps crowded labels to one title line", () => {
  const html = renderLocalShelfLabelsHtml([
    { name: LONG_DISCOUNTED_NAME, price: 8, unit: "buc", unit_quantity: 100, unit_label: "g", previous_price: 12 },
  ]);
  assert.match(html, /-webkit-line-clamp:2/);
  assert.match(html, /\.lbl:has\(\.up\):has\(\.prior\) h2\{-webkit-line-clamp:1\}/);
  assert.match(html, new RegExp(`min-width:${LABEL_BARCODE_MIN_WIDTH_MM}mm`));
});

test("local 8-up CSS does not single-line clamp discounted labels", () => {
  const html = renderLocalShelfLabelsHtml(
    [
      {
        name: LONG_DISCOUNTED_NAME,
        price: 12.5,
        unit: "buc",
        unit_quantity: 250,
        unit_label: "g",
        ean: "5901234123457",
        previous_price: 15,
      },
    ],
    "8",
  );
  assert.doesNotMatch(html, /\.lbl:has\(\.up\):has\(\.prior\) h2\{-webkit-line-clamp:1\}/);
  assert.match(html, /-webkit-line-clamp:3/);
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

test("local 21-up HTML includes browser-only layout CSS without MCP snapshot change", () => {
  const local = renderLocalShelfLabelsHtml([{ name: "T", price: 1, unit: "buc" }]);
  assert.match(local, new RegExp(`min-width:${LABEL_BARCODE_MIN_WIDTH_MM}mm`));
  const mcp = renderLabels(MOCK_DRAFTS.labels.payload, MOCK_DRAFTS.labels);
  assert.doesNotMatch(mcp, new RegExp(`min-width:${LABEL_BARCODE_MIN_WIDTH_MM}mm`));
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

const DIST = join(process.cwd(), "dist");
const CHROME = resolveChromeExecutable();

async function withDistServer(run: (port: number) => Promise<void>) {
  const types: Record<string, string> = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript" };
  const server = createServer((req, res) => {
    let p = join(DIST, decodeURIComponent((req.url ?? "/").split("?")[0]));
    if (existsSync(p) && statSync(p).isDirectory()) p = join(p, "index.html");
    if (!existsSync(p)) return void res.writeHead(404).end();
    res.writeHead(200, { "content-type": types[p.slice(p.lastIndexOf("."))] ?? "application/octet-stream" }).end(
      readFileSync(p),
    );
  }).listen(0);
  const port = (server.address() as { port: number }).port;
  try {
    await run(port);
  } finally {
    server.close();
  }
}

async function fillStressShelfForm(page: import("playwright-core").Page) {
  await page.evaluate(() => localStorage.removeItem("tapselo_shelf_labels_v1"));
  await page.reload({ waitUntil: "load" });
  await page.fill("#sl-name-0", "Ciocolată neagră cu migdale prăjite și alune");
  await page.fill("#sl-price-0", "12,50");
  await page.fill("#sl-qty-0", "250");
  await page.fill("#sl-ean-0", "590123412345");
  await page.fill("#sl-prior-0", "15,00");
  await page.fill("#sl-name-1", "Brânză telemea vrac");
  await page.fill("#sl-price-1", "45,00");
  await page.check("#sl-bulk-1");
  await page.fill("#sl-name-2", "Cafea măcinată");
  await page.fill("#sl-price-2", "22,00");
  await page.fill("#sl-qty-2", "250");
  await page.fill("#sl-ean-2", "590123412345");
  await page.fill("#sl-prior-2", "28,00");
  await page.waitForSelector("#sl-preview-scaler:not(.hidden)", { timeout: 5000 });
  await page.waitForTimeout(800);
}

test(
  "generator etichete: preview shows full A4 sheet scaled at 390 and 1280 (21 and 8 per page)",
  { skip: CHROME ? false : "no Chrome", timeout: 60_000 },
  async () => {
    const { chromium } = await import("playwright-core");
    assert.equal(LABEL_SHEET_A4_WIDTH_PX, 794);
    await withDistServer(async (port) => {
      const browser = await chromium.launch({ executablePath: CHROME, headless: true });
      try {
        for (const width of [390, 1280]) {
          for (const layout of ["21", "8"] as const) {
            const page = await browser.newPage({ viewport: { width, height: 900 } });
            await page.goto(`http://127.0.0.1:${port}/${PAGE}/`, { waitUntil: "load" });
            await fillStressShelfForm(page);
            if (layout === "8") {
              await page.selectOption("#sl-layout", "8");
              await page.waitForTimeout(500);
            }
            const result = await page.evaluate(
              ({ layout21, layout8, longName, minWmm, minHmm }) => {
                const pxPerMm = 96 / 25.4;
                const iframe = document.getElementById("sl-preview-frame") as HTMLIFrameElement | null;
                const vp = document.getElementById("sl-preview-viewport");
                const doc = iframe?.contentDocument;
                if (!iframe || !vp || !doc) return { ok: false, reason: "missing preview" };
                const frameW = iframe.offsetWidth;
                if (frameW < 700) return { ok: false, reason: `iframe ${frameW}px wide (expected ~794)` };
                const issues: string[] = [];
                for (const lbl of doc.querySelectorAll(".lbl")) {
                  const el = lbl as HTMLElement;
                  if (el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2) {
                    issues.push(
                      `label cell overflow scroll ${el.scrollWidth}x${el.scrollHeight} client ${el.clientWidth}x${el.clientHeight}`,
                    );
                  }
                  const bc = el.querySelector(".bc") as HTMLElement | null;
                  const svg = bc?.querySelector("svg") as SVGSVGElement | null;
                  if (svg) {
                    const r = svg.getBoundingClientRect();
                    const wMm = r.width / pxPerMm;
                    const hMm = r.height / pxPerMm;
                    const name = el.querySelector("h2")?.textContent?.slice(0, 24) ?? "?";
                    if (wMm < minWmm - 0.6 || hMm < minHmm - 0.6) {
                      issues.push(`barcode ${name} ${wMm.toFixed(1)}×${hMm.toFixed(1)}mm < ${minWmm}×${minHmm}`);
                    }
                  }
                }
                if (document.documentElement.scrollWidth > window.innerWidth) {
                  issues.push(`page overflow ${document.documentElement.scrollWidth} > ${window.innerWidth}`);
                }

                const crowded = [...doc.querySelectorAll(".lbl")].find((lbl) =>
                  lbl.querySelector("h2")?.textContent?.includes("Ciocolată"),
                ) as HTMLElement | undefined;

                if (layout8) {
                  if (!crowded) issues.push("missing crowded Ciocolată label");
                  else {
                    const h2 = crowded.querySelector("h2") as HTMLElement;
                    if (h2.scrollHeight > h2.clientHeight + 2) {
                      issues.push(
                        `8-up h2 truncated scroll ${h2.scrollHeight} > client ${h2.clientHeight}`,
                      );
                    }
                    if (!h2.textContent?.includes(longName)) {
                      issues.push("8-up h2 text missing full long discounted name");
                    }
                  }
                }

                if (layout21) {
                  if (!crowded) issues.push("missing crowded Ciocolată label (21-up)");
                  else {
                    const prior = crowded.querySelector(".prior") as HTMLElement | null;
                    const bc = crowded.querySelector(".bc") as HTMLElement | null;
                    if (prior && bc) {
                      const gapPx = bc.getBoundingClientRect().top - prior.getBoundingClientRect().bottom;
                      const gapMm = gapPx / pxPerMm;
                      if (gapMm < 0.95) issues.push(`prior–bc gap ${gapMm.toFixed(2)}mm < 1mm`);
                    }
                  }
                  const shortCoffee = [...doc.querySelectorAll(".lbl")].find((lbl) =>
                    lbl.querySelector("h2")?.textContent?.includes("Cafea măcinată"),
                  ) as HTMLElement | undefined;
                  if (!shortCoffee) issues.push("missing Cafea măcinată label");
                  const sheet = doc.querySelector("main.sheet") as HTMLElement | null;
                  if (sheet) {
                    const pcs = doc.defaultView!.getComputedStyle(sheet);
                    const padTop = parseFloat(pcs.paddingTop);
                    const padLeft = parseFloat(pcs.paddingLeft);
                    const wantTop = (8 * 96) / 25.4;
                    const wantSide = (6 * 96) / 25.4;
                    if (Math.abs(padTop - wantTop) > 1.5 || Math.abs(padLeft - wantSide) > 1.5) {
                      issues.push(`sheet padding ${padTop}px ${pcs.paddingLeft}px not ~8mm/6mm`);
                    }
                  }
                }

                return { ok: issues.length === 0, issues, frameW };
              },
              {
                layout21: layout === "21",
                layout8: layout === "8",
                longName: LONG_DISCOUNTED_NAME,
                minWmm: LABEL_BARCODE_MIN_WIDTH_MM,
                minHmm: LABEL_BARCODE_MIN_HEIGHT_MM,
              },
            );
            assert.ok(result.ok, `${width}px layout ${layout}: ${result.reason ?? result.issues?.join("; ")}`);
            await page.close();
          }
        }
      } finally {
        await browser.close();
      }
    });
  },
);

test(
  "generator etichete: copies over 21 keeps inline warning visible after debounce",
  { skip: CHROME ? false : "no Chrome", timeout: 30_000 },
  async () => {
    await withDistServer(async (port) => {
      const { chromium } = await import("playwright-core");
      const browser = await chromium.launch({ executablePath: CHROME, headless: true });
      try {
        const page = await browser.newPage();
        await page.goto(`http://127.0.0.1:${port}/${PAGE}/`, { waitUntil: "load" });
        await page.evaluate(() => localStorage.removeItem("tapselo_shelf_labels_v1"));
        await page.reload({ waitUntil: "load" });
        const row0 = page.locator(".sl-row").first();
        await row0.locator(".sl-name").fill("Test");
        await row0.locator(".sl-price").fill("10");
        const copies = row0.locator(".sl-copies");
        await copies.fill("30");
        await copies.blur();
        const warn = row0.locator(".sl-copies-warn");
        await page.waitForTimeout(2000);
        assert.ok(await warn.isVisible());
        assert.match((await warn.textContent()) ?? "", /21 de etichete per rând/);
        assert.equal(await copies.inputValue(), "21");
        assert.equal(await copies.getAttribute("aria-invalid"), "true");

        await copies.fill("5");
        await copies.blur();
        await page.waitForTimeout(500);
        assert.ok(await warn.isHidden());
        assert.equal((await warn.textContent()) ?? "", "");
        assert.notEqual(await copies.getAttribute("aria-invalid"), "true");
        const describedText = await copies.evaluate((el) => {
          const ids = el.getAttribute("aria-describedby")?.split(/\s+/) ?? [];
          return ids.map((id) => document.getElementById(id)?.textContent ?? "").join(" ");
        });
        assert.doesNotMatch(describedText, /21 de etichete per rând/);
      } finally {
        await browser.close();
      }
    });
  },
);

async function ariaDescribedText(copies: import("playwright-core").Locator): Promise<string> {
  return copies.evaluate((el) => {
    const ids = el.getAttribute("aria-describedby")?.split(/\s+/) ?? [];
    return ids.map((id) => document.getElementById(id)?.textContent ?? "").join(" ");
  });
}

test(
  "generator etichete: unticking vrac restores buc and unit price for packaged product",
  { skip: CHROME ? false : "no Chrome", timeout: 30_000 },
  async () => {
    await withDistServer(async (port) => {
      const { chromium } = await import("playwright-core");
      const browser = await chromium.launch({ executablePath: CHROME, headless: true });
      try {
        const page = await browser.newPage();
        await page.goto(`http://127.0.0.1:${port}/${PAGE}/`, { waitUntil: "load" });
        await page.evaluate(() => localStorage.removeItem("tapselo_shelf_labels_v1"));
        await page.reload({ waitUntil: "load" });
        const row = page.locator(".sl-row").first();
        await row.locator(".sl-name").fill("Simplu");
        await row.locator(".sl-price").fill("12,50");
        await row.locator(".sl-qty").fill("250");
        await page.waitForTimeout(600);
        const previewHtml = async () =>
          page.evaluate(() => {
            const doc = (document.getElementById("sl-preview-frame") as HTMLIFrameElement | null)?.contentDocument;
            return doc?.querySelector("main.sheet")?.innerHTML ?? "";
          });
        assert.match(await previewHtml(), /lei \/ buc/);
        assert.match(await previewHtml(), /50,00 lei \/ kg/);
        await row.locator(".sl-bulk").check();
        await page.waitForTimeout(600);
        await row.locator(".sl-bulk").uncheck();
        await page.waitForTimeout(800);
        assert.equal(await row.locator(".sl-sale-unit").inputValue(), "buc");
        const html = await previewHtml();
        assert.match(html, /lei \/ buc/);
        assert.doesNotMatch(html, /lei \/ kg<\/span>/);
        assert.match(html, /Preț unitar:.*50,00 lei \/ kg/);
        const frame = page.frameLocator("#sl-preview-frame");
        assert.equal(await frame.locator("#print-btn").count(), 0);
      } finally {
        await browser.close();
      }
    });
  },
);

test(
  "generator etichete: preview omits print button; print tab keeps working Printează",
  { skip: CHROME ? false : "no Chrome", timeout: 30_000 },
  async () => {
    await withDistServer(async (port) => {
      const { chromium } = await import("playwright-core");
      const browser = await chromium.launch({ executablePath: CHROME, headless: true });
      try {
        const page = await browser.newPage();
        await page.goto(`http://127.0.0.1:${port}/${PAGE}/`, { waitUntil: "load" });
        await page.evaluate(() => localStorage.removeItem("tapselo_shelf_labels_v1"));
        await page.reload({ waitUntil: "load" });
        await page.locator(".sl-row").first().locator(".sl-name").fill("Test");
        await page.locator(".sl-row").first().locator(".sl-price").fill("10");
        await page.waitForSelector("#sl-preview-scaler:not(.hidden)", { timeout: 5000 });
        await page.waitForTimeout(500);
        assert.equal(await page.frameLocator("#sl-preview-frame").locator("#print-btn").count(), 0);

        const [popup] = await Promise.all([page.waitForEvent("popup"), page.locator("#sl-print").click()]);
        await popup.waitForLoadState();
        const printBtn = popup.locator("#print-btn");
        await printBtn.waitFor({ state: "visible" });
        await popup.evaluate(() => {
          window.print = () => {
            (window as Window & { __printed?: boolean }).__printed = true;
          };
        });
        await printBtn.click();
        assert.equal(
          await popup.evaluate(() => (window as Window & { __printed?: boolean }).__printed === true),
          true,
        );
      } finally {
        await browser.close();
      }
    });
  },
);

test(
  "generator etichete: copies warning ids stable after deleting another row",
  { skip: CHROME ? false : "no Chrome", timeout: 30_000 },
  async () => {
    await withDistServer(async (port) => {
      const { chromium } = await import("playwright-core");
      const browser = await chromium.launch({ executablePath: CHROME, headless: true });
      try {
        const page = await browser.newPage();
        await page.goto(`http://127.0.0.1:${port}/${PAGE}/`, { waitUntil: "load" });
        await page.evaluate(() => localStorage.removeItem("tapselo_shelf_labels_v1"));
        await page.reload({ waitUntil: "load" });
        assert.equal(await page.locator(".sl-row").count(), 3);

        const row3 = page.locator(".sl-row").nth(2);
        await row3.locator(".sl-name").fill("Al treilea");
        await row3.locator(".sl-price").fill("9");
        await row3.locator(".sl-copies").fill("30");
        await row3.locator(".sl-copies").blur();
        await page.waitForTimeout(400);

        const warnedRowId = await row3.getAttribute("data-row-id");
        await page.locator(".sl-row").first().locator(".sl-remove").click();
        assert.equal(await page.locator(".sl-row").count(), 2);

        const warnedRow = page.locator(`.sl-row[data-row-id="${warnedRowId}"]`);
        const warnedCopies = warnedRow.locator(".sl-copies");
        assert.equal(await warnedCopies.inputValue(), "21");
        await warnedCopies.fill("5");
        await warnedCopies.blur();
        await page.waitForTimeout(400);

        assert.doesNotMatch(await ariaDescribedText(warnedCopies), /21 de etichete per rând/);
        assert.notEqual(await warnedCopies.getAttribute("aria-invalid"), "true");

        const dupIds = await page.evaluate(() => {
          const seen = new Set<string>();
          const dups: string[] = [];
          for (const el of document.querySelectorAll("[id]")) {
            const id = el.id;
            if (!id) continue;
            if (seen.has(id)) dups.push(id);
            seen.add(id);
          }
          return dups;
        });
        assert.deepEqual(dupIds, []);

        const otherRow = page.locator(".sl-row").first();
        await otherRow.locator(".sl-name").fill("Altul");
        await otherRow.locator(".sl-price").fill("7");
        await otherRow.locator(".sl-copies").fill("30");
        await otherRow.locator(".sl-copies").blur();
        await page.waitForTimeout(400);

        assert.match(await ariaDescribedText(otherRow.locator(".sl-copies")), /21 de etichete per rând/);
        assert.doesNotMatch(await ariaDescribedText(warnedCopies), /21 de etichete per rând/);
      } finally {
        await browser.close();
      }
    });
  },
);

test(
  "generator etichete: deleting many rows stays fast and does not re-wire listeners",
  { skip: CHROME ? false : "no Chrome", timeout: 60_000 },
  async () => {
    await withDistServer(async (port) => {
      const { chromium } = await import("playwright-core");
      const browser = await chromium.launch({ executablePath: CHROME, headless: true });
      try {
        const page = await browser.newPage();
        await page.goto(`http://127.0.0.1:${port}/${PAGE}/`, { waitUntil: "load" });
        await page.evaluate(() => localStorage.removeItem("tapselo_shelf_labels_v1"));
        await page.reload({ waitUntil: "load" });
        for (let i = 0; i < 17; i++) await page.click("#sl-add-row");
        assert.equal(await page.locator(".sl-row").count(), 20);
        const deleteMs: number[] = [];
        for (let i = 0; i < 15; i++) {
          const t0 = Date.now();
          await page.locator(".sl-remove").first().click();
          deleteMs.push(Date.now() - t0);
        }
        assert.ok(deleteMs.every((ms) => ms < 400), deleteMs.join(", "));
        const wired = await page.evaluate(() => {
          const rows = [...document.querySelectorAll(".sl-row")] as HTMLElement[];
          return { rows: rows.length, wired: rows.filter((el) => el.dataset.wired === "1").length };
        });
        assert.equal(wired.wired, wired.rows);
        const typeStart = Date.now();
        await page.locator(".sl-name").first().fill("Test rapid");
        await page.waitForTimeout(550);
        assert.ok(Date.now() - typeStart < 3000);
      } finally {
        await browser.close();
      }
    });
  },
);