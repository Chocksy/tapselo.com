// Run after `npm run build`. /ghid/articole/export-saga/: copy guards, schema parity, titles.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const file = join(process.cwd(), "dist/ghid/articole/export-saga/index.html");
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
    .replace(/ ([.,:;?!])/g, "$1")
    .trim();

const FORBIDDEN_WORDS = [
  /\bDatecs\b/i,
  /\bcompatibil\b/i,
  /\bcertificat\b/i,
  /\bintegrare\b/i,
  /\bsincronizare automată\b/i,
  /\bimport automat\b/i,
  /\bSupabase\b/i,
];

const informalTu =
  /(?<![\p{L}])(apeși|apasă|scoți|schimbi|faci|continui|vinzi|poți|închizi|anulezi|anunți|vezi|reiei|exporți|descarci|mapez)(?![\p{L}])/iu;

async function page() {
  const html = await readFile(file, "utf8");
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  const main = /<main[\s\S]*?<\/main>/.exec(html)?.[0] ?? "";
  return { html, blocks, main };
}

test("title, H1 and meta description", async () => {
  const { html } = await page();
  const title = "Export pentru Saga: CSV articole și ieșiri | Tapselo";
  const h1 = "Cum exportați din Tapselo fișiere CSV pentru Saga";
  const desc =
    "Din Raport contabil descărcați CSV pentru Saga: produse „De vanzare” și ieșiri pe interval. Fișiere pentru import manual, fără legătură automată cu Saga.";
  assert.equal(decode(/<title>([^<]*)<\/title>/.exec(html)![1]), title);
  assert.ok(title.length <= 60);
  assert.equal(text(/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)![1]), h1);
  assert.match(decode(html), new RegExp(`<meta name="description" content="${desc.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`));
  assert.ok(desc.length <= 155);
});

test("FAQPage, HowTo, Article author Organization, no ratings", async () => {
  const { blocks } = await page();
  const types = blocks.map((b) => b["@type"]);
  assert.ok(types.includes("Article"));
  assert.ok(types.includes("BreadcrumbList"));
  assert.ok(types.includes("HowTo"));
  assert.ok(types.includes("FAQPage"));
  const article = blocks.find((b) => b["@type"] === "Article");
  assert.equal(article.author["@type"], "Organization");
  assert.equal(article.author.name, "Tapselo");
  assert.equal(article.dateModified, "2026-12-09");
  const html = await readFile(file, "utf8");
  assert.doesNotMatch(html, /aggregateRating|reviewCount|ratingValue/i);
});

test("FAQPage and HowTo JSON-LD match visible text", async () => {
  const { blocks, main } = await page();
  const t = text(main);
  const faq = blocks.find((b) => b["@type"] === "FAQPage").mainEntity;
  assert.equal(faq.length, 3);
  for (const q of faq) {
    assert.ok(t.includes(q.name), `FAQ q not visible: ${q.name}`);
    assert.doesNotMatch(q.acceptedAnswer.text, /\*\*/);
    assert.ok(t.includes(q.acceptedAnswer.text.replace(/\s+/g, " ").trim()), `FAQ a not visible: ${q.name}`);
  }
  const howto = blocks.find((b) => b["@type"] === "HowTo").step;
  assert.equal(howto.length, 6);
  for (const s of howto) {
    assert.doesNotMatch(s.text, /\*\*/);
    assert.ok(t.includes(s.name), `step name not visible: ${s.name}`);
    assert.ok(t.includes(s.text.slice(0, 40)), `step text not visible: ${s.name}`);
  }
});

test("no default POS CTA; related export-p7b-anaf; UI button labels", async () => {
  const { html, main } = await page();
  const owned = text(main);
  assert.doesNotMatch(owned, /Tapselo face asta automat la casa de marcat/i);
  assert.match(html, /href="[^"]*export-p7b-anaf/);
  assert.ok(owned.includes("Iesiri / linii vanzari"));
  assert.ok(owned.includes("Pret unitar cu TVA"));
  assert.ok(owned.includes("garanție SGR"));
  assert.ok(owned.includes("De vanzare"));
  assert.ok(owned.includes("Luna trecuta"));
  assert.ok(owned.includes("Cod bare"));
});

test("copy guards: no Datecs, cedilla, tu-form in owned copy, banned words", async () => {
  const { main } = await page();
  const layoutStart = main.indexOf("guide-layout__main");
  const end = main.indexOf(">Articole legate<");
  assert.ok(layoutStart >= 0 && end > layoutStart, "guide-owned markers");
  const guide = main.slice(layoutStart, end);
  assert.ok(guide.length > 200, "guide-owned markup");
  const owned = text(guide);
  assert.ok(!/[şţŞŢ]/.test(owned), "cedilla ş/ţ");
  for (const re of FORBIDDEN_WORDS) assert.doesNotMatch(owned, re, `forbidden: ${re}`);
  const bodyOnly = owned.split("Întrebări frecvente")[0] ?? owned;
  assert.doesNotMatch(bodyOnly, informalTu, "tu-form in guide body/steps");
  assert.ok(owned.includes("Nepreluat"));
  assert.ok(text(main).includes("Actualizat la 09.12.2026"));
  assert.doesNotMatch(owned, /CSV sau XLSX/i);
  assert.doesNotMatch(owned, /vând/i, "diacritic â in vandabile");
});