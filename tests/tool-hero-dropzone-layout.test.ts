// Regression: tool hero spans the site container; centered dropzone paragraphs share the same horizontal center.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join } from "node:path";

const DIST = join(process.cwd(), "dist");
const CHROME = process.env.CHROME_PATH ?? "/usr/bin/google-chrome";

const MEASURE = `(() => {
  const box = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { left: r.left, right: r.right, width: r.width, centerX: r.left + r.width / 2 };
  };
  const container = document.querySelector("header .site-container");
  const h1 = document.querySelector("header h1");
  const lead = document.querySelector("header .pg-lead");
  const drop = document.getElementById("xmlpdf-drop");
  if (!container || !h1 || !lead || !drop) {
    return { ok: false, reason: "missing elements" };
  }
  const cs = getComputedStyle(container);
  const cb = container.getBoundingClientRect();
  const contentLeft = cb.left + parseFloat(cs.paddingLeft);
  const contentRight = cb.right - parseFloat(cs.paddingRight);
  const contentWidth = contentRight - contentLeft;
  const dropPs = [...drop.querySelectorAll("p")];
  const label = drop.querySelector("label");
  const heroInner = document.querySelector("header .site-reading");
  const dropCenter = box(drop)?.centerX;
  const centerDelta = (el) => (dropCenter != null && box(el)?.centerX != null ? Math.abs(box(el).centerX - dropCenter) : 999);
  const maxDelta = Math.max(centerDelta(...dropPs), centerDelta(label), 0);
  return {
    ok: true,
    scrollWidth: document.documentElement.scrollWidth,
    viewport: innerWidth,
    container: { left: contentLeft, right: contentRight, width: contentWidth, centerX: contentLeft + contentWidth / 2 },
    heroInnerWidth: heroInner?.width ?? null,
    h1: box(h1),
    lead: box(lead),
    drop: box(drop),
    dropPs: dropPs.map((p, i) => ({ i, ...box(p) })),
    label: box(label),
    maxCenterDelta: maxDelta,
    h1Lines: h1.getClientRects().length,
  };
})()`;

test("tool hero and dropzone layout on transformare XML în PDF", { skip: !existsSync(CHROME) && "no Chrome" }, async () => {
  const { chromium } = await import("playwright-core");
  const types: Record<string, string> = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript" };
  const server = createServer((req, res) => {
    let p = join(DIST, decodeURIComponent((req.url ?? "/").split("?")[0]));
    if (existsSync(p) && statSync(p).isDirectory()) p = join(p, "index.html");
    if (!existsSync(p)) return void res.writeHead(404).end();
    res.writeHead(200, { "content-type": types[extname(p)] ?? "application/octet-stream" }).end(readFileSync(p));
  }).listen(0);
  const port = (server.address() as { port: number }).port;
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  try {
    for (const width of [1280, 390]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      await page.goto(`http://127.0.0.1:${port}/unelte/transformare-xml-in-pdf/`, { waitUntil: "load" });
      const d = await page.evaluate(MEASURE);
      assert.equal(d.ok, true, d.reason);
      assert.ok(d.scrollWidth <= d.viewport, `horizontal scroll ${d.scrollWidth} > ${d.viewport}`);
      if (width === 1280) {
        assert.equal(d.heroInnerWidth, null, "tool hero must not use .site-reading");
        assert.ok(Math.abs(d.h1.left - d.container.left) < 2, `h1 should align with container content (${d.h1.left} vs ${d.container.left})`);
        assert.ok(d.h1.width >= d.container.width - 4, `h1 should span container content width (${d.h1.width} vs ${d.container.width})`);
        assert.ok(Math.abs(d.lead.right - d.container.right) < 4, "lead should use full container content width");
        assert.equal(d.h1Lines, 1, "h1 should be one line at 1280px");
        assert.ok(d.maxCenterDelta <= 1.5, `dropzone center misalignment ${d.maxCenterDelta}px`);
      }
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
});

test("source: reading-measure exceptions beat prose cap", () => {
  const css = readFileSync(join(process.cwd(), "src/styles/global.css"), "utf8");
  assert.match(css, /:where\(\.pg-main\).*36em/s);
  assert.match(css, /\.ut-card.*max-width: none/s);
  assert.match(css, /\.ut-dropzone/s);
  assert.match(css, /\.pg-lead--tool/);
});