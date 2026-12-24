// Capture legislatie S2 release screenshots from `dist/` (run after `npm run build`).
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { chromium } from "playwright-core";

const DIST = resolve("dist");
const OUT = resolve(process.env.SCREENSHOT_DIR ?? "/opt/cursor/artifacts/legislatie-shots");
const CHROME = process.env.CHROME_PATH ?? "/usr/local/bin/google-chrome";

const MIME = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".webp": "image/webp",
};

const server = createServer((req, res) => {
  const pathOnly = decodeURIComponent((req.url ?? "/").split("?").at(0) ?? "/");
  let p = join(DIST, pathOnly);
  if (existsSync(p) && statSync(p).isDirectory()) p = join(p, "index.html");
  if (!existsSync(p)) return res.writeHead(404).end();
  res.writeHead(200, { "content-type": MIME[extname(p)] ?? "application/octet-stream" }).end(readFileSync(p));
}).listen(0);

const port = (server.address()).port;
const base = `http://127.0.0.1:${port}`;

mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox"] });

async function shot(page, name, opts = {}) {
  await page.screenshot({ path: join(OUT, name), type: "png", ...opts });
}

for (const [tag, width, height] of [
  ["1280", 1280, 900],
  ["390", 390, 844],
]) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());

  await page.goto(`${base}/legislatie/`, { waitUntil: "networkidle" });
  await page.waitForSelector(".legislatie-graph-svg circle", { timeout: 20_000 });
  await shot(page, `legislatie-top-${tag}.png`);

  const graph = page.locator("[data-legislatie-graph]");
  await graph.scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  await shot(page, `legislatie-graph-${tag}.png`, { clip: await graph.boundingBox() });

  const timeline = page.locator("[data-legislatie-timeline]");
  await timeline.scrollIntoViewIfNeeded();
  await page.waitForSelector("[data-leg-timeline-svg] rect");
  await shot(page, `legislatie-timeline-${tag}.png`, { clip: await timeline.boundingBox() });

  const findings = page.locator("[data-legislatie-findings]");
  await findings.scrollIntoViewIfNeeded();
  await page.waitForSelector("[data-leg-findings-list] .legislatie-finding");
  await shot(page, `legislatie-findings-${tag}.png`, { clip: await findings.boundingBox() });

  for (const slug of ["legea-227-2015", "hg-1-2016"]) {
    await page.goto(`${base}/legislatie/${slug}/`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-leg-units-body] tr", { timeout: 20_000 });
    const units = page.locator("[data-legislatie-units]");
    await units.scrollIntoViewIfNeeded();
    await shot(page, `legislatie-${slug}-${tag}.png`, { clip: await units.boundingBox() });
  }

  await page.close();
}

await browser.close();
server.close();
console.log(`Wrote screenshots to ${OUT}`);