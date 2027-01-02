// TAP-GESTIUNE-METODE: PR must not touch hub, llms wiring, or brief no-touch pages.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ALLOWED = new Set([
  "astro.config.mjs",
  "scripts/prove/flows/gestiune-metode.json",
  "src/components/admin/AdminModules.astro",
  "src/lib/ghid/gestiune-metode-launch.ts",
  "src/lib/kb/rules.json",
  "src/pages/ghid/gestiune-cantitativ-valorica-vs-global-valorica.astro",
  "tests/ghid-gestiune-metode-allowed-files.test.ts",
  "tests/ghid-gestiune-metode-inbound-links.test.ts",
  "tests/ghid-gestiune-metode-page.test.ts",
]);

test("diff vs main only touches brief-allowed paths", () => {
  // Index + working tree vs main (full PR delta, including staged fixes before push).
  const names = execSync("git diff --name-only origin/main", { encoding: "utf8" })
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
  const extra = names.filter((n) => !ALLOWED.has(n));
  assert.deepEqual(extra, [], `unexpected changed files: ${extra.join(", ")}`);
});

test("sitemap only discovery: not in llms.txt or Resurse hub data", () => {
  const llms = readFileSync(join(process.cwd(), "dist/llms.txt"), "utf8");
  assert.doesNotMatch(llms, /gestiune-cantitativ-valorica-vs-global-valorica/);
  const resources = readFileSync(join(process.cwd(), "src/data/resources.ts"), "utf8");
  assert.doesNotMatch(resources, /gestiune-cantitativ-valorica-vs-global-valorica/);
});