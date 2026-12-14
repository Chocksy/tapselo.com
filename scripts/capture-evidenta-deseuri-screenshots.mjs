import { chromium } from "playwright-core";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { evidentaDeseuriHtml } from "../src/lib/unelte/document-export.ts";

const out = process.argv[2] || "/opt/cursor/artifacts/evidenta-deseuri-pr134";
const base = process.argv[3] || "http://127.0.0.1:4321";
const url = `${base}/unelte/evidenta-gestiunii-deseurilor/`;

await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true });

for (const width of [1280, 390]) {
  const page = await browser.newPage({
    viewport: { width, height: width === 390 ? 2200 : 1100 },
  });
  page.on("pageerror", (err) => console.error("PAGEERR:", err.message));
  await page.goto(url, { waitUntil: "networkidle" });
  await page.click('[data-egd-preset="15 01 01"]');
  await page.click('[data-egd-preset="15 01 02"]');
  await page.waitForSelector("[data-egd-row]", { timeout: 15000 });
  await page.waitForFunction(
    () => document.querySelectorAll("[data-egd-row]").length >= 2,
    { timeout: 15000 },
  );
  const search = page.locator("#egd-code-search");
  await search.scrollIntoViewIfNeeded();
  await search.fill("20 01");
  await page.waitForSelector("#egd-code-results:not(.hidden) li", { timeout: 15000 });
  await page.screenshot({
    path: join(out, `evidenta-gestiunii-deseurilor-${width}px.png`),
    fullPage: true,
  });
  await page.close();
}

const pdfPage = await browser.newPage();
const rows5 = [1, 2, 3, 4, 5].map((n) => ({
  code: `15 01 0${n}`,
  name: `Ambalaje tip ${n}`,
  unit: "kg",
  qty_generated: 40 + n,
  qty_valorificat: 40 + n,
  valorificare_operation: "R3",
  valorificare_agent: "Reciclator SA",
  valorificare_contract: `ctr. ${n}/2026`,
}));
const pdfHtml = evidentaDeseuriHtml({
  company: "Magazin Demo SRL",
  company_tax_id: "RO44556677",
  location: "Str. Exemplu 10, București",
  year: 2026,
  month: 12,
  rows: rows5,
});
await pdfPage.setContent(pdfHtml, { waitUntil: "load" });
await pdfPage.pdf({
  path: join(out, "evidenta-deseuri-5-tipuri.pdf"),
  format: "A4",
  printBackground: true,
  margin: { top: "8mm", bottom: "8mm", left: "8mm", right: "8mm" },
});
await pdfPage.setViewportSize({ width: 794, height: 1100 });
await pdfPage.screenshot({
  path: join(out, "evidenta-deseuri-pdf-5-tipuri-p1.png"),
  clip: { x: 0, y: 0, width: 794, height: 1100 },
});
await pdfPage.close();

await browser.close();
console.log("saved", out);