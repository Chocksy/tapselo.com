import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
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