// Run after `npm run build`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

test("llms.txt admin line mentions received supplier e-Factura and NIR sources", async () => {
  const text = await readFile(join(process.cwd(), "dist/llms.txt"), "utf8");
  assert.match(
    text,
    /Adminul în browser: prețuri, facturi primite de la furnizori prin e-Factura, NIR din e-Factura sau din poza facturii/,
  );
});