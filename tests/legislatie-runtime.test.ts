// Client-side hydration for /legislatie/ widgets — run after `npm run build`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import { resolveChromeExecutable } from "../scripts/playwright-chrome.mjs";

const DIST = join(process.cwd(), "dist");
const DATA = join(process.cwd(), "src/data/legislatie");
const CHROME = resolveChromeExecutable();

const findingsBundle = JSON.parse(readFileSync(join(DATA, "findings.json"), "utf8")) as {
  findings: {
    source_act: string;
    source_unit_id: string | null;
    is_historical_or_transitional: boolean;
  }[];
};

const LEGISLATIE_SLUGS = [
  "legea-227-2015",
  "legea-207-2015",
  "hg-1-2016",
  "oug-28-1999",
  "oug-120-2021",
  "opanaf-146-2018",
  "opanaf-627-2018",
  "opanaf-4156-2017",
] as const;

function domByAct(): Record<string, Record<string, string>> {
  const out: Record<string, Record<string, string>> = {};
  for (const slug of LEGISLATIE_SLUGS) {
    const file = JSON.parse(readFileSync(join(DATA, "units", `${slug}.json`), "utf8")) as {
      units: { unit_id: string; dom_id: string }[];
    };
    out[slug] = Object.fromEntries(file.units.map((u) => [u.unit_id, u.dom_id]));
  }
  return out;
}

const DOM_BY_ACT = domByAct();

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

async function assertHashTarget(
  page: import("playwright-core").Page,
  base: string,
  path: string,
  domId: string,
): Promise<void> {
  await page.goto(`${base}${path}#${domId}`, { waitUntil: "networkidle" });
  await page.waitForFunction(
    (id) => document.getElementById(id) !== null,
    domId,
    { timeout: 20_000 },
  );
  const found = await page.evaluate((id) => document.getElementById(id)?.id ?? null, domId);
  assert.equal(found, domId, `missing #${domId} on ${path}`);
}

test("legislatie index: intro copy and graph keeps keyboard focus on Enter", { timeout: 120_000 }, async () => {
  assert.ok(CHROME, "Chrome not found");
  const { chromium } = await import("playwright-core");
  const { base, close } = await listenDist();
  const browser = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox"] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());

  try {
    await page.goto(`${base}/legislatie/`, { waitUntil: "networkidle" });
    await page.waitForSelector(".legislatie-graph-svg circle", { timeout: 15_000 });

    const lead = await page.locator(".pg-lead").innerText();
    assert.match(lead, /constatările de coerență/);
    assert.doesNotMatch(lead, /\bconstările de coerență\b/);

    const node = page.locator(".legislatie-graph-node").first();
    await node.focus();
    await page.keyboard.press("Enter");
    const nodeFocused = await page.evaluate(() => {
      const el = document.activeElement;
      return el instanceof SVGElement && el.classList.contains("legislatie-graph-node");
    });
    assert.ok(nodeFocused, "activeElement should remain on graph node after Enter");

    const row = page.locator("[data-leg-graph-edges-body] tr").first();
    await row.focus();
    await page.keyboard.press("Enter");
    const rowFocused = await page.evaluate(() => document.activeElement?.tagName === "TR");
    assert.ok(rowFocused, "activeElement should remain on edge table row after Enter");
  } finally {
    await browser.close();
    close();
  }
});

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
      /4 note fără an explicit|nicio notă fără an explicit/,
      `unexpected undated callout: ${undatedText}`,
    );
    assert.doesNotMatch(undatedText, /în afara graficului anual.*în afara/, undatedText);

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

test("legislatie: toate linkurile constatărilor rezolvă ținte DOM", { timeout: 600_000 }, async () => {
  assert.ok(CHROME, "Chrome not found");
  const hubFindings = findingsBundle.findings.filter(
    (f) => !f.is_historical_or_transitional && f.source_unit_id,
  );

  const { chromium } = await import("playwright-core");
  const { base, close } = await listenDist();
  const browser = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox"] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const problems = trackJsFailures(page);
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());

  try {
    for (const f of hubFindings) {
      const domId = DOM_BY_ACT[f.source_act]?.[f.source_unit_id!];
      assert.ok(domId, `dom_id for ${f.source_act} ${f.source_unit_id}`);
      await assertHashTarget(page, base, `/legislatie/${f.source_act}/`, domId);
    }

    for (const slug of ["legea-227-2015", "legea-207-2015", "hg-1-2016"] as const) {
      await page.goto(`${base}/legislatie/${slug}/`, { waitUntil: "networkidle" });
      await page.waitForSelector("[data-leg-units-body] tr", { timeout: 20_000 });
      const hrefs = await page.locator('a[href^="#id_"]').evaluateAll((els) =>
        els.map((a) => a.getAttribute("href")).filter(Boolean),
      );
      assert.ok(hrefs.length > 0, `no in-page hash links on ${slug}`);
      for (const href of hrefs) {
        const domId = href!.slice(1);
        await page.evaluate((id) => {
          document.querySelector<HTMLAnchorElement>(`a[href="#${id}"]`)?.click();
        }, domId);
        await page.waitForFunction((id) => document.getElementById(id) !== null, domId, { timeout: 20_000 });
      }
    }

    assert.deepEqual(problems, [], problems.join("; "));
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