import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  BLANK_ORDIN_DEPLASARE,
  ordinDeDeplasareDocxBlocks,
} from "../src/lib/generators/ordin-de-deplasare.ts";
import type { OrdinDeDeplasarePayload } from "../src/lib/generators/types.ts";
import { buildMinimalDocx } from "../src/lib/unelte/minimal-docx.ts";
import { ordinDeDeplasareHtml } from "../src/lib/unelte/document-export.ts";

const SAMPLE: OrdinDeDeplasarePayload = {
  doc_number: "12/2026",
  date: "2026-12-07",
  company: "Magazin Exemplu SRL",
  company_tax_id: "RO00000000",
  employee_name: "Maria Popescu",
  employee_role: "Gestionar",
  destination_city: "Ploiești",
  destination_detail: "Depozit furnizor",
  scop_preset: "ridicare_marfa",
  scop_detail: "Comandă nr. 458",
  departure_date: "2026-12-08",
  return_date: "2026-12-08",
  transport: "Autoturism firmă",
  per_diem_note: "—",
  observations: "Contact: Ion Matei",
};

const EVIL = `"><script>window.__xss=1</script>`;
const CEDILLA = /[şţŞŢ]/;
const FORBIDDEN = /\b(certificat Datecs|avizat|omologat)\b/i;
const FORBIDDEN_LEGAL = /\b14-5-4\b|Ordin 2634|este obligatoriu\b|este necesar\b/i;
const TU_FORM = /\b(ai nevoie|completezi|descarcă|poți|verifică)\b/i;
const PAGE = "unelte/ordin-de-deplasare";

test("ordin deplasare: HTML cu salariat, scop, viza și UTM", () => {
  const html = ordinDeDeplasareHtml(SAMPLE);
  assert.match(html, /@page\{size:A4;/);
  assert.match(html, /Maria Popescu/);
  assert.match(html, /Ridicare marfă de la furnizor/);
  assert.match(html, /Viza la destinație/);
  assert.match(html, /utm_source=unelte&amp;utm_medium=document&amp;utm_campaign=g_ordin_de_deplasare/);
  assert.doesNotMatch(html, CEDILLA);
  assert.doesNotMatch(html, FORBIDDEN_LEGAL);
});

test("ordin deplasare: formular gol și escape XSS", () => {
  const blank = ordinDeDeplasareHtml(BLANK_ORDIN_DEPLASARE, true);
  assert.match(blank, /model necompletat/i);
  assert.doesNotMatch(blank, /Magazin Exemplu/);
  const html = ordinDeDeplasareHtml({ ...SAMPLE, company: EVIL, observations: EVIL });
  assert.doesNotMatch(html, /<script>window/);
  assert.match(html, /&lt;script&gt;/);
});

test("ordin deplasare: docx minim valid (PK zip)", () => {
  const bytes = buildMinimalDocx(ordinDeDeplasareDocxBlocks(SAMPLE));
  assert.equal(String.fromCharCode(...bytes.subarray(0, 2)), "PK");
  assert.ok(bytes.length > 500);
});

test("ordin deplasare: formulare statice PDF, Word, preview", () => {
  const dir = join(process.cwd(), "public/unelte/formulare");
  for (const f of ["ordin-de-deplasare-a4.pdf", "ordin-de-deplasare.docx", "ordin-de-deplasare-preview.png"]) {
    const path = join(dir, f);
    assert.ok(existsSync(path), path);
    assert.ok(readFileSync(path).length > 1000, f);
  }
  assert.equal(readFileSync(join(dir, "ordin-de-deplasare-a4.pdf")).subarray(0, 5).toString(), "%PDF-");
});

test("pagina construită: title, H1, canonical, JSON-LD, linkuri, beta pricing", () => {
  const html = readFileSync(join(process.cwd(), "dist", PAGE, "index.html"), "utf8");
  assert.match(html, /<title>Ordin de deplasare \(delegație\): model PDF și Word \| Tapselo<\/title>/);
  assert.match(
    html,
    /<h1[^>]*>Ordin de deplasare \(delegație\): model completabil, PDF și Word<\/h1>/,
  );
  assert.match(
    html,
    /<meta name="description" content="Completați online un ordin de deplasare \(delegație\): salariat, destinație, scop, date. Descărcați modelul în PDF sau Word, gratuit, fără cont.">/,
  );
  assert.match(html, /<link rel="canonical" href="https:\/\/tapselo\.com\/unelte\/ordin-de-deplasare\/">/);
  const types = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => {
    const data = JSON.parse(m[1]);
    return (Array.isArray(data) ? data : data["@graph"] ?? [data]).map((d: { "@type": string }) => d["@type"]);
  });
  for (const t of ["WebApplication", "FAQPage", "BreadcrumbList"]) assert.ok(types.includes(t), t);
  assert.match(html, /href="\/unelte\/dispozitie-de-plata\/"/);
  assert.match(html, /href="\/unelte\/generator-aviz-de-insotire\/"/);
  assert.match(html, /href="\/demo\/"/);
  const main = html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? "";
  assert.doesNotMatch(main, /Datecs/i);
  assert.match(html, /gratuit cât timp e în beta, apoi 79\/129 lei\/lună \+ TVA/);
  assert.match(html, /nu este consultanță fiscală sau juridică/i);
  const text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, "");
  assert.doesNotMatch(text, CEDILLA);
  assert.doesNotMatch(text, FORBIDDEN);
  assert.doesNotMatch(text, FORBIDDEN_LEGAL);
  assert.doesNotMatch(text, TU_FORM);
});

test("index /unelte/ și sitemap listeză pagina", () => {
  const index = readFileSync(join(process.cwd(), "dist/unelte/index.html"), "utf8");
  assert.match(index, /href="\/unelte\/ordin-de-deplasare\/?"/);
  const sitemap = readFileSync(join(process.cwd(), "dist/sitemap-0.xml"), "utf8");
  assert.match(sitemap, /<loc>https:\/\/tapselo\.com\/unelte\/ordin-de-deplasare\/<\/loc>/);
});