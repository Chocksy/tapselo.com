// Run after `npm run build`. /ghid/cum-schimbi-programul-de-gestiune/ — TAP-MIGRARE-GESTIUNE QA.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { TAPS_PRICE_CANON } from "../src/data/tapselo-product-copy.ts";

const PATH = "/ghid/cum-schimbi-programul-de-gestiune/";
const file = join(process.cwd(), `dist${PATH}index.html`);
const TITLE = "Cum schimbi programul de gestiune al magazinului | Tapselo";
const META =
  "Schimbi programul de gestiune al magazinului? Exporți produsele din programul vechi în CSV sau Excel și le imporți în Tapselo, cu previzualizare.";
const H1 = "Cum schimbi programul de gestiune al magazinului";
const LASTMOD = "2027-01-11";

const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));

const text = (html: string) =>
  decode(html.replace(/<script\b[\s\S]*?<\/script>/gi, "").replace(/<style\b[\s\S]*?<\/style>/gi, ""))
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

function page() {
  const html = readFileSync(file, "utf8");
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) =>
    JSON.parse(m[1]),
  );
  const main = /<main[\s\S]*?<\/main>/.exec(html)?.[0] ?? "";
  const content =
    /<div class="guide-page-content[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/.exec(main)?.[0] ??
    main;
  return { html, blocks, main, content };
}

/** Guide body without price section and CTA, for „gratuit” checks. */
function guideBodyWithoutPriceCanon(html: string) {
  const main = /<main[\s\S]*?<\/main>/.exec(html)?.[0] ?? "";
  const stripped = main
    .replace(/<section id="pret-tapselo"[\s\S]*?<\/section>/i, "")
    .replace(/class="[^"]*cta[^"]*"[\s\S]*?<\/div>\s*<\/div>/i, "");
  return text(stripped);
}

test("title, canonical, meta, H1, indexability", () => {
  const { html } = page();
  const title = decode(/<title>([^<]*)<\/title>/.exec(html)![1]);
  assert.equal(title, TITLE);
  assert.ok(title.length <= 60, `title length ${title.length}`);
  const desc = decode(html).match(/name="description" content="([^"]*)"/)?.[1] ?? "";
  assert.equal(desc, META);
  assert.ok(desc.length <= 155, `meta length ${desc.length}`);
  assert.match(html, new RegExp(`rel="canonical" href="https://tapselo\\.com${PATH.replace(/\/$/, "")}/"`));
  assert.doesNotMatch(html, /noindex/i);
  const h1s = html.match(/<h1\b[\s\S]*?<\/h1>/gi) ?? [];
  assert.equal(h1s.length, 1);
  assert.equal(text(h1s[0]!), H1);
});

test("Pe scurt amendment, tu-form, cedilla, banned topics", () => {
  const { content } = page();
  const t = text(content);
  assert.match(t, /Tapselo propune automat potrivirea coloanelor/);
  assert.doesNotMatch(t, /potrivește singur coloanele/i);
  assert.match(t, /\b(exporți|îți|poți|folosești|intră|apasă|verifică)\b/i);
  assert.ok(!/[şţŞŢ]/.test(t), "cedilla ş/ţ");
  for (const bad of [/Datecs/i, /\bDBF\b/i, /\bXML\b/i, /\.xls\b/i, /e-Factura/i, /Surse/]) {
    assert.doesNotMatch(t, bad, `forbidden: ${bad}`);
  }
});

test("price canon and no bare gratuit", () => {
  const { content, html } = page();
  const t = text(content);
  const canonPhrase = `Tapselo este ${TAPS_PRICE_CANON}`;
  assert.match(t, new RegExp(canonPhrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  const bodyNoPrice = guideBodyWithoutPriceCanon(html);
  assert.doesNotMatch(bodyNoPrice, /\bgratuit\b/i);
  assert.doesNotMatch(html, />\s*gratuit\s*</i);
});

test("Pagini utile: only /admin/ and export-saga; no tapselo-pe-scurt", () => {
  const { content } = page();
  assert.match(content, />Administrarea Tapselo<\/a>/);
  assert.match(content, /href="\/ghid\/articole\/export-saga\/"/);
  assert.doesNotMatch(content, /<code>\s*\/admin\//);
  assert.doesNotMatch(content, /tapselo-pe-scurt/);
  assert.doesNotMatch(content, /program-gestiune-magazin/);
  assert.doesNotMatch(content, /tapselo-vs-smartbill/);
});

test("import copy: r3 existing products, mapping, stock, errors, re-import", () => {
  const { main } = page();
  const t = text(main);
  assert.match(t, /denumirea se înlocuiește mereu cu cea din fișier/);
  assert.match(t, /Cotă TVA: se aplică doar împreună cu un preț de vânzare mai mare decât 0/);
  assert.match(t, /Cod \/ SKU față de Cod de bare și Cotă TVA față de Preț vânzare cu TVA/);
  assert.match(t, /Tapselo propune potrivirea coloanelor după nume/);
  assert.match(
    t,
    /Stoc materii prime.*coloana Stoc|coloana Stoc.*Stoc materii prime/s,
  );
  assert.match(t, /separator de mii \(scrie 1234,50, nu 1\.234,50\)/);
  assert.match(t, /fără separator de mii și fără «lei»/);
  assert.match(t, /primele 15 rânduri/);
  assert.match(t, /se ia în calcul primul rând/);
  assert.match(t, /exportate din programe precum SmartBill/);
  assert.match(t, /Dacă noul fișier are alte coloane, alege-le din nou/);
  assert.match(t, /Cota TVA se importă doar împreună cu un preț de vânzare mai mare decât 0/);
  assert.match(t, /denumirile produselor se salvează cu majuscule/i);
});

test("error table and re-import copy (amendments 3–4)", () => {
  const { main } = page();
  const rows = main.match(/<section id="erori-import"[\s\S]*?<table class="kb-table"[\s\S]*?<\/table>/)?.[0] ?? "";
  assert.equal((rows.match(/<tbody>[\s\S]*?<\/tbody>/)?.[0].match(/<tr>/g) ?? []).length, 6);
  const t = text(main);
  assert.match(
    t,
    /Produsele fără cod de bare și fără Cod\/SKU nu pot fi recunoscute și vor fi create din nou/,
  );
  assert.match(t, /stocul produselor recunoscute devine valoarea din coloana de stoc inițial/);
  assert.match(t, /ștergi din fișier rândurile deja importate/);
  assert.match(t, /Alternativa „— nu importă —” la câmpul Stoc inițial se aplică întregului fișier/);
  assert.doesNotMatch(t, /deja importate, care au cod de bare/);
});

test("FAQ visible = FAQPage JSON-LD (6 items)", () => {
  const { blocks, content } = page();
  const t = text(content);
  const faqLd = blocks.find((b) => b["@type"] === "FAQPage");
  assert.ok(faqLd);
  const entities = faqLd.mainEntity as { name: string; acceptedAnswer: { text: string } }[];
  assert.equal(entities.length, 6);
  for (const e of entities) {
    assert.ok(t.includes(e.name), `FAQ q not visible: ${e.name}`);
    assert.ok(t.includes(e.acceptedAnswer.text.replace(/\s+/g, " ").trim()), `FAQ a not visible: ${e.name}`);
  }
  const q4 = entities.find((e) => e.name.includes("de două ori"));
  assert.ok(q4?.acceptedAnswer.text.includes("fără cod de bare și fără Cod/SKU"));
  const q5 = entities.find((e) => e.name.includes("clienții"));
  assert.ok(q5?.acceptedAnswer.text.includes("documentele"));
});

test("Article dates and sitemap", () => {
  const { blocks } = page();
  const article = blocks.find((b) => b["@type"] === "Article");
  assert.equal(article?.datePublished, LASTMOD);
  assert.equal(article?.dateModified, LASTMOD);
  const sitemap = readFileSync(join(process.cwd(), "dist/sitemap-0.xml"), "utf8");
  assert.match(
    sitemap,
    new RegExp(`<loc>https://tapselo\\.com${PATH.replace(/\/$/, "")}/</loc>\\s*<lastmod>${LASTMOD}`),
  );
});

test("no Surse section and UI labels", () => {
  const { main } = page();
  assert.doesNotMatch(main, /<h2[^>]*>\s*Surse\s*<\/h2>/i);
  assert.match(main, /Importa fisier/);
  assert.match(text(main), /Adauga sau actualizeaza produse dintr-un fisier CSV sau Excel/);
  assert.match(text(main), /Setari → Import produse/);
  assert.doesNotMatch(text(main), /Setări → Import/);
});