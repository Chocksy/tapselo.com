// Run after `npm run build`. /ghid/opme-ordin-de-plata-multiplu-electronic/
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { guides } from "../src/data/resources.ts";

const file = join(process.cwd(), "dist/ghid/opme-ordin-de-plata-multiplu-electronic/index.html");
const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
const text = (html: string) =>
  decode(html.replace(/<script\b[\s\S]*?<\/script>/gi, "").replace(/<style\b[\s\S]*?<\/style>/gi, "").replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .replace(/ ([.,:;?!])/g, "$1")
    .trim();

async function page() {
  const html = await readFile(file, "utf8");
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  const main = /<main[\s\S]*?<\/main>/.exec(html)?.[0] ?? "";
  return { html, blocks, main };
}

test("title, H1 and meta description", async () => {
  const { html } = await page();
  assert.equal(decode(/<title>([^<]*)<\/title>/.exec(html)![1]), "OPME (F1129): ordin de plată multiplu electronic | Tapselo");
  assert.match(text(html), /OPME \(F1129\): ordin de plată multiplu electronic, pas cu pas/);
  assert.match(decode(html), /name="description" content="[^"]*F1129[^"]*e-guvernare/);
  assert.ok((/<meta name="description" content="([^"]*)"/.exec(decode(html))?.[1]?.length ?? 999) <= 155);
});

test("hero lead: recipisă SPV fără citare în antet", async () => {
  const { html } = await page();
  const leadHtml = /<p class="pg-lead">([\s\S]*?)<\/p>/.exec(html)?.[1] ?? "";
  const lead = text(leadHtml);
  assert.match(
    lead,
    /Recipisa apare în SPV \(Mesaje\) pentru operatorii economici, alte entități și persoanele fizice \(Tezaur\)\./,
  );
  assert.doesNotMatch(lead, /art\. 6/);
});

test("verified date and legal anchors", async () => {
  const { main } = await page();
  const t = text(main);
  assert.match(t, /Verificat la 14\.12\.2026/i);
  assert.match(t, /art\. 6¹/i);
  assert.match(t, /OMFP nr\. 246\/2005/i);
  assert.match(t, /V\.2\.0\.49/i);
  assert.match(t, /e-guvernare/i);
  assert.match(t, /Iban2014\.htm/i);
  assert.doesNotMatch(t, /RO\d{2}TREZ\d{10,}/);
});

test("Article, FAQPage, HowTo JSON-LD", async () => {
  const { blocks } = await page();
  const types = blocks.map((b) => b["@type"]);
  assert.ok(types.includes("Article"));
  assert.ok(types.includes("FAQPage"));
  assert.ok(types.includes("HowTo"));
});

test("tabel comparativ: canale și recipisă corect scoase", async () => {
  const { main } = await page();
  const t = text(main);
  assert.match(t, /Operatori economici și alte entități: e-guvernare/);
  assert.match(t, /Recipisă în SPV \(Mesaje\), pentru operatori economici, alte entități și persoane fizice \(Tezaur\)/);
  assert.match(
    t,
    /Recipisa de validare sau respingere apare în SPV \(Mesaje\) pentru operatorii economici, alte entități și persoanele fizice \(Tezaur\), conform art\. 6¹ alin\. \(4¹\)/,
  );
  assert.doesNotMatch(t, /Forexebug, SPV Tezaur/);
  assert.doesNotMatch(t, /6\^1/);
  assert.match(main, /class="mt-6 table-scroll"/);
  assert.match(main, /opme-compare-table/);
});

test("FAQ depunere societate: recipisă și JSON-LD aliniat", async () => {
  const { blocks, main } = await page();
  const t = text(main);
  const faqBlock = blocks.find((b) => b["@type"] === "FAQPage");
  const faqAnswer =
    faqBlock?.mainEntity?.find((e: { name: string }) => e.name === "Cum depun OPME ca societate?")?.acceptedAnswer
      ?.text ?? "";
  const expected =
    "Operatorii economici și alte entități depun OPME prin serviciul „Depunere declarații” de pe e-guvernare.ro. Instituțiile publice folosesc Forexebug. Persoanele fizice din Programul Tezaur depun prin SPV / Tezaur Online sau prin e-guvernare, cu certificat digital calificat. Recipisa apare în SPV (Mesaje) pentru operatorii economici, alte entități și persoanele fizice (Tezaur).";
  assert.equal(faqAnswer, expected);
  assert.ok(t.includes(expected));
});

test("PF Tezaur: SPV pe anaf.ro, Tezaur Online separat", async () => {
  const { main } = await page();
  const t = text(main);
  assert.match(t, /Persoanele fizice din Programul Tezaur.*depun formularul/);
  assert.match(
    t,
    /prin SPV pe anaf\.ro.*sau prin Tezaur Online.*cu utilizator și parolă/s,
  );
  assert.match(main, /href="https:\/\/mfinante\.gov\.ro\/web\/trezor\/tezaur-online"/);
  assert.doesNotMatch(t, /Tezaur Online \(anaf\.ro/);
});

test("copy: nouă fișă a specimenelor (art. 6¹ alin. (8))", async () => {
  const { main } = await page();
  const t = text(main);
  assert.match(t, /o nouă fișă a specimenelor de semnături/);
  assert.doesNotMatch(t, /un fișier nou cu specimenele/);
});

test("copy: semnături OPME — certificat vs. user/parolă și înrolare (art. 6¹ alin. (5) r/s/t)", async () => {
  const { main, blocks } = await page();
  const t = text(main);
  assert.match(
    t,
    /Semnați formularul cu certificatul digital calificat: operatorii economici, alte entități și instituțiile publice semnează la „Semnătura 1”/,
  );
  assert.match(t, /Persoanele fizice din Programul Tezaur care depun cu utilizator și parolă nu semnează/);
  assert.match(t, /sistemul completează rubrica „Semnătura 1” cu datele lor din SPV/);
  assert.match(t, /persoanele fizice din Programul Tezaur care depun cu certificat digital calificat/);
  assert.match(t, /„Semnătura 2” se aplică numai la instituțiile publice/);
  assert.match(t, /înrolate în Forexebug/);
  assert.match(t, /reprezentant legal, reprezentant desemnat sau împuternicit/);
  assert.match(t, /înregistrate în SPV în nume propriu cu certificat digital calificat/);
  assert.doesNotMatch(t, /autorizată în SPV/);
  const howTo = blocks.find((b) => b["@type"] === "HowTo");
  const step5 = howTo?.step?.find((s: { position: number }) => s.position === 5);
  assert.match(
    step5?.text ?? "",
    /Recipisa apare în SPV \(Mesaje\) pentru operatorii economici, alte entități și persoanele fizice \(Tezaur\)\./,
  );
});

test("plată din bancă fără numerar la ghișeu", async () => {
  const { main } = await page();
  const t = text(main);
  const bankStart = t.indexOf("Plată din bancă (fără OPME)");
  const numerarStart = t.indexOf("Numerar la Trezorerie");
  assert.ok(bankStart >= 0 && numerarStart > bankStart);
  const bankSection = t.slice(bankStart, numerarStart);
  assert.doesNotMatch(bankSection, /Numerar la Trezorerie cu chitanța/);
  assert.match(t, /Pentru numerar la ghișeul Trezoreriei/);
});

test("sitemap și resources hub", async () => {
  const sitemap = await readFile(join(process.cwd(), "dist/sitemap-0.xml"), "utf8");
  assert.match(
    sitemap,
    /<loc>https:\/\/tapselo\.com\/ghid\/opme-ordin-de-plata-multiplu-electronic\/<\/loc>\s*<lastmod>2026-12-14/,
  );
  const hub = await readFile(join(process.cwd(), "dist/ghid/index.html"), "utf8");
  assert.match(hub, /href="\/ghid\/opme-ordin-de-plata-multiplu-electronic\/"/);
});

test("resources hub: ordin de plată în titlu", () => {
  const row = guides.find((g) => g.href === "/ghid/opme-ordin-de-plata-multiplu-electronic/");
  assert.ok(row);
  assert.match(row!.title, /ordin de plată multiplu electronic/);
  assert.doesNotMatch(row!.title, /ordin plată multiplu/);
});
