import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "flows");

/** @typedef {{ label: string; ok: boolean; detail?: string }} AssertionResult */

/**
 * @typedef {object} FlowFile
 * @property {string} doneWhen
 * @property {string[]} [notChecked]
 * @property {{ path: string; steps: FlowStep[] }[]} pages
 */

/** @typedef {Record<string, unknown> & { type: string }} FlowStep */

/**
 * @param {string} name Flow name without extension (e.g. `tort-148`).
 * @returns {Promise<FlowFile>}
 */
export async function loadFlow(name) {
  const jsonPath = join(ROOT, `${name}.json`);
  if (existsSync(jsonPath)) {
    const raw = await readFile(jsonPath, "utf8");
    return /** @type {FlowFile} */ (JSON.parse(raw));
  }
  const tsPath = join(ROOT, `${name}.ts`);
  if (existsSync(tsPath)) {
    const mod = await import(pathToFileURL(tsPath).href);
    const flow = mod.default ?? mod.flow;
    if (!flow) throw new Error(`Flow module ${tsPath} must export default or \`flow\``);
    return flow;
  }
  throw new Error(`Flow not found: ${name} (looked for ${jsonPath} or ${tsPath})`);
}