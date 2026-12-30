// Run after `npm run build`. Homepage reception copy mentions supplier e-Factura.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const file = join(process.cwd(), "dist/index.html");

test("homepage mentions supplier e-Factura reception", async () => {
  const html = await readFile(file, "utf8");
  assert.ok(html.includes("Facturile de la furnizori din e-Factura vin în admin"));
  assert.ok(html.includes("Recepție: e-Factura sau poză"));
  assert.ok(!html.includes("Pozezi factura, NIR-ul și stocul se fac singure."));
});