import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { BLANK_PV_PREDARE, pvPredarePrimireDocxBlocks } from "../src/lib/generators/pv-predare-primire.ts";
import type { PvPredarePrimirePayload } from "../src/lib/generators/types.ts";
import { buildMinimalDocx } from "../src/lib/unelte/minimal-docx.ts";
import { pvPredarePrimireHtml } from "../src/lib/unelte/document-export.ts";

const SAMPLE: PvPredarePrimirePayload = {
  preset: "gestiune",
  doc_number: "3/2026",
  date: "2026-11-30",
  place: "București — Magazin centrul orașului",
  company: "Magazin Exemplu SRL",
  company_tax_id: "RO00000000",
  predator: { name: "Ana Popescu", role: "Gestionar", tax_id: undefined },
  primitor: { name: "Dan Ionescu", role: "Gestionar" },
  lines: [
    { name: "Gestiune magazin", unit: "buc", quantity: 1, condition: "preluată" },
    { name: "Casa de marcat fiscală", unit: "buc", quantity: 1, unit_value: 2500, condition: "funcțională" },
  ],
  observations: "Cheile de la magazin au fost predate.",
  show_values: true,
};

const EVIL = `"><script>window.__xss=1</script>`;
const CEDILLA = /[şţŞŢ]/;
const FORBIDDEN = /\b(certificat Datecs|avizat|omologat)\b/i;
const PAGE = "unelte/proces-verbal-predare-primire";

test("pv predare-primire: HTML cu părți, tabel, total și UTM", () => {
  const html = pvPredarePrimireHtml(SAMPLE);
  assert.match(html, /@page\{size:A4;/);
  assert.match(html, /Predător/);
  assert.match(html, /Primitor/);
  assert.match(html, /Ana Popescu/);
  assert.match(html, /funcțională/);
  assert.match(html, /2\.500,00/);
  assert.match(html, /utm_source=unelte&amp;utm_medium=document&amp;utm_campaign=g_pv_predare_primire/);
  assert.doesNotMatch(html, CEDILLA);
});

test("pv predare-primire: formular gol și escape XSS", () => {
  const blank = pvPredarePrimireHtml(BLANK_PV_PREDARE, true);
  assert.match(blank, /model necompletat/i);
  assert.doesNotMatch(blank, /Magazin Exemplu/);
  const html = pvPredarePrimireHtml({ ...SAMPLE, company: EVIL, observations: EVIL });
  assert.doesNotMatch(html, /<script>window/);
  assert.match(html, /&lt;script&gt;/);
});

test("pv predare-primire: docx minim valid (PK zip)", () => {
  const bytes = buildMinimalDocx(pvPredarePrimireDocxBlocks(SAMPLE));
  assert.equal(String.fromCharCode(...bytes.subarray(0, 2)), "PK");
  assert.ok(bytes.length > 500);
});

test("pv predare-primire: formulare statice PDF, Word, preview", () => {
  const dir = join(process.cwd(), "public/unelte/formulare");
  for (const f of ["proces-verbal-predare-primire-a4.pdf", "proces-verbal-predare-primire.docx", "proces-verbal-predare-primire-preview.png"]) {
    const path = join(dir, f);
    assert.ok(existsSync(path), path);
    assert.ok(readFileSync(path).length > 1000, f);
  }
  assert.equal(readFileSync(join(dir, "proces-verbal-predare-primire-a4.pdf")).subarray(0, 5).toString(), "%PDF-");
});

test("pagina construită: title, H1, canonical, JSON-LD, linkuri, beta pricing", () => {
  const html = readFileSync(join(process.cwd(), "dist", PAGE, "index.html"), "utf8");
  assert.match(html, /<title>Proces verbal predare-primire — PDF gratuit \| Tapselo<\/title>/);
  assert.match(html, /<h1[^>]*>Proces-verbal de predare-primire pentru magazin și gestiune<\/h1>/);
  assert.match(
    html,
    /<meta name="description" content="Generator gratuit de proces-verbal de predare-primire: completați predătorul, primitorul și bunurile \(marfă, gestiune, echipamente\) și descărcați PDF\/Word\.">/,
  );
  assert.match(
    html,
    /<link rel="canonical" href="https:\/\/tapselo\.com\/unelte\/proces-verbal-predare-primire\/">/,
  );
  const types = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => {
    const data = JSON.parse(m[1]);
    return (Array.isArray(data) ? data : data["@graph"] ?? [data]).map((d: { "@type": string }) => d["@type"]);
  });
  for (const t of ["WebApplication", "FAQPage", "BreadcrumbList"]) assert.ok(types.includes(t), t);
  assert.match(html, /href="\/unelte\/fisa-de-magazie\/"/);
  assert.match(html, /href="\/unelte\/generator-nir\/"/);
  assert.match(html, /href="\/unelte\/generator-aviz-de-insotire\/"/);
  const main = html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? "";
  assert.doesNotMatch(main, /Datecs/i);
  assert.match(html, /gratuit cât timp e în beta, apoi 79\/129 lei\/lună \+ TVA/);
  const text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, "");
  assert.doesNotMatch(text, CEDILLA);
  assert.doesNotMatch(text, FORBIDDEN);
});

test("PDF A4: Link rel=canonical în _headers (public și dist)", () => {
  const rule =
    /^\/unelte\/formulare\/proces-verbal-predare-primire-a4\.pdf\n[ \t]+Link: <https:\/\/tapselo\.com\/unelte\/proces-verbal-predare-primire\/>; rel="canonical"/m;
  assert.match(readFileSync(join(process.cwd(), "public/_headers"), "utf8"), rule);
  assert.match(readFileSync(join(process.cwd(), "dist/_headers"), "utf8"), rule);
});

test("linkuri contextuale în corpul hosturilor cleared (nu doar related)", () => {
  const mainHtml = (rel: string) =>
    readFileSync(join(process.cwd(), "dist", rel, "index.html"), "utf8").match(/<main[\s\S]*?<\/main>/)?.[0] ?? "";
  assert.match(
    mainHtml("unelte/generator-nir"),
    /<p class="text-sm text-text-secondary">[\s\S]*?predați gestiunea altui gestionar[\s\S]*?<a href="\/unelte\/proces-verbal-predare-primire\/"[^>]*>procesul-verbal de predare-primire<\/a>/,
  );
  assert.match(
    mainHtml("unelte/generator-aviz-de-insotire"),
    /schimbați gestionarul care răspunde de stoc[\s\S]*?<a href="\/unelte\/proces-verbal-predare-primire\/"[^>]*>procesul-verbal de predare-primire<\/a>/,
  );
  assert.match(
    mainHtml("unelte/fisa-de-magazie"),
    /Când predați gestiunea altui gestionar[\s\S]*?<a href="\/unelte\/proces-verbal-predare-primire\/"[^>]*>procesul-verbal de predare-primire<\/a>/,
  );
  const ghid = readFileSync(join(process.cwd(), "dist/ghid/nir-nota-receptie/index.html"), "utf8");
  const article = ghid.match(/<article class="kb-prose"[\s\S]*?<\/article>/)?.[0] ?? "";
  assert.match(
    article,
    /Predare-primire gestiune[\s\S]*?<a href="\/unelte\/proces-verbal-predare-primire\/"[^>]*>proces-verbal de predare-primire<\/a>/,
  );
});

test("index /unelte/ și sitemap listeză pagina", () => {
  const index = readFileSync(join(process.cwd(), "dist/unelte/index.html"), "utf8");
  assert.match(index, /href="\/unelte\/proces-verbal-predare-primire\/?"/);
  const sitemap = readFileSync(join(process.cwd(), "dist/sitemap-0.xml"), "utf8");
  assert.match(sitemap, /<loc>https:\/\/tapselo\.com\/unelte\/proces-verbal-predare-primire\/<\/loc>/);
  assert.match(sitemap, /<lastmod>2026-11-30/);
});