import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chromiumLaunchOptions } from "./playwright-chrome.mjs";

const baseUrl = process.env.BASE_URL ?? "http://127.0.0.1:4321";
const outDir = process.env.OUT_DIR ?? join(process.cwd(), "guide-width-fix-screenshots");

const pages = [
  { name: "opme-top", path: "/ghid/opme-ordin-de-plata-multiplu-electronic/" },
  {
    name: "opme-comparatie",
    path: "/ghid/opme-ordin-de-plata-multiplu-electronic/",
    scrollTo: "Comparație rapidă",
  },
  { name: "casa-fara-internet", path: "/ghid/articole/casa-de-marcat-fara-internet/" },
  { name: "declaratia-f4109", path: "/ghid/declaratia-f4109/" },
  { name: "comparatie-bestof", path: "/comparatie/cel-mai-bun-program-casa-de-marcat/" },
  { name: "evidenta-deseuri", path: "/unelte/evidenta-gestiunii-deseurilor/" },
];

const viewports = [
  { tag: "1280", width: 1280, height: 900 },
  { tag: "390", width: 390, height: 844 },
];

await mkdir(outDir, { recursive: true });

const browser = await chromium.launch(chromiumLaunchOptions());
for (const vp of viewports) {
  const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
  const page = await context.newPage();
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  for (const { name, path, scrollTo } of pages) {
    await page.goto(`${baseUrl}${path}`, { waitUntil: "load", timeout: 60_000 });
    await page.waitForTimeout(400);
    if (scrollTo) {
      const heading = page.getByRole("heading", { name: new RegExp(scrollTo, "i") }).first();
      await heading.scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
    }
    const file = `${name}-${vp.tag}.png`;
    await page.screenshot({ path: join(outDir, file), fullPage: !scrollTo });
    console.log("wrote", join(outDir, file));
  }
  await context.close();
}
await browser.close();