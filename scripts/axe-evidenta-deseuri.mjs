import { existsSync } from "node:fs";
import { chromium } from "playwright-core";
import AxeBuilder from "@axe-core/playwright";

const url = process.argv[2] || "http://127.0.0.1:4321/unelte/evidenta-gestiunii-deseurilor/";
const chrome = process.env.CHROME_PATH ?? "/usr/bin/google-chrome";
const browser = await chromium.launch({
  headless: true,
  ...(existsSync(chrome) ? { executablePath: chrome } : {}),
});
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
await page.goto(url, { waitUntil: "networkidle" });
await page.click('[data-egd-preset="15 01 01"]');
await page.waitForSelector("[data-egd-row]");
const results = await new AxeBuilder({ page }).include(".ut-card").analyze();
const critical = results.violations.filter((v) => v.impact === "critical");
console.log(JSON.stringify({ critical: critical.length, violations: critical.map((v) => v.id) }));
await context.close();
await browser.close();
process.exit(critical.length === 0 ? 0 : 1);