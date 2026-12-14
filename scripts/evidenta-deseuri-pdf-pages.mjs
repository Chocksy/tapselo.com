import { existsSync } from "node:fs";
import { chromium } from "playwright-core";
import { evidentaDeseuriHtml } from "../src/lib/unelte/document-export.ts";

function countPdfPages(buf) {
  const s = buf.toString("latin1");
  return (s.match(/\/Type\s*\/Page\b/g) ?? []).length;
}

const baseRow = {
  code: "15 01 01",
  name: "ambalaje hârtie",
  unit: "kg",
  qty_generated: 50,
  qty_valorificat: 50,
  valorificare_operation: "R3",
  valorificare_agent: "Reciclator SA",
  valorificare_contract: "ctr. 1/2026",
};

const pBase = {
  company: "Magazin Test SRL",
  company_tax_id: "RO123",
  location: "Bd. Unirii 1",
  year: 2026,
  month: 12,
};

const rows5 = [0, 1, 2, 3, 4].map((i) => ({
  ...baseRow,
  code: `15 01 0${i + 1}`,
  name: `Tip deșeu ${i + 1}`,
}));

const chrome = process.env.CHROME_PATH ?? "/usr/bin/google-chrome";
const browser = await chromium.launch({
  headless: true,
  ...(existsSync(chrome) ? { executablePath: chrome } : {}),
});
const page = await browser.newPage();
for (const [label, rows] of [
  ["1", [baseRow]],
  ["5", rows5],
]) {
  const html = evidentaDeseuriHtml({ ...pBase, rows });
  await page.setContent(html, { waitUntil: "load" });
  const pdf = await page.pdf({ format: "A4", printBackground: true, margin: { top: "8mm", bottom: "8mm", left: "8mm", right: "8mm" } });
  console.log(`pages_${label}`, countPdfPages(pdf));
}
await browser.close();