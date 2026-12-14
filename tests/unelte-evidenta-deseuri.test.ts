import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";
import { readFileSync } from "node:fs";
const wasteList = JSON.parse(
  readFileSync(new URL("../src/data/waste-codes/eu-list-ro.json", import.meta.url), "utf8"),
) as {
  source: { verified: string };
  entries: { code: string; name: string; hazardous: boolean }[];
};
import { renderEvidentaDeseuri } from "../src/lib/generators/evidenta-deseuri.ts";
import { evidentaDeseuriHtml } from "../src/lib/unelte/document-export.ts";
import { evidentaDeseuriXlsx } from "../src/lib/unelte/evidenta-deseuri-xlsx.ts";
import { EGD_FAQ_CLAIMS, SOURCES_VERIFIED } from "../src/lib/kb/evidenta-deseuri-quotes.ts";
import type { EvidentaDeseuriPayload } from "../src/lib/unelte/evidenta-deseuri-types.ts";

const SAMPLE: EvidentaDeseuriPayload = {
  company: "Magazin Test SRL",
  company_tax_id: "RO123",
  location: "Bd. Unirii 1",
  year: 2026,
  month: 3,
  rows: [
    {
      code: "15 01 02",
      name: "ambalaje de materiale plastice",
      unit: "kg",
      qty_generated: 120,
      qty_valorificat: 120,
      valorificare_operation: "R3",
      valorificare_agent: "Reciclator SA",
      valorificare_contract: "ctr. 12/2026",
    },
    {
      code: "20 01 08",
      name: "deșeuri biodegradabile de la bucatarii și cantine",
      unit: "kg",
      qty_generated: 45,
      qty_eliminat: 45,
      eliminare_agent: "Salubrist SRL",
    },
  ],
};

const EVIL = `"><script>window.__xss=1</script>`;

test("waste list JSON: preset shop codes present, hazardous flag", () => {
  const find = (c: string) => wasteList.entries.find((e) => e.code === c);
  assert.ok(find("15 01 01"));
  assert.ok(find("15 01 02"));
  assert.ok(find("20 03 01"));
  assert.ok(find("20 01 08"));
  const haz = find("02 01 08");
  assert.ok(haz?.hazardous);
  assert.equal(wasteList.source.verified, SOURCES_VERIFIED);
  assert.ok(wasteList.entries.length >= 840);
  assert.match(wasteList.source.eur_lex ?? "", /eur-lex\.europa\.eu/);
});

test("evidență HTML: Anexa 1 capitole, lună Martie, UTM, fără XSS", () => {
  const html = evidentaDeseuriHtml(SAMPLE);
  assert.match(html, /EVIDENȚA GESTIUNII DEȘEURILOR/);
  assert.match(html, /Capitolul 1 — Generarea/);
  assert.match(html, /Capitolul 3 — Valorificarea/);
  assert.match(html, /anexa nr\. 3 OUG nr\. 92\/2021/);
  assert.match(html, /anexa nr\. 7 OUG nr\. 92\/2021/);
  assert.match(html, /15 01 02/);
  assert.match(html, />R3</);
  assert.match(html, /ctr\. 12\/2026/);
  assert.match(html, /120/);
  assert.match(html, /Martie/);
  assert.match(html, /CUI:<\/b> RO123/);
  assert.match(html, /lista deșeurilor, art\. 7 OUG nr\. 92\/2021 și Decizia 2000\/532\/CE/);
  assert.match(html, /utm_source=unelte&amp;utm_medium=document&amp;utm_campaign=g_evidenta_deseuri/);
  const evil = structuredClone(SAMPLE);
  evil.company = EVIL;
  const evilHtml = evidentaDeseuriHtml(evil);
  assert.doesNotMatch(evilHtml, /<script>window\.__xss/);
});

test("evidență xlsx: zip produs", () => {
  const buf = evidentaDeseuriXlsx(SAMPLE, true);
  assert.ok(buf.length > 2000);
  assert.equal(buf[0], 0x50);
  assert.equal(buf[1], 0x4b);
});

test("PDF HTML: atribuire print fără pagină doar cu footer", () => {
  const html = evidentaDeseuriHtml(SAMPLE);
  assert.match(html, /class="doc-print-made"/);
  assert.match(html, /main\.sheet>\.g-footer\{display:none/);
});

test("PDF HTML: one waste block per row, CUI în fiecare bloc", () => {
  const html = renderEvidentaDeseuri(
    SAMPLE,
    { kind: "evidenta_deseuri", payload: SAMPLE, expires_at: null },
    { local: true },
  );
  const blocks = html.match(/class="waste-block"/g) ?? [];
  assert.equal(blocks.length, SAMPLE.rows.length);
  assert.doesNotMatch(html, /426\/2001/);
});

test("PDF HTML: made-with link respects local", () => {
  const draft = { kind: "evidenta_deseuri" as const, payload: SAMPLE, expires_at: null };
  const localHtml = renderEvidentaDeseuri(SAMPLE, draft, { local: true });
  const remoteHtml = renderEvidentaDeseuri(SAMPLE, draft, { local: false });
  assert.match(localHtml, /utm_source=unelte&amp;utm_medium=document&amp;utm_campaign=g_evidenta_deseuri/);
  assert.match(remoteHtml, /utm_source=ai-plugin&amp;utm_medium=mcp&amp;utm_campaign=g_evidenta_deseuri/);
  assert.doesNotMatch(remoteHtml, /utm_source=unelte&amp;utm_medium=document/);
});

test("pagina dist: title, FAQ claims, fără cedilla", () => {
  const html = readFileSync(join(process.cwd(), "dist/unelte/evidenta-gestiunii-deseurilor/index.html"), "utf8");
  assert.match(html, /<title>Evidența gestiunii deșeurilor — PDF Anexa 1 \| Tapselo<\/title>/);
  assert.match(
    html,
    /name="description" content="Evidența gestiunii deșeurilor pentru magazin: coduri oficiale, registru lunar model Anexa 1 HG 856\/2002, export PDF și Excel, fără cont\."/,
  );
  assert.ok(html.includes("Verificat la 14.12.2026"));
  assert.ok(html.includes(EGD_FAQ_CLAIMS.hg856Obligatie.slice(0, 40)));
  assert.doesNotMatch(html, /[şţŞŢ]/);
  assert.doesNotMatch(html, /magazinele mici/);
  assert.ok(html.includes("egd-pdf"));
  assert.match(html, /HG nr\. 856\/2002, anexa nr\. 1/);
  assert.match(html, /art\. 7 alin\. \(1\): clasificarea și codificarea deșeurilor se realizează potrivit Deciziei Comisiei 2000\/532\/CE și anexei nr\. 4 la ordonanță/);
  assert.doesNotMatch(html, /anexa nr\. 2/);
  assert.doesNotMatch(html, /\bun nou fi[sș]ier\b/i);
  assert.doesNotMatch(html, /\bun fi[sș]ier nou\b/i);
});
