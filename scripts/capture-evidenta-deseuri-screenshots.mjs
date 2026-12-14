import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

const out = process.argv[2] || "/opt/cursor/artifacts/evidenta-deseuri-pr134";
const base = process.argv[3] || "http://127.0.0.1:4321";
const url = `${base}/unelte/evidenta-gestiunii-deseurilor/`;

async function resetViewportFocus(page) {
  await page.evaluate(() => {
    window.scrollTo(0, 0);
    const ae = document.activeElement;
    if (ae && ae !== document.body) ae.blur();
    document.body.setAttribute("tabindex", "-1");
    document.body.focus();
    document.body.removeAttribute("tabindex");
  });
  await page.waitForTimeout(150);
}

await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true });

for (const width of [1280, 390]) {
  const page = await browser.newPage({
    viewport: { width, height: width === 390 ? 1400 : 900 },
  });
  page.on("pageerror", (err) => console.error("PAGEERR:", err.message));
  await page.goto(url, { waitUntil: "networkidle" });
  await resetViewportFocus(page);
  await page.click('[data-egd-preset="15 01 01"]');
  await page.click('[data-egd-preset="15 01 02"]');
  await page.waitForFunction(
    () => document.querySelectorAll("[data-egd-row]").length >= 2,
    { timeout: 15000 },
  );
  await resetViewportFocus(page);
  await page.screenshot({
    path: join(out, `evidenta-gestiunii-deseurilor-${width}px.png`),
    fullPage: true,
  });
  await page.close();
}

const searchPage = await browser.newPage({ viewport: { width: 1280, height: 900 } });
await searchPage.goto(url, { waitUntil: "networkidle" });
await resetViewportFocus(searchPage);
const search = searchPage.locator("#egd-code-search");
await search.click();
await search.fill("carton");
await searchPage.waitForSelector("#egd-code-results:not(.hidden) li", { timeout: 15000 });
const searchBlock = searchPage.locator("section[aria-labelledby='egd-lookup-title']");
await searchBlock.screenshot({
  path: join(out, "evidenta-cautare-cod-dropdown-1280.png"),
});
await searchPage.close();

await browser.close();
console.log("saved", out);