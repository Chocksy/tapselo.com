#!/usr/bin/env node
/**
 * Screenshots + bounding-box report for the Resurse menu fix.
 * Prereq: npm run build && npm run preview (or pass PREVIEW_URL).
 */
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const CHROME = process.env.CHROME_PATH ?? "/usr/bin/google-chrome";
const BASE = process.env.PREVIEW_URL ?? "http://127.0.0.1:4321/";
const OUT = "/opt/cursor/artifacts";
mkdirSync(OUT, { recursive: true });

const MEASURE = `(() => {
  const rect = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { left: +r.left.toFixed(2), right: +r.right.toFixed(2), top: +r.top.toFixed(2), bottom: +r.bottom.toFixed(2), width: +r.width.toFixed(2), height: +r.height.toFixed(2) };
  };
  const bg = document.querySelector(".sb-bg");
  const pa = document.querySelector(".sb-p-re.on");
  const ghiduri = pa?.children[1];
  const maiMult = pa?.querySelector(".sb-side");
  return {
    dropdownCard: rect(bg),
    ghiduriCol: rect(ghiduri),
    maiMultCol: rect(maiMult),
    scrollWidth: document.documentElement.scrollWidth,
    viewportWidth: window.innerWidth,
  };
})()`;

const browser = await chromium.launch({ executablePath: CHROME });
const report = {};

for (const [w, h, name, mobile] of [
  [1440, 900, "1440", false],
  [1280, 800, "1280", false],
  [1024, 768, "1024", true],
  [390, 844, "390", true],
]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto(BASE, { waitUntil: "load" });
  if (mobile) {
    await page.locator("[data-mm-open]").click();
    await page.locator("details[data-mm-re] summary").click();
    await page.waitForTimeout(200);
    report[name] = await page.evaluate(() => ({
      mode: "mobile",
      scrollWidth: document.documentElement.scrollWidth,
      viewportWidth: window.innerWidth,
    }));
  } else {
    await page.locator('button.sb-t[data-p="re"]').hover();
    await page.waitForTimeout(400);
    report[name] = { mode: "desktop", ...(await page.evaluate(MEASURE)) };
  }
  await page.screenshot({ path: join(OUT, `resurse-menu-${name}.png`) });
  await page.close();
}

await browser.close();
console.log(JSON.stringify(report, null, 2));