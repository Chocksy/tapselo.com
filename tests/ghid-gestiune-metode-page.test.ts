// Run after `npm run build`. /ghid/gestiune-cantitativ-valorica-vs-global-valorica/ (TAP-GESTIUNE-METODE).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { GESTIUNE_METODE_GUIDE_LAUNCH_ISO } from "../src/lib/ghid/gestiune-metode-launch.ts";

const file = join(process.cwd(), "dist/ghid/gestiune-cantitativ-valorica-vs-global-valorica/index.html");
const PATH = "https://tapselo.com/ghid/gestiune-cantitativ-valorica-vs-global-valorica/";
const TITLE = "Cantitativ-valorică vs global-valorică: gestiunea | Tapselo";
const META =
  "Ce spun normele despre evidența stocurilor cantitativ și valoric sau numai valoric, metoda global-valorică, inventar permanent și intermitent.";
const H1 = "Gestiune cantitativ-valorică vs global-valorică: ce spune legislația";

const LEGAL_QUOTES = [
  "Contabilitatea stocurilor se ține cantitativ și valoric sau numai valoric, în condițiile stabilite de reglementările legale.",
  "prin folosirea inventarului permanent sau a inventarului intermitent",
  "permite stabilirea și cunoașterea în orice moment a stocurilor, atât cantitativ, cât și valoric",
  "ca diferență între valoarea stocurilor inițiale, la care se adaugă valoarea intrărilor, și valoarea stocurilor la sfârșitul perioadei stabilite pe baza inventarului",
  "Inventarul intermitent nu se utilizează în comerțul cu amănuntul în situația în care se aplică metoda global-valorică.",
  "mărfurilor intrate în gestiunile la care evidența se ține la preț de vânzare",
  "Fișa de magazie servește ca document de evidență a intrărilor, ieșirilor și stocurilor de bunuri materiale.",
];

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

function page() {
  const html = readFileSync(file, "utf8");
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  const main = /<main[\s\S]*?<\/main>/.exec(html)?.[0] ?? "";
  return { html, blocks, main };
}

test("title, meta, H1, canonical, launch dates", () => {
  const { html, blocks } = page();
  assert.equal(decode(/<title>([^<]*)<\/title>/.exec(html)![1]), TITLE);
  assert.equal(TITLE.length, 59);
  const meta = decode(/<meta name="description" content="([^"]*)"/.exec(html)![1]);
  assert.equal(meta, META);
  assert.equal(meta.length, 142);
  assert.equal(text(/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)![1]), H1);
  assert.match(html, new RegExp(`<link rel="canonical" href="${PATH.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`));
  assert.doesNotMatch(html, /name="robots" content="noindex"/);
  const article = blocks.find((b) => b["@type"] === "Article");
  assert.equal(article?.datePublished, GESTIUNE_METODE_GUIDE_LAUNCH_ISO);
  assert.equal(article?.dateModified, GESTIUNE_METODE_GUIDE_LAUNCH_ISO);
  assert.equal(article?.author?.legalName, undefined);
  assert.equal(article?.publisher?.legalName, undefined);
  const sitemap = readFileSync(join(process.cwd(), "dist/sitemap-0.xml"), "utf8");
  assert.match(
    sitemap,
    new RegExp(`<loc>${PATH}</loc>\\s*<lastmod>${GESTIUNE_METODE_GUIDE_LAUNCH_ISO}T00:00:00.000Z`),
  );
});

test("Pe scurt box and comparison table present", () => {
  const { main } = page();
  assert.match(main, /Pe scurt:/);
  assert.match(main, />Ce spun textele oficiale</);
  assert.match(main, /opme-compare-table/);
  assert.match(main, /data-label="Ce spune textul oficial"/);
  assert.match(main, /data-label="Sursa"/);
  assert.match(main, />Întrebare</);
});

test("closing CTA uses tu-form (înregistrezi, not înregistrați)", () => {
  const { main } = page();
  assert.match(
    main,
    /La Tapselo, în admin înregistrezi recepția mărfii și sesiunile de inventar, iar cu modulul de stoc pornit vezi și cantitățile produselor urmărite\./,
  );
  assert.doesNotMatch(main, /înregistrați recepția mărfii/);
});

test("no accounting software vendor names outside URLs", () => {
  const { main } = page();
  const withoutUrls = main.replace(/\shref="[^"]*"/gi, "");
  const t = text(withoutUrls);
  assert.doesNotMatch(t, /\bSAGA\b/);
  assert.doesNotMatch(t, /\bSaga\b/);
  assert.doesNotMatch(t, /\bConta\b/);
  assert.match(main, /href="[^"]*\/ghid\/articole\/export-saga\/"/);
  assert.match(withoutUrls, /export CSV pentru contabil/);
});

test("legal quotes verbatim and forbidden claims absent", () => {
  const { main } = page();
  const t = text(main);
  for (const q of LEGAL_QUOTES) assert.ok(t.includes(q), `missing quote: ${q.slice(0, 40)}…`);
  assert.doesNotMatch(t, /metoda cantitativ-valorică/i);
  assert.doesNotMatch(t, /operativ-contabilă/i);
  assert.doesNotMatch(t, /setare.*metod|metodă.*setare|aleg.*metodă.*evidență.*în.*admin/i);
  assert.doesNotMatch(t, /generează.*fișă de magazie|fișă de magazie în Tapselo|ecran.*fișă de magazie/i);
  assert.doesNotMatch(t, /stoc.*(?:la casă|bon|casă).*(?:scade|scad)|(?:vânzările|bonul).*(?:scad|reduc).*(?:stoc)/i);
  assert.doesNotMatch(t, /Datecs|e-Factura|e-factura/i);
  assert.ok(!/[şţŞŢ]/.test(t), "cedilla ş/ţ");
  assert.doesNotMatch(t, /\bgratuit\b/i);
});

test("FAQ visible matches FAQPage JSON-LD", () => {
  const { blocks, main } = page();
  const faq = blocks.find((b) => b["@type"] === "FAQPage")!.mainEntity;
  const guide = main.match(/<div class="guide-page-content[\s\S]*?<\/div>\s*<section>/)
    ? main.match(/<div class="guide-page-content[\s\S]*?<\/div>\s*<section>/)![0]
    : main;
  const visible = [...guide.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>\s*<p[^>]*>([\s\S]*?)<\/p>/g)]
    .filter((m) => faq.some((f: { name: string }) => f.name === text(m[1])))
    .map((m) => [text(m[1]), text(m[2])]);
  assert.equal(visible.length, 6);
  assert.deepEqual(
    visible,
    faq.map((q: { name: string; acceptedAnswer: { text: string } }) => [q.name, q.acceptedAnswer.text]),
  );
});

test("outbound Pagini utile links", () => {
  const { main } = page();
  for (const href of [
    "/unelte/fisa-de-magazie/",
    "/ghid/nir-nota-receptie/",
    "/unelte/generator-nir/",
    "/unelte/inventar-anual/",
    "/ghid/articole/export-saga/",
    "/program-gestiune-magazin/",
  ]) {
    assert.match(main, new RegExp(`href="${href.replace(/\//g, "\\/")}"`));
  }
});