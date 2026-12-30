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
const normalizeCopy = (s: string) => text(s).replace(/\u00a0/g, " ");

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
    /Recipisa apare în SPV \(Mesaje\) pentru operatorii economici, alte entități și persoanele fizice din Programul Tezaur\./,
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
  assert.match(t, /Recipisă în SPV \(Mesaje\), pentru operatori economici, alte entități și persoane fizice din Programul Tezaur/);
  assert.match(
    t,
    /Recipisa de validare sau respingere apare în SPV \(Mesaje\) pentru operatorii economici, alte entități și persoanele fizice din Programul Tezaur, conform art\. 6¹ alin\. \(4¹\)/,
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
    "Operatorii economici și alte entități depun OPME prin serviciul „Depunere declarații” de pe e-guvernare.ro. Instituțiile publice folosesc Forexebug. Persoanele fizice din Programul Tezaur depun prin SPV pe anaf.ro sau prin Tezaur Online, dacă sunt înregistrate cu utilizator și parolă, ori prin e-guvernare.ro, dacă sunt înregistrate cu certificat digital calificat. Recipisa apare în SPV (Mesaje) pentru operatorii economici, alte entități și persoanele fizice din Programul Tezaur.";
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

test("copy: semnături OPME, surse legale și nomenclatură Tezaur (round 4)", async () => {
  const { main, blocks, html } = await page();
  const t = text(main);
  const decMain = decode(main);

  assert.doesNotMatch(t, /\(Tezaur\)/);
  assert.equal((t.match(/alte entități decât instituțiile publice/g) ?? []).length, 1);

  assert.match(
    t,
    /Semnați formularul la „Semnătura 1” cu certificat digital calificat \(instituțiile publice semnează și la „Semnătura 2”\)\. Persoanele fizice din Programul Tezaur înregistrate cu utilizator și parolă nu semnează\./,
  );
  assert.match(decMain, /Semnătura[\s\u00a0]1/);
  assert.match(decMain, /Semnătura[\s\u00a0]2/);
  assert.match(t, /„Semnătura 2” se aplică numai la instituțiile publice/);
  assert.match(
    t,
    /La instituțiile publice, semnatarii trebuie să fie înrolați în Forexebug și să corespundă fișei specimenelor de semnături depuse la Trezorerie/,
  );
  assert.match(
    t,
    /La operatorii economici și alte entități, semnatarii trebuie să fie înregistrați în SPV ca reprezentant legal, reprezentant desemnat sau împuternicit/,
  );
  assert.match(t, /înregistrate în SPV în nume propriu, cu certificat digital calificat/);
  assert.match(
    t,
    /Dacă nu sunt îndeplinite condițiile de la art\. 6¹ alin\. \(6\) sau art\. 6¹ alin\. \(7\), inclusiv corespondența cu fișa specimenelor de semnături, OPME este respins, iar sistemul emite o recipisă cu erorile identificate \(art\. 6¹ alin\. \(12\)\)\./,
  );
  assert.doesNotMatch(t, /pentru instituțiile publice, operatorii economici și alte entități\), OPME este respins/);
  assert.doesNotMatch(t, /Nerespectarea regulilor de semnătură duce la respingere/);
  assert.doesNotMatch(t, /autorizată în SPV/);

  const completareStart = t.indexOf("Completarea F1129");
  const depunereStart = t.indexOf("Depunere online și recipisă");
  assert.ok(completareStart >= 0 && depunereStart > completareStart);
  const completareSection = t.slice(completareStart, depunereStart);
  assert.match(completareSection, /art\. 6¹ alin\. \(5\)/);

  const optStart = t.indexOf("OPT (ordin clasic)");
  const numerarStart = t.indexOf("Numerar la Trezorerie");
  const optSection = t.slice(optStart, numerarStart);
  assert.match(optSection, /alin\. \(8\) și \(9\)/);

  const ibanHtml =
    /<h2[^>]*id="iban-uri-pentru-plati-fiscale"[\s\S]*?(?=<h2[^>]*id="plata-din-banca-fara-opme"|<section data-astro)/.exec(
      main,
    )?.[0] ?? "";
  assert.ok(ibanHtml.length > 0);
  assert.match(text(ibanHtml), /art\. 5 lit\. k\) pct\. 1/);
  assert.match(decode(ibanHtml), /art\.[\s\u00a0]5[\s\u00a0]lit\.[\s\u00a0]k\)[\s\u00a0]pct\.[\s\u00a0]1/);

  const boxOl =
    /border-ticket[\s\S]*?<ol class="mt-3 list-decimal space-y-2[^>]*>([\s\S]*?)<\/ol>/.exec(main)?.[1] ?? "";
  const boxLis = [...boxOl.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
  const visibleStep4 = normalizeCopy(boxLis[3] ?? "");
  const howTo = blocks.find((b) => b["@type"] === "HowTo");
  const step4 = howTo?.step?.find((s: { position: number }) => s.position === 4);
  assert.equal(normalizeCopy(step4?.text ?? ""), visibleStep4);

  const step5 = howTo?.step?.find((s: { position: number }) => s.position === 5);
  assert.match(
    step5?.text ?? "",
    /persoanele fizice din Programul Tezaur depun prin SPV pe anaf\.ro sau prin Tezaur Online, dacă sunt înregistrate cu utilizator și parolă, ori prin e-guvernare\.ro, dacă sunt înregistrate cu certificat digital calificat/,
  );
  assert.match(
    step5?.text ?? "",
    /Recipisa apare în SPV \(Mesaje\) pentru operatorii economici, alte entități și persoanele fizice din Programul Tezaur\./,
  );
  assert.doesNotMatch(html, /\(Tezaur\)/);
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
