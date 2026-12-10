import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { interpretAnafResponseText } from "../src/lib/cui-anaf/anaf-response.ts";
import { inactiveRegistryStatus } from "../src/lib/cui-anaf/inactive-status.ts";
import { companyDisplayRows } from "../src/lib/cui-anaf/display-profiles.ts";

const INACTIVE_FIXTURE = readFileSync(
  join(process.cwd(), "tests/fixtures/anaf-v9-inactive-sample.json"),
  "utf8",
);
const CEDILLA = /[şţŞŢ]/;

test("ANAF inactive fixture maps dates and status", () => {
  const outcome = interpretAnafResponseText(INACTIVE_FIXTURE, "10000008");
  assert.equal(outcome.kind, "ok");
  if (outcome.kind !== "ok") return;
  assert.equal(outcome.company.inactive, true);
  assert.equal(outcome.company.inactive_since, "2024-06-15");
  const status = inactiveRegistryStatus(outcome.company);
  assert.equal(status.kind, "inactive");
  const rows = companyDisplayRows(outcome.company, "inactive");
  assert.ok(rows.some((r) => r.label.includes("Situație în registrul")));
});

test("pagina verificare firmă inactivă: title, H1, FAQ, fără diacritice greșite", () => {
  const html = readFileSync(join(process.cwd(), "dist/unelte/verificare-firma-inactiva/index.html"), "utf8");
  assert.match(
    html,
    /<title>Verificare firmă inactivă — registrul inactivilor \| Tapselo<\/title>/,
  );
  assert.match(html, /<h1[^>]*>Verificare firmă inactivă în registrul ANAF<\/h1>/);
  assert.ok(html.includes("firma-inactiva-form"));
  assert.ok(html.includes("data-display-profile=\"inactive\""));
  const blocks = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap((m) => {
    const j = JSON.parse(m[1]);
    return Array.isArray(j) ? j : [j];
  });
  assert.ok(blocks.some((b) => b["@type"] === "FAQPage"));
  assert.ok(blocks.some((b) => b["@type"] === "WebApplication"));
  assert.doesNotMatch(html, CEDILLA);
  const text = html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ");
  assert.match(text, /registrul inactivilor ANAF/i);
  assert.match(text, /Ce este o firmă inactivă la ANAF/i);
});

test("pagina TVA la încasare: title, profil, legătură spre inactivi", () => {
  const html = readFileSync(join(process.cwd(), "dist/unelte/verificare-tva-la-incasare/index.html"), "utf8");
  assert.match(html, /<title>Verificare TVA la încasare — registrul ANAF \| Tapselo<\/title>/);
  assert.match(html, /<h1[^>]*>Verificare TVA la încasare după CUI<\/h1>/);
  assert.match(html, /Cum verificați dacă o firmă aplică TVA la încasare/i);
  assert.ok(html.includes("data-display-profile=\"vat_on_cash\""));
  assert.ok(html.includes("/unelte/verificare-firma-inactiva/"));
  assert.doesNotMatch(html, CEDILLA);
});

test("hub, sitemap și llms pentru noile unelte", () => {
  const hub = readFileSync(join(process.cwd(), "dist/unelte/index.html"), "utf8");
  assert.match(hub, /href="\/unelte\/verificare-firma-inactiva\/"/);
  assert.match(hub, /href="\/unelte\/verificare-tva-la-incasare\/"/);
  const sitemap = readFileSync(join(process.cwd(), "dist/sitemap-0.xml"), "utf8");
  assert.match(
    sitemap,
    /<loc>https:\/\/tapselo\.com\/unelte\/verificare-firma-inactiva\/<\/loc>\s*<lastmod>2026-11-30/,
  );
  assert.match(
    sitemap,
    /<loc>https:\/\/tapselo\.com\/unelte\/verificare-tva-la-incasare\/<\/loc>\s*<lastmod>2026-11-30/,
  );
  const llms = readFileSync(join(process.cwd(), "dist/llms.txt"), "utf8");
  assert.match(llms, /verificare-firma-inactiva/);
  assert.match(llms, /verificare-tva-la-incasare/);
});