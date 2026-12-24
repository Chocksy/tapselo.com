// Client-side hydration for /legislatie/ widgets — run after `npm run build`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import { resolveChromeExecutable } from "../scripts/playwright-chrome.mjs";

const DIST = join(process.cwd(), "dist");
const CHROME = resolveChromeExecutable();

function listenDist(): Promise<{ base: string; close: () => void }> {
  const types: Record<string, string> = {
    ".html": "text/html",
    ".js": "text/javascript",
    ".css": "text/css",
    ".svg": "image/svg+xml",
    ".woff2": "font/woff2",
  };
  const server = createServer((req, res) => {
    const pathOnly = decodeURIComponent((req.url ?? "/").split("?").at(0) ?? "/");
    let p = join(DIST, pathOnly);
    if (existsSync(p) && statSync(p).isDirectory()) p = join(p, "index.html");
    if (!existsSync(p)) return void res.writeHead(404).end();
    res.writeHead(200, { "content-type": types[extname(p)] ?? "application/octet-stream" }).end(readFileSync(p));
  }).listen(0);
  const port = (server.address() as { port: number }).port;
  return Promise.resolve({
    base: `http://127.0.0.1:${port}`,
    close: () => server.close(),
  });
}

function trackJsFailures(page: import("playwright-core").Page): string[] {
  const problems: string[] = [];
  page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") problems.push(`console.error: ${msg.text()}`);
  });
  return problems;
}

test("legislatie index: interactive widgets hydrate without JS errors", { timeout: 120_000 }, async () => {
  assert.ok(existsSync(DIST), "dist/ missing — run npm run build first");
  assert.ok(CHROME, "Chrome not found; set CHROME_PATH for legislatie runtime checks");

  const { chromium } = await import("playwright-core");
  const { base, close } = await listenDist();
  const browser = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox"] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const problems = trackJsFailures(page);
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());

  try {
    await page.goto(`${base}/legislatie/`, { waitUntil: "networkidle" });
    await page.waitForSelector(".legislatie-graph-svg circle", { timeout: 15_000 });

    const graphNodes = await page.locator(".legislatie-graph-svg circle").count();
    const graphEdges = await page.locator(".legislatie-graph-svg path.legislatie-graph-edge").count();
    assert.ok(graphNodes >= 8, `expected >= 8 graph nodes, got ${graphNodes}`);
    assert.ok(graphEdges > 0, `expected > 0 graph edges, got ${graphEdges}`);

    const timelineBars = await page.locator("[data-leg-timeline-svg] rect").count();
    assert.ok(timelineBars > 0, `expected > 0 timeline bars, got ${timelineBars}`);

    const undatedText = await page.locator("[data-leg-timeline-undated]").innerText();
    assert.match(
      undatedText,
      /3[.\s]?385|3385/,
      `undated callout missing 3.385: ${undatedText}`,
    );

    const findingsCount = await page.locator("[data-leg-findings-list] .legislatie-finding").count();
    assert.equal(findingsCount, 49, `expected 49 default findings, got ${findingsCount}`);

    await page.locator('[data-leg-tab="anaf"]').click();
    await page.waitForSelector('[data-leg-panel="anaf"]:not([hidden])');
    const anafCount = await page.locator('[data-leg-panel="anaf"] .legislatie-finding').count();
    assert.equal(anafCount, 3, `expected 3 ANAF items, got ${anafCount}`);

    assert.deepEqual(problems, [], `JS errors on /legislatie/: ${problems.join("; ")}`);
  } finally {
    await browser.close();
    close();
  }
});

for (const slug of ["legea-227-2015", "hg-1-2016"] as const) {
  test(`legislatie/${slug}: unit table hydrates without JS errors`, { timeout: 120_000 }, async () => {
    assert.ok(CHROME, "Chrome not found");
    const { chromium } = await import("playwright-core");
    const { base, close } = await listenDist();
    const browser = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox"] });
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const problems = trackJsFailures(page);
    await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());

    try {
      await page.goto(`${base}/legislatie/${slug}/`, { waitUntil: "networkidle" });
      await page.waitForSelector("[data-leg-units-body] tr", { timeout: 15_000 });
      const rows = await page.locator("[data-leg-units-body] tr").count();
      assert.ok(rows > 0, `expected unit table rows on ${slug}, got ${rows}`);
      assert.deepEqual(problems, [], `JS errors on /legislatie/${slug}/: ${problems.join("; ")}`);
    } finally {
      await browser.close();
      close();
    }
  });
}