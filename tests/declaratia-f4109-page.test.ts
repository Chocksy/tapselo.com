// Run after `npm run build`. /ghid/declaratia-f4109/: legal copy, helper, JSON-LD.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const file = join(process.cwd(), "dist/ghid/declaratia-f4109/index.html");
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

test("title, meta description și H1", () => {
  const html = readFileSync(file, "utf8");
  const title = decode(/<title>([^<]*)<\/title>/.exec(html)![1]);
  assert.ok(title.length <= 60, `title length ${title.length}`);
  assert.match(title, /F4109/);
  const desc = decode(html).match(/name="description" content="([^"]*)"/)?.[1] ?? "";
  assert.ok(desc.length <= 155, `meta length ${desc.length}`);
  assert.match(desc, /20/);
  assert.match(text(html), /Declarația F4109: casă de marcat nefolosită toată luna/);
  assert.match(text(html), /Verificat la 14\.12\.2026/);
});

test("termen legal și asistent formulare", () => {
  const html = readFileSync(file, "utf8");
  const t = text(html);
  assert.match(t, /OPANAF nr\. 627\/2018/);
  assert.match(t, /20 a lunii următoare/);
  assert.match(t, /Ce formular depuneți/);
  assert.match(html, /amef-picker-form/);
  assert.match(html, /aria-live="polite"/);
  assert.match(t, /F4105/);
  assert.match(t, /5 zile lucrătoare/);
});

test("asistentul apare înainte de secțiunea Când depuneți F4109", () => {
  const html = readFileSync(file, "utf8");
  const main = html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? "";
  const picker = main.indexOf("amef-picker-title");
  const cand = main.indexOf("Când depuneți F4109");
  assert.ok(picker >= 0 && cand > picker, `picker@${picker} cand@${cand}`);
});

test("asistent: fără radio bifate implicit, aria-live cu placeholder", () => {
  const html = readFileSync(file, "utf8");
  assert.doesNotMatch(html, /name="amef-q[123]"[^>]*\schecked/);
  assert.match(html, /id="amef-picker-result"[^>]*aria-live="polite"/);
  assert.match(text(html), /Răspundeți la cele trei întrebări/);
  assert.match(text(html), /pentru acest AMEF/);
  assert.doesNotMatch(text(html), /memorie fiscal/i);
});

test("pașii principali F4109 folosesc Soft A, nu DUKIntegrator ca rută obișnuită", () => {
  const t = text(readFileSync(file, "utf8"));
  assert.match(t, /Soft A/);
  assert.match(t, /Soft J/);
});

test("un singur bloc CTA A4200 la final (fără articleCta duplicat)", () => {
  const html = readFileSync(file, "utf8");
  assert.doesNotMatch(html, /Verifică A4200 gratuit, în browser/);
  assert.equal((html.match(/data-tapselo-cta="ghid-declaratia-f4109"/g) ?? []).length, 1);
});

test("legături interne A4200", () => {
  const html = readFileSync(file, "utf8");
  assert.match(html, /href="\/ghid\/verificare-a4200\/"/);
  assert.match(html, /href="\/ghid\/articole\/depunere-a4200\/"/);
  assert.match(html, /href="\/ghid\/articole\/dukintegrator-descarcare-instalare\/"/);
  assert.match(html, /href="\/ghid\/articole\/erori-dukintegrator\/"/);
});

test("JSON-LD Article, FAQPage, HowTo, BreadcrumbList", () => {
  const html = readFileSync(file, "utf8");
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) =>
    JSON.parse(m[1]),
  );
  const types = blocks.map((b) => b["@type"]);
  assert.ok(types.includes("Article"));
  assert.ok(types.includes("FAQPage"));
  assert.ok(types.includes("HowTo"));
  assert.ok(types.includes("BreadcrumbList"));
});

test("sitemap și llms", () => {
  const sitemap = readFileSync(join(process.cwd(), "dist/sitemap-0.xml"), "utf8");
  assert.match(sitemap, /<loc>https:\/\/tapselo\.com\/ghid\/declaratia-f4109\/<\/loc>\s*<lastmod>2026-12-14/);
  const llms = readFileSync(join(process.cwd(), "dist/llms.txt"), "utf8");
  assert.match(llms, /declaratia-f4109/);
});

test("fără branduri interzise", () => {
  const t = text(readFileSync(file, "utf8"));
  for (const w of ["certificat Datecs", "avizat", "omologat", "fără driver", "fără tehnician"]) {
    assert.ok(!t.toLowerCase().includes(w.toLowerCase()), w);
  }
});