// Run after `npm run build`. /ghid/stare-declaratii-anaf-recipisa/
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { TAPS_PRICE_CANON } from "../src/data/tapselo-product-copy.ts";

const PATH = "/ghid/stare-declaratii-anaf-recipisa/";
const file = join(process.cwd(), "dist/ghid/stare-declaratii-anaf-recipisa/index.html");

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
  return { html, blocks, main };
}

test("title, canonical, meta description și H1", () => {
  const { html } = page();
  const title = decode(/<title>([^<]*)<\/title>/.exec(html)![1]);
  assert.ok(title.length <= 60, `title length ${title.length}`);
  assert.match(title, /cum verificați/);
  assert.match(html, /rel="canonical" href="https:\/\/tapselo\.com\/ghid\/stare-declaratii-anaf-recipisa\/"/);
  const desc = decode(html).match(/name="description" content="([^"]*)"/)?.[1] ?? "";
  assert.ok(desc.length <= 155, `meta length ${desc.length}`);
  assert.match(text(html), /Stare declarații ANAF și verificare recipisă/);
});

test("FAQ vizibil = FAQPage JSON-LD", () => {
  const { html, blocks, main } = page();
  const faqLd = blocks.find((b) => b["@type"] === "FAQPage");
  assert.ok(faqLd);
  const entities = faqLd.mainEntity as { name: string; acceptedAnswer: { text: string } }[];
  assert.equal(entities.length, 4);
  for (const e of entities) {
    assert.match(main, new RegExp(e.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    const plain = text(e.acceptedAnswer.text);
    assert.ok(text(main).includes(plain.slice(0, 40)), `FAQ answer missing: ${e.name}`);
  }
  assert.match(main, /De ce date am nevoie pentru verificarea recipisei ANAF/);
});

test("preț canon beta, cedile și sfat DUKIntegrator corect", () => {
  const { html } = page();
  const t = text(html);
  assert.match(t, new RegExp(TAPS_PRICE_CANON.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.ok(!/[şţŞŢ]/.test(t), "cedilla ş/ţ");
  assert.match(t, /reexportați fișierele din casa de marcat/);
  assert.match(t, /nu modificați manual fișierele semnate/);
  assert.doesNotMatch(t, /corectați fișierul în DUKIntegrator/i);
});

test("sitemap și hub", () => {
  const hub = readFileSync(join(process.cwd(), "dist/ghid/index.html"), "utf8");
  assert.match(hub, /href="\/ghid\/stare-declaratii-anaf-recipisa\/"/);
  const sitemap = readFileSync(join(process.cwd(), "dist/sitemap-0.xml"), "utf8");
  assert.match(
    sitemap,
    /<loc>https:\/\/tapselo\.com\/ghid\/stare-declaratii-anaf-recipisa\/<\/loc>\s*<lastmod>2026-12-24/,
  );
});