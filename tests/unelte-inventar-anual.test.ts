import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  BLANK_INVENTAR_LISTA,
  BLANK_INVENTAR_PV,
  inventarListaDocxBlocks,
  inventarPvDocxBlocks,
} from "../src/lib/generators/inventar-anual.ts";
import type { InventarAnualListaPayload, InventarAnualPvPayload } from "../src/lib/generators/types.ts";
import { LEGAL_SOURCES } from "../src/lib/kb/inventar-anual-quotes.ts";
import { buildMinimalDocx } from "../src/lib/unelte/minimal-docx.ts";
import { inventarAnualListaHtml, inventarAnualPvHtml } from "../src/lib/unelte/document-export.ts";

const LISTA_SAMPLE: InventarAnualListaPayload = {
  company: "Magazin Exemplu SRL",
  gestiune: "Magazin centru",
  date: "2026-12-30",
  lines: [{ name: "Apă minerală 0,5L", unit: "buc", quantity: 48, unit_price: 2.5, observations: "raft rece" }],
  commission: [{ name: "Ion Dumitrescu", role: "Președinte" }],
  manager_name: "Maria Popescu",
  manager_role: "Gestionar",
};

const PV_SAMPLE: InventarAnualPvPayload = {
  doc_date: "2026-12-31",
  commission_members: [{ name: "Ion Dumitrescu", role: "Președinte" }],
  decision_number: "12/2026",
  decision_date: "2026-12-28",
  gestiune: "Magazin centru",
  start_date: "2026-12-30",
  end_date: "2026-12-31",
  plus_results: "niciun plus",
  minus_results: "1 sticlă spartă — 2,50 lei",
  conclusions: "diferență nesemnificativă",
  causes_and_measures: "—",
  depreciated_stock: "—",
  decommission_proposals: "—",
  storage_findings: "depozitare conformă",
};

const EVIL = `"><script>window.__xss=1</script>`;
const CEDILLA = /[şţŞŢ]/;
const FORBIDDEN = /\b(certificat Datecs|avizat|omologat)\b/i;
const FORBIDDEN_COPY = /\bobligatoriu pe 31 decembrie\b|\bfără Z\b|\bîn 24 de ore\b/i;
const PAGE = "unelte/inventar-anual";

test("inventar lista: HTML tabel, declarație gestionar, UTM", () => {
  const html = inventarAnualListaHtml(LISTA_SAMPLE);
  assert.match(html, /Cantitate faptică/);
  assert.match(html, /Maria Popescu/);
  assert.match(html, /Declarația gestionarului/);
  assert.match(html, /utm_source=unelte&amp;utm_medium=document&amp;utm_campaign=g_inventar_anual_lista/);
  assert.doesNotMatch(html, CEDILLA);
});

test("inventar pv: câmpuri Norme, escape XSS", () => {
  const blank = inventarAnualPvHtml(BLANK_INVENTAR_PV, true);
  assert.match(blank, /model necompletat/i);
  const html = inventarAnualPvHtml({ ...PV_SAMPLE, conclusions: EVIL });
  assert.doesNotMatch(html, /<script>window/);
  assert.match(html, /utm_source=unelte&amp;utm_medium=document&amp;utm_campaign=g_inventar_anual_pv/);
});

test("inventar: docx minim valid", () => {
  assert.equal(String.fromCharCode(...buildMinimalDocx(inventarListaDocxBlocks(LISTA_SAMPLE)).subarray(0, 2)), "PK");
  assert.ok(buildMinimalDocx(inventarPvDocxBlocks(PV_SAMPLE)).length > 500);
});

test("inventar: formulare statice PDF, Word, preview", () => {
  const dir = join(process.cwd(), "public/unelte/formulare");
  for (const base of ["inventar-anual-lista", "inventar-anual-pv-rezultate"]) {
    for (const f of [`${base}-a4.pdf`, `${base}-preview.png`]) {
      const path = join(dir, f);
      assert.ok(existsSync(path), path);
      assert.ok(readFileSync(path).length > 1000, f);
    }
    const docx = join(dir, `${base}.docx`);
    assert.ok(existsSync(docx), docx);
  }
  assert.equal(readFileSync(join(dir, "inventar-anual-lista-a4.pdf")).subarray(0, 5).toString(), "%PDF-");
});

test("pagina construită: title, H1, meta, canonical, legal, fără fraze interzise", () => {
  const html = readFileSync(join(process.cwd(), "dist", PAGE, "index.html"), "utf8");
  assert.match(html, /<title>Inventar anual magazin: checklist și proces-verbal \| Tapselo<\/title>/);
  assert.match(html, /<h1[^>]*>Cum faceți inventarul anual în magazin<\/h1>/);
  assert.match(
    html,
    /<meta name="description" content="Cum faceți inventarul în magazin: checklist înainte de numărare, listă de inventariere și proces-verbal al rezultatelor — modele PDF și Word gratuite în browser\.">/,
  );
  assert.match(html, /<link rel="canonical" href="https:\/\/tapselo\.com\/unelte\/inventar-anual\/">/);
  for (const id of [LEGAL_SOURCES.legea82.href, LEGAL_SOURCES.omfpNorme.href, LEGAL_SOURCES.oug28.href]) {
    assert.ok(html.includes(id), id);
  }
  assert.match(html, /verificat la 2 decembrie 2026/i);
  assert.match(html, /Nu este consultanță contabilă sau juridică/);
  assert.match(html, /Instrumentul este gratuit/);
  assert.match(html, /gratuit cât timp e în beta, apoi 79\/129 lei\/lună \+ TVA/);
  assert.doesNotMatch(html, /Tapselo e gratuit/i);

  const types = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => {
    const data = JSON.parse(m[1]);
    return (Array.isArray(data) ? data : data["@graph"] ?? [data]).map((d: { "@type": string }) => d["@type"]);
  });
  for (const t of ["WebApplication", "FAQPage", "BreadcrumbList"]) assert.ok(types.includes(t), t);

  const main = html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? "";
  assert.doesNotMatch(main, FORBIDDEN_COPY);
  assert.doesNotMatch(main, FORBIDDEN);
  assert.doesNotMatch(main, /Datecs/i);
  const content = main
    .replace(/Pagina are scop informativ[\s\S]*?<\/p>/, "")
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, "");
  assert.doesNotMatch(content.replace(/legislatie\.just\.ro/gi, ""), /\b(poți|ai|tău|ta|tale|vrei)\b/i);
  assert.doesNotMatch(content, CEDILLA);
  assert.match(main, /href="\/unelte\/fisa-de-magazie\/"/);
  assert.match(main, /href="\/program-gestiune-magazin\/"/);
});

test("index /unelte/ și sitemap listeză inventar anual", () => {
  const index = readFileSync(join(process.cwd(), "dist/unelte/index.html"), "utf8");
  assert.match(index, /href="\/unelte\/inventar-anual\/?"/);
  const sitemap = readFileSync(join(process.cwd(), "dist/sitemap-0.xml"), "utf8");
  assert.match(sitemap, /<loc>https:\/\/tapselo\.com\/unelte\/inventar-anual\/<\/loc>/);
  assert.match(sitemap, /<lastmod>2026-12-02/);
});