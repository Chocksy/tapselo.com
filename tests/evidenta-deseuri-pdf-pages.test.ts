// PDF page count for evidența deșeuri (needs Chrome).
import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveChromeExecutable } from "../scripts/playwright-chrome.mjs";

const chrome = resolveChromeExecutable();

test("evidența PDF: 1 tip = 1 pagină, 5 tipuri = 5 pagini (fără pagină doar cu footer)", {
  skip: !chrome && "no Chrome",
  timeout: 60_000,
}, async () => {
  const { chromium } = await import("playwright-core");
  const { evidentaDeseuriHtml } = await import("../src/lib/unelte/document-export.ts");

  function countPdfPages(buf: Buffer) {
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

  const browser = await chromium.launch({ headless: true, executablePath: chrome! });
  const page = await browser.newPage();
  try {
    for (const [label, rows, expect] of [
      ["1", [baseRow], 1],
      ["5", rows5, 5],
    ] as const) {
      const html = evidentaDeseuriHtml({ ...pBase, rows: [...rows] });
      await page.setContent(html, { waitUntil: "load" });
      const pdf = await page.pdf({
        format: "A4",
        printBackground: true,
        margin: { top: "8mm", bottom: "8mm", left: "8mm", right: "8mm" },
      });
      const n = countPdfPages(Buffer.from(pdf));
      assert.equal(n, expect, `pages_${label} got ${n}`);
    }
  } finally {
    await browser.close();
  }
});