// TAP-GESTIUNE-METODE: sitemap-only discovery (not in the Resurse hub or llms.txt).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

test("sitemap only discovery: not in llms.txt or Resurse hub data", () => {
  const llms = readFileSync(join(process.cwd(), "dist/llms.txt"), "utf8");
  assert.doesNotMatch(llms, /gestiune-cantitativ-valorica-vs-global-valorica/);
  const resources = readFileSync(join(process.cwd(), "src/data/resources.ts"), "utf8");
  assert.doesNotMatch(resources, /gestiune-cantitativ-valorica-vs-global-valorica/);
});