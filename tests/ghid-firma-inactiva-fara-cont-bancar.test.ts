// Run after `npm run build`. /ghid/firma-inactiva-fara-cont-bancar/: legal copy, JSON-LD, copy rules.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { join } from "node:path";

const file = join(process.cwd(), "dist/ghid/firma-inactiva-fara-cont-bancar/index.html");
const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
const text = (html: string) => {
  let h = html.replace(/<script\b[\s\S]*?<\/script>/gi, "").replace(/<style\b[\s\S]*?<\/style>/gi, "");
  h = h.replace(/<sup>2<\/sup>/gi, "²").replace(/<sup>1<\/sup>/gi, "¹");
  return decode(h)
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .replace(/ ([.,:;?!])/g, "$1")
    .trim();
};

/** Normalize legal alin. refs: HTML <sup> and JSON-LD Unicode superscripts → caret form. */
const normLegal = (s: string) =>
  s
    .replace(/<sup>2<\/sup>/gi, "²")
    .replace(/<sup>1<\/sup>/gi, "¹")
    .replace(/\(1²\)/g, "(1²)")
    .replace(/\(7¹\)/g, "(7¹)")
    .replace(/\(4¹\)/g, "(4¹)")
    .replace(/\(5¹\)/g, "(5¹)")
    .replace(/\(1\^2\)/g, "(1²)")
    .replace(/\(7\^1\)/g, "(7¹)")
    .replace(/\(4\^1\)/g, "(4¹)")
    .replace(/\(5\^1\)/g, "(5¹)")
    .replace(/\s+/g, " ")
    .trim();

function page() {
  const html = readFileSync(file, "utf8");
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) =>
    JSON.parse(m[1]),
  );
  const main = /<main[\s\S]*?<\/main>/.exec(html)?.[0] ?? "";
  return { html, blocks, main };
}

const TITLE = "Firmă inactivă fără cont bancar: ce spune legea | Tapselo";
const META =
  "Da — persoana juridică fără cont de plăți în România poate fi declarată inactivă (art. 92 CPF). Cele două situații și reactivarea, pe scurt.";

test("title, H1 and meta description match brief", () => {
  const { html } = page();
  const title = decode(/<title>([^<]*)<\/title>/.exec(html)![1]);
  assert.equal(title, TITLE);
  assert.ok(title.length <= 60, `title length ${title.length}`);
  const meta = decode(/<meta name="description" content="([^"]*)"/.exec(html)![1]);
  assert.equal(meta, META);
  assert.ok(meta.length <= 155, `meta length ${meta.length}`);
  assert.equal(text(/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)![1]), "Poate fi declarată inactivă o firmă fără cont bancar?");
});

test("copy guards: Datecs, cedilla, tu-form, banned legal refs", () => {
  const { html, main } = page();
  const article = /<div class="guide-page-content[\s\S]*?<\/div>\s*<section>/.exec(html)?.[0] ?? main;
  const t = text(article);
  assert.doesNotMatch(t, /Datecs/i);
  assert.ok(!/[şţŞŢ]/.test(t), "cedilla ş/ţ");
  assert.doesNotMatch(t, /\b(faci|fă|poți|tău|ta)\b/i);
  assert.doesNotMatch(t, /1636/);
  assert.doesNotMatch(t, /27 noiembrie/i);
  assert.doesNotMatch(t, /15 zile/i);
  assert.doesNotMatch(t, /aggregateRating|reviewCount/i);
});

test("no bare gratuit for Tapselo", () => {
  const { html, main } = page();
  const approved = "gratuit cât timp e în beta, apoi 79/129 lei/lună + TVA";
  const t = text(main);
  if (/\bgratuit\b/i.test(t)) {
    assert.ok(t.includes(approved), "gratuit must use price canon for Tapselo");
  }
  assert.match(html, new RegExp(approved.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
});

test("Article, FAQPage, BreadcrumbList JSON-LD", () => {
  const { blocks } = page();
  const types = blocks.map((b) => b["@type"]);
  assert.ok(types.includes("Article"));
  assert.ok(types.includes("FAQPage"));
  assert.ok(types.includes("BreadcrumbList"));
  assert.ok(!types.some((t) => t === "Product" || blocks.find((b) => b.aggregateRating)));
  const article = blocks.find((b) => b["@type"] === "Article");
  assert.equal(article?.datePublished, "2026-12-09");
});

test("FAQPage JSON-LD matches visible FAQ", () => {
  const { blocks, main } = page();
  const t = normLegal(text(main));
  const faq = blocks.find((b) => b["@type"] === "FAQPage")!.mainEntity as {
    name: string;
    acceptedAnswer: { text: string };
  }[];
  assert.equal(faq.length, 3);
  for (const q of faq) {
    assert.ok(t.includes(q.name), `FAQ q not visible: ${q.name}`);
    assert.ok(
      t.includes(normLegal(q.acceptedAnswer.text)),
      `FAQ a not visible: ${q.acceptedAnswer.text.slice(0, 50)}`,
    );
  }
});

test("visible legal alin. refs use superscript markup", () => {
  const { html } = page();
  assert.match(html, /alin\. \(1<sup>2<\/sup>\)/);
  assert.match(html, /alin\. \(4<sup>1<\/sup>\)/);
});

test("no mistaken consolidated alin. numbers (12), (71), (41), (51)", () => {
  const { html } = page();
  const all = text(html);
  assert.doesNotMatch(all, /alin\. \(12\)/);
  assert.doesNotMatch(all, /\(71\)/);
  assert.doesNotMatch(all, /alin\. \(41\)/);
  assert.doesNotMatch(all, /alin\. \(51\)/);
});

test("sitemap și înregistrare în hub (taxe)", () => {
  const hub = readFileSync(join(process.cwd(), "dist/ghid/index.html"), "utf8");
  assert.match(hub, /href="\/ghid\/firma-inactiva-fara-cont-bancar\/"/);
  const sitemap = readFileSync(join(process.cwd(), "dist/sitemap-0.xml"), "utf8");
  assert.match(
    sitemap,
    /<loc>https:\/\/tapselo\.com\/ghid\/firma-inactiva-fara-cont-bancar\/<\/loc>\s*<lastmod>2026-12-09/,
  );
});

test("tool pages unchanged vs origin/main", () => {
  const diff = execSync(
    "git diff origin/main -- src/pages/unelte/verificare-firma-inactiva.astro src/pages/unelte/verificare-tva-la-incasare.astro",
    { encoding: "utf8" },
  );
  assert.equal(diff.trim(), "", `tool pages must not change:\n${diff}`);
});