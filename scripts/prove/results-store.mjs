import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/**
 * @param {string} outDir
 */
export function createResultsStore(outDir) {
  mkdirSync(outDir, { recursive: true });
  const path = join(outDir, "results.jsonl");
  writeFileSync(path, "", "utf8");
  return {
    path,
    /** @param {Record<string, unknown>} entry */
    append(entry) {
      appendFileSync(path, `${JSON.stringify(entry)}\n`, "utf8");
    },
  };
}

/**
 * @param {string} jsonlPath
 * @returns {{ phase: string; profile: string; name: string; ok: boolean; detail?: string }[]}
 */
export function loadChecksFromJsonl(jsonlPath) {
  if (!existsSync(jsonlPath)) return [];
  const raw = readFileSync(jsonlPath, "utf8").trim();
  if (!raw) return [];
  /** @type {{ phase: string; profile: string; name: string; ok: boolean; detail?: string }[]} */
  const checks = [];
  for (const line of raw.split("\n")) {
    if (!line.trim()) continue;
    const entry = JSON.parse(line);
    if (entry.kind !== "check") continue;
    checks.push({
      phase: entry.phase,
      profile: entry.profile,
      name: entry.name,
      ok: entry.ok,
      detail: entry.detail,
    });
  }
  return checks;
}