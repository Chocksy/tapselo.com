import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const CEDILLA = /[şţŞŢ]/;
const FORBIDDEN_MAIN = /\b(proxy|cache tehnic|REST API|Cloudflare)\b/i;

test("pagina verificare VIES: title, H1, meta, schema, fără formulări interzise", () => {
  const html = readFileSync(join(process.cwd(), "dist/unelte/verificare-vies/index.html"), "utf8");
  assert.match(html, /<title>Verificare VIES: cod TVA intracomunitar gratuit \| Tapselo<\/title>/);
  assert.match(html, /<h1[^>]*>Verificare VIES: cod TVA intracomunitar<\/h1>/);
  assert.match(
    html,
    /<meta name="description" content="Verificați gratuit un cod TVA intracomunitar în VIES, serviciul oficial al Comisiei Europene/,
  );
  assert.match(html, /<link rel="canonical" href="https:\/\/tapselo\.com\/unelte\/verificare-vies\/">/);
  assert.ok(html.includes("vies-form"));
  assert.ok(html.includes("vies-country"));

  const blocks = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap((m) => {
    const j = JSON.parse(m[1]);
    return Array.isArray(j) ? j : [j];
  });
  assert.ok(blocks.some((b) => b["@type"] === "FAQPage"));
  assert.ok(blocks.some((b) => b["@type"] === "WebApplication"));
  assert.ok(blocks.some((b) => b["@type"] === "BreadcrumbList"));

  const main = html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? "";
  assert.doesNotMatch(main, FORBIDDEN_MAIN);
  assert.doesNotMatch(main, /Datecs/i);
  const content = main
    .replace(/Pagina are scop informativ și nu este consultanță[\s\S]*?<\/p>/, "")
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, "");
  assert.doesNotMatch(content, CEDILLA);
  assert.doesNotMatch(content.replace(/legislatie\.just\.ro/gi, ""), /\b(introdu|descarcă|apasă)\b/i);
  assert.match(content, /serviciul oficial VIES/i);
  assert.match(content, /nu este consultanță fiscală sau juridică/i);
});

test("hub, sitemap, llms și legături din verificare-cui", () => {
  const hub = readFileSync(join(process.cwd(), "dist/unelte/index.html"), "utf8");
  assert.match(hub, /href="\/unelte\/verificare-vies\/"/);
  const sitemap = readFileSync(join(process.cwd(), "dist/sitemap-0.xml"), "utf8");
  assert.match(
    sitemap,
    /<loc>https:\/\/tapselo\.com\/unelte\/verificare-vies\/<\/loc>\s*<lastmod>2026-12-07/,
  );
  const llms = readFileSync(join(process.cwd(), "dist/llms.txt"), "utf8");
  assert.match(llms, /verificare-vies/);
  const cui = readFileSync(join(process.cwd(), "dist/unelte/verificare-cui/index.html"), "utf8");
  assert.match(cui, /href="\/unelte\/verificare-vies\/"/);
});