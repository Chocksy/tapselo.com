// Run after `npm run build`. Inbound links for TAP-GESTIUNE-METODE.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const TARGET = "/ghid/gestiune-cantitativ-valorica-vs-global-valorica/";

function assertContextLink(html: string, href: string, anchor: string) {
  const esc = anchor.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  assert.match(html, new RegExp(`<a [^>]*href="${href.replace(/\//g, "\\/")}"[^>]*>\\s*${esc}\\s*</a>`));
}

test("NIR guide: anchor gestiune cantitativ-valorică vs global-valorică", () => {
  const html = readFileSync(join(process.cwd(), "dist/ghid/nir-nota-receptie/index.html"), "utf8");
  const titleBefore = /<title>([^<]*)<\/title>/.exec(html)?.[1] ?? "";
  assert.equal(titleBefore, "NIR: notă de recepție și diferențe | Ghid Tapselo");
  assert.match(html, /<h1 class="pg-h1">NIR: notă de recepție și diferențe<\/h1>/);
  assertContextLink(html, TARGET, "gestiune cantitativ-valorică vs global-valorică");
});

test("admin: anchor diferența dintre gestiunea cantitativ-valorică și global-valorică", () => {
  const html = readFileSync(join(process.cwd(), "dist/admin/index.html"), "utf8");
  const titleBefore = /<title>([^<]*)<\/title>/.exec(html)?.[1] ?? "";
  assert.match(titleBefore, /Adminul Tapselo/);
  assertContextLink(html, TARGET, "diferența dintre gestiunea cantitativ-valorică și global-valorică");
  assert.match(html, /Ce spun normele despre evidența stocurilor afli din ghidul despre/);
  assert.doesNotMatch(html, /rețineți că/);
});