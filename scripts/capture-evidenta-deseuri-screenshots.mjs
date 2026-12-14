import { existsSync } from "node:fs";
import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

const out = process.argv[2] || "/opt/cursor/artifacts/evidenta-deseuri-pr134";
const base = process.argv[3] || "http://127.0.0.1:4321";
const url = base + "/unelte/evidenta-gestiunii-deseurilor/";

async function resetViewportFocus(page) {
  await page.evaluate(async () => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    const ae = document.activeElement;
    if (ae instanceof HTMLElement && ae !== document.body) ae.blur();
    document.body.setAttribute("tabindex", "-1");
    document.body.focus();
    document.body.removeAttribute("tabindex");
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
  await page.waitForFunction(() => window.scrollY === 0, { timeout: 5000 });
}

await mkdir(out, { recursive: true });
const chrome = process.env.CHROME_PATH ?? "/usr/bin/google-chrome";
const browser = await chromium.launch({
  headless: true,
  ...(existsSync(chrome) ? { executablePath: chrome } : {}),
});

for (const width of [1280, 390]) {
  const page = await browser.newPage({
    viewport: { width, height: width === 390 ? 1400 : 800 },
  });
  page.on("pageerror", (err) => console.error("PAGEERR:", err.message));
  await page.goto(url, { waitUntil: "networkidle" });
  await resetViewportFocus(page);
  if (width === 1280) {
    await page.screenshot({
      path: join(out, "evidenta-gestiunii-deseurilor-1280x800-viewport-top.png"),
      fullPage: false,
    });
  }
  await page.click('[data-egd-preset="15 01 01"]');
  await page.click('[data-egd-preset="15 01 02"]');
  await page.waitForFunction(
    () => document.querySelectorAll("[data-egd-row]").length >= 2,
    { timeout: 15000 },
  );
  await resetViewportFocus(page);
  await page.screenshot({
    path: join(out, "evidenta-gestiunii-deseurilor-" + width + "px.png"),
    fullPage: true,
  });
  if (width === 1280) {
    await page.screenshot({
      path: join(out, "evidenta-gestiunii-deseurilor-1280x800-viewport-after-rows.png"),
      fullPage: false,
    });
  }
  await page.close();
}

const cb = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await cb.goto(base + "/unelte/registru-de-casa/", { waitUntil: "networkidle" });
await resetViewportFocus(cb);
await cb.screenshot({ path: join(out, "registru-de-casa-1280x800-viewport-top.png"), fullPage: false });
await cb.close();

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