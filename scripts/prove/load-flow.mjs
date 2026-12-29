import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "flows");

/** @typedef {{ label: string; ok: boolean; detail?: string }} AssertionResult */

/**
 * @typedef {object} FlowFile
 * @property {string} doneWhen
 * @property {string[]} notChecked
 * @property {string[]} [notRepresentative]
 * @property {string[]} [allowedHosts]
 * @property {{ phone: string[]; desktop: string[] }} expectedChecks
 * @property {{ path: string; steps: FlowStep[] }[]} pages
 */

/** @typedef {Record<string, unknown> & { type: string }} FlowStep */

/**
 * @param {string} name Flow name without extension (e.g. `tort-148`).
 * @param {{ flowDir?: string }} [opts] Optional directory containing `<name>.json`.
 * @returns {Promise<FlowFile>}
 */
export async function loadFlow(name, opts = {}) {
  const root = opts.flowDir ?? ROOT;
  const jsonPath = join(root, `${name}.json`);
  if (!existsSync(jsonPath)) {
    throw new Error(`Flow not found: ${jsonPath} (JSON flows only)`);
  }
  const raw = await readFile(jsonPath, "utf8");
  return /** @type {FlowFile} */ (JSON.parse(raw));
}