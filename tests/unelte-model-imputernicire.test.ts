import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  BLANK_MODEL_IMPUTERNICIRE,
  modelImputernicireDocxBlocks,
} from "../src/lib/generators/model-imputernicire.ts";
import type { ModelImputernicirePayload } from "../src/lib/generators/types.ts";
import { buildMinimalDocx } from "../src/lib/unelte/minimal-docx.ts";
import { modelImputernicireHtml } from "../src/lib/unelte/document-export.ts";

const SAMPLE: ModelImputernicirePayload = {
  grantor_kind: "pj",
  grantor_name: "",
  grantor_company: "Magazin Exemplu SRL",
  grantor_cui: "RO00000000",
  grantor_rep_name: "Ana Popescu",
  grantor_rep_role: "Administrator",
  agent_name: "Ion Courier",
  agent_id_series: "RX",
  agent_id_number: "123456",
  purpose: "ridicare_marfa",
  purpose_detail: "Ridicare colet de la curier — awb TEST",
  validity: "30 zile",
  place: "București",
  date: "2026-12-07",
};

const EVIL = `"><script>window.__xss=1</script>`;
const CEDILLA = /[şţŞŢ]/;
const FORBIDDEN = /\b(certificat Datecs|avizat|omologat|garantat|ANAF recomandă)\b/i;
const FORBIDDEN_COPY = /\bobligatoriu\b|\beste necesar\b|\b14-5-4\b/i;
const PAGE = "unelte/model-imputernicire";

test("model împuternicire: HTML PJ, obiect preset, UTM", () => {
  const html = modelImputernicireHtml(SAMPLE);
  assert.match(html, /@page\{size:A4;/);
  assert.match(html, /Magazin Exemplu SRL/);
  assert.match(html, /Ion Courier/);
  assert.match(html, /ridice marfa/i);
  assert.match(html, /utm_source=unelte&amp;utm_medium=document&amp;utm_campaign=g_model_imputernicire/);
  assert.doesNotMatch(html, CEDILLA);
});

test("model împuternicire: formular gol și escape XSS", () => {
  const blank = modelImputernicireHtml(BLANK_MODEL_IMPUTERNICIRE, true);
  assert.match(blank, /model necompletat/i);
  const html = modelImputernicireHtml({
    ...SAMPLE,
    grantor_company: EVIL,
    purpose_detail: EVIL,
  });
  assert.doesNotMatch(html, /<script>window/);
  assert.match(html, /&lt;script&gt;/);
});

test("model împuternicire: docx minim valid (PK zip)", () => {
  const bytes = buildMinimalDocx(modelImputernicireDocxBlocks(SAMPLE));
  assert.equal(String.fromCharCode(...bytes.subarray(0, 2)), "PK");
  assert.ok(bytes.length > 500);
});

test("model împuternicire: formulare statice PDF, Word, preview", () => {
  const dir = join(process.cwd(), "public/unelte/formulare");
  for (const f of ["model-imputernicire-a4.pdf", "model-imputernicire.docx", "model-imputernicire-preview.png"]) {
    const path = join(dir, f);
    assert.ok(existsSync(path), path);
    assert.ok(readFileSync(path).length > 1000, f);
  }
  assert.equal(readFileSync(join(dir, "model-imputernicire-a4.pdf")).subarray(0, 5).toString(), "%PDF-");
});

test("pagina construită: title, H1, canonical, JSON-LD, linkuri, beta pricing", () => {
  const html = readFileSync(join(process.cwd(), "dist", PAGE, "index.html"), "utf8");
  assert.match(html, /<title>Model împuternicire PF și PJ: PDF și Word \| Tapselo<\/title>/);
  assert.match(html, /<h1[^>]*>Model împuternicire pentru persoane fizice și firme<\/h1>/);
  assert.match(
    html,
    /<meta name="description" content="Model de împuternicire pentru persoane fizice și firme: completați online \(ridicare marfă, documente, reprezentare\) și descărcați PDF sau Word, gratuit\.">/,
  );
  assert.match(html, /<link rel="canonical" href="https:\/\/tapselo\.com\/unelte\/model-imputernicire\/">/);
  const types = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => {
    const data = JSON.parse(m[1]);
    return (Array.isArray(data) ? data : data["@graph"] ?? [data]).map((d: { "@type": string }) => d["@type"]);
  });
  for (const t of ["WebApplication", "FAQPage", "BreadcrumbList"]) assert.ok(types.includes(t), t);
  assert.match(html, /href="\/unelte\/generator-aviz-de-insotire\/"/);
  assert.match(html, /href="\/unelte\/generator-nir\/"/);
  assert.match(html, /href="\/demo\/"/);
  const main = html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? "";
  assert.doesNotMatch(main, /Datecs/i);
  assert.match(html, /gratuit cât timp e în beta, apoi 79\/129 lei\/lună \+ TVA/);
  assert.match(html, /Nu este consultanță fiscală sau juridică/);
  const text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, "");
  assert.doesNotMatch(text, CEDILLA);
  assert.doesNotMatch(text, FORBIDDEN);
  assert.doesNotMatch(text, FORBIDDEN_COPY);
});

test("index /unelte/ și sitemap listeză pagina", () => {
  const index = readFileSync(join(process.cwd(), "dist/unelte/index.html"), "utf8");
  assert.match(index, /href="\/unelte\/model-imputernicire\/?"/);
  const sitemap = readFileSync(join(process.cwd(), "dist/sitemap-0.xml"), "utf8");
  assert.match(sitemap, /<loc>https:\/\/tapselo\.com\/unelte\/model-imputernicire\/<\/loc>/);
  assert.match(sitemap, /<lastmod>2026-12-07/);
});