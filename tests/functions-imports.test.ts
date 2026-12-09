import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const functionsDir = join(repoRoot, "functions");

function walkTsFiles(dir: string): string[] {
  const paths: string[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      paths.push(...walkTsFiles(path));
    } else if (name.endsWith(".ts")) {
      paths.push(path);
    }
  }
  return paths;
}

/** Relative module specifiers in static import/export lines. */
const RELATIVE_SPEC_RE =
  /(?:\bfrom\s+|^\s*import\s+)["'](\.\.[^"']+)["']/gm;

function resolveModulePath(fromFile: string, specifier: string): string {
  const resolved = resolve(dirname(fromFile), specifier);
  if (existsSync(resolved)) return resolved;
  if (existsSync(`${resolved}.ts`)) return `${resolved}.ts`;
  if (existsSync(`${resolved}.js`)) return `${resolved}.js`;
  return resolved;
}

test("every relative import in functions/**/*.ts resolves to an existing file", () => {
  const missing: string[] = [];

  for (const file of walkTsFiles(functionsDir)) {
    const source = readFileSync(file, "utf8");
    let match: RegExpExecArray | null;
    RELATIVE_SPEC_RE.lastIndex = 0;
    while ((match = RELATIVE_SPEC_RE.exec(source)) !== null) {
      const specifier = match[1];
      const target = resolveModulePath(file, specifier);
      if (!existsSync(target)) {
        missing.push(`${file}: "${specifier}"`);
      }
    }
  }

  assert.equal(missing.length, 0, `Unresolved imports:\n${missing.join("\n")}`);
});