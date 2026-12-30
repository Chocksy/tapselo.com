// TAP-W53-M12-PDFCANON: HTTP Link rel=canonical on dispoziție, borderou, aviz blank PDFs.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const RULES = [
  {
    pdf: "/unelte/formulare/dispozitie-de-plata-incasare-14-4-4-a4.pdf",
    canonical: "https://tapselo.com/unelte/dispozitie-de-plata/",
    publicPdf: "public/unelte/formulare/dispozitie-de-plata-incasare-14-4-4-a4.pdf",
    htmlPath: "dist/unelte/dispozitie-de-plata/index.html",
    htmlCanonical:
      /<link rel="canonical" href="https:\/\/tapselo\.com\/unelte\/dispozitie-de-plata\/">/,
  },
  {
    pdf: "/unelte/formulare/dispozitie-de-plata-incasare-14-4-4-a5.pdf",
    canonical: "https://tapselo.com/unelte/dispozitie-de-plata/",
    publicPdf: "public/unelte/formulare/dispozitie-de-plata-incasare-14-4-4-a5.pdf",
    htmlPath: "dist/unelte/dispozitie-de-plata/index.html",
    htmlCanonical:
      /<link rel="canonical" href="https:\/\/tapselo\.com\/unelte\/dispozitie-de-plata\/">/,
  },
  {
    pdf: "/unelte/formulare/borderou-de-achizitie-14-4-13-a4.pdf",
    canonical: "https://tapselo.com/unelte/generator-borderou-de-achizitie/",
    publicPdf: "public/unelte/formulare/borderou-de-achizitie-14-4-13-a4.pdf",
    htmlPath: "dist/unelte/generator-borderou-de-achizitie/index.html",
    htmlCanonical:
      /<link rel="canonical" href="https:\/\/tapselo\.com\/unelte\/generator-borderou-de-achizitie\/">/,
  },
  {
    pdf: "/unelte/formulare/borderou-de-achizitie-14-4-13-a5.pdf",
    canonical: "https://tapselo.com/unelte/generator-borderou-de-achizitie/",
    publicPdf: "public/unelte/formulare/borderou-de-achizitie-14-4-13-a5.pdf",
    htmlPath: "dist/unelte/generator-borderou-de-achizitie/index.html",
    htmlCanonical:
      /<link rel="canonical" href="https:\/\/tapselo\.com\/unelte\/generator-borderou-de-achizitie\/">/,
  },
  {
    pdf: "/unelte/formulare/aviz-de-insotire-a-marfii-14-3-6a-a4.pdf",
    canonical: "https://tapselo.com/unelte/generator-aviz-de-insotire/",
    publicPdf: "public/unelte/formulare/aviz-de-insotire-a-marfii-14-3-6a-a4.pdf",
    htmlPath: "dist/unelte/generator-aviz-de-insotire/index.html",
    htmlCanonical:
      /<link rel="canonical" href="https:\/\/tapselo\.com\/unelte\/generator-aviz-de-insotire\/">/,
  },
  {
    pdf: "/unelte/formulare/aviz-de-insotire-a-marfii-14-3-6a-a5.pdf",
    canonical: "https://tapselo.com/unelte/generator-aviz-de-insotire/",
    publicPdf: "public/unelte/formulare/aviz-de-insotire-a-marfii-14-3-6a-a5.pdf",
    htmlPath: "dist/unelte/generator-aviz-de-insotire/index.html",
    htmlCanonical:
      /<link rel="canonical" href="https:\/\/tapselo\.com\/unelte\/generator-aviz-de-insotire\/">/,
  },
] as const;

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function assertPdfCanonicalHeader(headers: string, pdfPath: string, canonical: string): void {
  assert.match(
    headers,
    new RegExp(
      `${escapeRegExp(pdfPath)}\\n\\s+Link: <${escapeRegExp(canonical)}>; rel="canonical"`,
    ),
  );
}

test("blank PDF assets exist under public/unelte/formulare/", () => {
  for (const rule of RULES) {
    assert.ok(existsSync(join(process.cwd(), rule.publicPdf)), rule.publicPdf);
  }
});

for (const root of ["public", "dist"] as const) {
  test(`Link rel=canonical on six PDFs in ${root}/_headers`, () => {
    const headers = readFileSync(join(process.cwd(), root, "_headers"), "utf8");
    for (const rule of RULES) {
      assertPdfCanonicalHeader(headers, rule.pdf, rule.canonical);
    }
  });
}

test("target tool HTML pages remain self-canonical after build", () => {
  const seenHtml = new Set<string>();
  for (const rule of RULES) {
    const abs = join(process.cwd(), rule.htmlPath);
    assert.ok(existsSync(abs), rule.htmlPath);
    if (seenHtml.has(rule.htmlPath)) continue;
    seenHtml.add(rule.htmlPath);
    const html = readFileSync(abs, "utf8");
    assert.match(html, rule.htmlCanonical, rule.htmlPath);
  }
});