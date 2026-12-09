// Run after `npm run build`.
// /comparatie/smartbill-vs-oblio-casa-de-marcat/
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const file = join(process.cwd(), "dist/comparatie/smartbill-vs-oblio-casa-de-marcat/index.html");

const META =
  "SmartBill POS sau Oblio pentru casa de marcat? Comparăm platformele, prețul și facturarea, plus unde se potrivește Tapselo. Surse la fiecare rând.";

const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
const text = (html: string) =>
  decode(html.replace(/<script\b[\s\S]*?<\/script>/gi, "").replace(/<style\b[\s\S]*?<\/style>/gi, "").replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();

async function page() {
  const html = await readFile(file, "utf8");
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  const article = /<article[^>]*data-vs-comparatie[^>]*>([\s\S]*?)<\/article>/.exec(html)?.[1] ?? "";
  return { html, blocks, article };
}

const PRINTER_BRANDS = /Datecs|Daisy|Tremol|FP-700|FP700|Activa|Adpos|Eltrade|Partner/i;

test("meta description length (team limit 155)", () => {
  assert.equal(META.length, 146);
  assert.ok(META.length <= 155);
});

test("JSON-LD: Article (Organization), FAQPage, BreadcrumbList; no ratings", async () => {
  const { blocks, html } = await page();
  const types = blocks.map((b) => b["@type"]).sort();
  assert.deepEqual(types, ["Article", "BreadcrumbList", "FAQPage"]);
  assert.doesNotMatch(html, /AggregateRating|"Review"|ratingValue/);
  const articleLd = blocks.find((b) => b["@type"] === "Article");
  assert.equal(articleLd.author["@type"], "Organization");
  assert.equal(articleLd.author.name, "Tapselo");
});

test("canonical, title, single pg-h1", async () => {
  const { html } = await page();
  assert.match(html, /<link rel="canonical" href="https:\/\/tapselo\.com\/comparatie\/smartbill-vs-oblio-casa-de-marcat\/"/);
  assert.match(html, /<title>SmartBill vs Oblio pentru casa de marcat \(2026\) \| Tapselo<\/title>/);
  assert.match(html, new RegExp(`<meta name="description" content="${META.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`));
  assert.equal((html.match(/<h1 class="pg-h1"/g) ?? []).length, 1);
  const h1 = text(/<h1 class="pg-h1"[^>]*>([\s\S]*?)<\/h1>/.exec(html)?.[1] ?? "");
  assert.equal(h1, "SmartBill vs Oblio pentru casa de marcat: comparație cu Tapselo");
});

test("lead and no personal byline", async () => {
  const { html } = await page();
  const t = text(html);
  assert.ok(t.includes("Tapselo este produsul nostru"));
  assert.ok(t.includes("Fapte verificate la"));
  assert.ok(!t.includes("De Razvan Ciocanel"));
});

test("visible FAQ equals FAQPage JSON-LD (3 items)", async () => {
  const { blocks, article } = await page();
  const faq = blocks.find((b) => b["@type"] === "FAQPage").mainEntity;
  assert.equal(faq.length, 3);
  const visible = [...article.matchAll(/<summary[^>]*>([\s\S]*?)<\/summary>\s*<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => [text(m[1]), text(m[2])]);
  assert.equal(visible.length, 3);
  assert.deepEqual(
    visible,
    faq.map((q: { name: string; acceptedAnswer: { text: string } }) => [q.name, q.acceptedAnswer.text]),
  );
});

test("copy: ș/ț, verdict blocks, dumneavoastră register", async () => {
  const { article } = await page();
  const t = text(article);
  assert.ok(!/[şţŞŢ]/.test(t));
  assert.ok(!/\btu\b/i.test(t) || /statusuri/i.test(t), "informal tu form");
  assert.match(t, /Alegeți SmartBill POS dacă/);
  assert.match(t, /Alegeți Oblio dacă/);
  assert.match(t, /Alegeți Tapselo dacă/);
});

test("no fiscal printer brand names", async () => {
  const { article } = await page();
  assert.ok(!PRINTER_BRANDS.test(text(article)));
  assert.ok(!PRINTER_BRANDS.test(article));
});

test("Tapselo price canon exact; no bare gratuit for Tapselo", async () => {
  const { article, html } = await page();
  const approved = "gratuit cât timp e în beta, apoi 79/129 lei/lună + TVA";
  const t = text(article);
  assert.ok(t.includes(approved));
  assert.ok(!/Tapselo[^.]{0,80}\bgratuit\b(?! cât timp)/i.test(t));
  assert.doesNotMatch(html, /SoftwareApplication|"Offer"/);
});

test("decision table source notes: no stray whitespace around punctuation", async () => {
  const { article } = await page();
  const notes = [...article.matchAll(/<span class="bestof-note">([\s\S]*?)<\/span>/g)].map((m) =>
    decode(m[1].replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim(),
  );
  assert.ok(notes.length > 0);
  for (const note of notes) {
    assert.ok(!note.includes("( "), `stray space after "(": ${note}`);
    assert.ok(!note.includes(" ,"), `stray space before comma: ${note}`);
    assert.ok(!note.includes(" ;"), `stray space before semicolon: ${note}`);
  }
  const smartbillProducer = notes.find((n) => n.startsWith("(SmartBill POS, accesat la"));
  const oblioTrial = notes.find((n) => n.startsWith("(oblio.eu; preț onest, accesat la"));
  assert.ok(smartbillProducer, `expected SmartBill POS note, got: ${notes.slice(0, 3).join(" | ")}`);
  assert.ok(oblioTrial, `expected oblio.eu dual-source note, got: ${notes.join(" | ")}`);
  assert.match(smartbillProducer!, /^\(SmartBill POS, accesat la 8 decembrie 2026\)$/);
  assert.match(oblioTrial!, /^\(oblio\.eu; preț onest, accesat la 8 decembrie 2026\)$/);
});

test("decision table has four columns", async () => {
  const { article } = await page();
  assert.ok(article.includes("<th scope=\"col\">Tapselo</th>"));
  assert.ok(article.includes("accesat la 8 decembrie 2026"));
  const tbody = article.match(/<tbody>([\s\S]*?)<\/tbody>/)?.[1] ?? "";
  assert.equal((tbody.match(/neverificat/g) ?? []).length, 1, "only Oblio offline remains neverificat in table");
});

test("SmartBill e-Factura and offline cite produse/pos", async () => {
  const { article } = await page();
  assert.ok(article.includes("Conecteaza SmartBill POS la SmartBill Gestiune si rezolvi tot ce tine de e-Factura"));
  assert.ok(article.includes("SmartBill POS functioneaza atat offline, cat si online"));
  assert.ok(article.includes('href="https://www.smartbill.ro/produse/pos"'));
});

test("FAQ 3 uses tejghea wording and price canon", async () => {
  const { blocks } = await page();
  const faq3 = blocks.find((b) => b["@type"] === "FAQPage").mainEntity[2].acceptedAnswer.text;
  assert.match(faq3, /La tejghea, Tapselo rulează pe/);
  assert.match(faq3, /iar Tapselo este gratuit cât timp e în beta, apoi 79\/129 lei\/lună \+ TVA/);
});

test("Oblio trial cites oblio.eu and preț onest; bon fiscal quote without hedging", async () => {
  const { article } = await page();
  assert.ok(!article.includes("fără detalii de model"));
  assert.ok(article.includes('href="https://www.oblio.eu/"'));
  assert.ok(article.includes("puteți încerca 1 an gratuit"));
  assert.ok(article.includes("3 documente/lună"));
  const trialRow = /Perioadă de probă[\s\S]*?<\/tr>/.exec(article)?.[0] ?? "";
  assert.ok(trialRow.includes('href="https://www.oblio.eu/"'));
  assert.ok(trialRow.includes('href="https://www.oblio.eu/pret-onest"'));
});

test("Tapselo e-Factura row cites comparatie vs SmartBill POS", async () => {
  const { article } = await page();
  const tbody = article.match(/<tbody>([\s\S]*?)<\/tbody>/)?.[1] ?? "";
  const efacturaRow = /<th scope="row">e-Factura<\/th>[\s\S]*?<\/tr>/.exec(tbody)?.[0] ?? "";
  assert.ok(efacturaRow.includes("Nu (încă) în Tapselo"));
  assert.ok(efacturaRow.includes("/comparatie/tapselo-vs-smartbill-pos/"));
});

test("required internal links", async () => {
  const { article } = await page();
  for (const path of [
    "/comparatie/tapselo-vs-smartbill-pos/",
    "/comparatie/cel-mai-bun-program-casa-de-marcat/",
    "/comparatie/",
    "/demo/",
  ]) {
    assert.ok(article.includes(path), `missing ${path}`);
  }
});

test("sitemap lists page", async () => {
  const sitemap = await readFile(join(process.cwd(), "dist/sitemap-0.xml"), "utf8");
  assert.match(sitemap, /<loc>https:\/\/tapselo\.com\/comparatie\/smartbill-vs-oblio-casa-de-marcat\/<\/loc>/);
});
