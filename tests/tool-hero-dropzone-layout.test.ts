// Regression: tool hero width, upload dropzone centering, A4200 folder link, thumbnail+text rows.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import { resolveChromeExecutable } from "../scripts/playwright-chrome.mjs";

const DIST = join(process.cwd(), "dist");
const CHROME = resolveChromeExecutable();

const BOX_FN = `function box(el) {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { left: r.left, right: r.right, width: r.width, centerX: r.left + r.width / 2, top: r.top, bottom: r.bottom };
}`;

const CONTAINER_CONTENT = `function containerContent(el) {
  const cs = getComputedStyle(el);
  const cb = el.getBoundingClientRect();
  const left = cb.left + parseFloat(cs.paddingLeft);
  const right = cb.right - parseFloat(cs.paddingRight);
  return { left, right, width: right - left, centerX: left + (right - left) / 2 };
}`;

const DROPZONE_CENTER_FN = `${BOX_FN}
function dropzoneCenterDelta(drop) {
  const dropCenter = box(drop)?.centerX;
  if (dropCenter == null) return { ok: false, reason: "no drop" };
  const nodes = [
    ...drop.querySelectorAll("p"),
    ...drop.querySelectorAll("label"),
    ...drop.querySelectorAll('[class*="flex"] label'),
  ];
  const seen = new Set();
  const deltas = [];
  for (const el of nodes) {
    if (seen.has(el)) continue;
    seen.add(el);
    if (el.tagName === "P" && !el.textContent?.trim()) continue;
    const b = box(el);
    if (!b || b.width < 1) continue;
    deltas.push({ tag: el.tagName, className: el.className.slice(0, 40), delta: Math.abs(b.centerX - dropCenter), centerX: b.centerX });
  }
  const maxDelta = deltas.length ? Math.max(...deltas.map((d) => d.delta)) : 999;
  return { ok: true, dropCenter, maxDelta, deltas };
}`;

const XML_PDF_MEASURE = `(() => {
  ${CONTAINER_CONTENT}
  ${BOX_FN}
  const container = document.querySelector("header .site-container");
  const h1 = document.querySelector("header h1");
  const lead = document.querySelector("header .pg-lead");
  const drop = document.getElementById("xmlpdf-drop");
  if (!container || !h1 || !lead || !drop) return { ok: false, reason: "missing elements" };
  const containerBox = containerContent(container);
  ${DROPZONE_CENTER_FN}
  const dz = dropzoneCenterDelta(drop);
  return {
    ok: dz.ok,
    reason: dz.reason,
    scrollWidth: document.documentElement.scrollWidth,
    viewport: innerWidth,
    container: containerBox,
    hasSiteReading: !!document.querySelector("header .site-reading"),
    h1: box(h1),
    lead: box(lead),
    h1Lines: h1.getClientRects().length,
    dropCenterDelta: dz.maxDelta,
    dropDeltas: dz.deltas,
  };
})()`;

const A4200_MEASURE = `(() => {
  ${BOX_FN}
  const drop = document.getElementById("a4200-drop");
  if (!drop) return { ok: false, reason: "no a4200-drop" };
  ${DROPZONE_CENTER_FN}
  const dz = dropzoneCenterDelta(drop);
  return {
    ok: dz.ok,
    reason: dz.reason,
    scrollWidth: document.documentElement.scrollWidth,
    viewport: innerWidth,
    dropCenterDelta: dz.maxDelta,
    dropDeltas: dz.deltas,
  };
})()`;

const THUMB_MEASURE = (blankId: string) => `(() => {
  ${BOX_FN}
  const row = document.getElementById(${JSON.stringify(blankId)});
  if (!row) return { ok: false, reason: "no row" };
  const img = row.querySelector("img");
  const p = row.querySelector("p");
  if (!img || !p) return { ok: false, reason: "no img or p" };
  const i = box(img);
  const t = box(p);
  const verticalOverlap = t.top < i.bottom - 8 && t.bottom > i.top + 8;
  const beside = t.left >= i.right - 4 || (verticalOverlap && t.left > i.left + 20);
  const stacked = t.top >= i.bottom - 4;
  return {
    ok: true,
    sideBySide: verticalOverlap && !stacked,
    beside,
    imgLeft: i.left,
    imgWidth: i.width,
    imgBottom: i.bottom,
    pLeft: t.left,
    pTop: t.top,
    gapTop: t.top - i.bottom,
  };
})()`;

async function withServer(run: (port: number) => Promise<void>) {
  const types: Record<string, string> = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript" };
  const server = createServer((req, res) => {
    let p = join(DIST, decodeURIComponent((req.url ?? "/").split("?")[0]));
    if (existsSync(p) && statSync(p).isDirectory()) p = join(p, "index.html");
    if (!existsSync(p)) return void res.writeHead(404).end();
    res.writeHead(200, { "content-type": types[extname(p)] ?? "application/octet-stream" }).end(readFileSync(p));
  }).listen(0);
  const port = (server.address() as { port: number }).port;
  try {
    await run(port);
  } finally {
    server.close();
  }
}

test("tool hero and dropzone layout on transformare XML în PDF", { skip: CHROME ? false : "no Chrome" }, async () => {
  const { chromium } = await import("playwright-core");
  await withServer(async (port) => {
    const browser = await chromium.launch({ executablePath: CHROME, headless: true });
    try {
      for (const width of [1280, 390]) {
        const page = await browser.newPage({ viewport: { width, height: 900 } });
        await page.goto(`http://127.0.0.1:${port}/unelte/transformare-xml-in-pdf/`, { waitUntil: "load" });
        const d = await page.evaluate(XML_PDF_MEASURE);
        assert.equal(d.ok, true, d.reason);
        assert.ok(d.scrollWidth <= d.viewport, `horizontal scroll ${d.scrollWidth} > ${d.viewport}`);
        if (width === 1280) {
          assert.equal(d.hasSiteReading, false, "tool hero must not use .site-reading");
          assert.ok(Math.abs(d.h1.left - d.container.left) < 2);
          assert.ok(d.h1.width >= d.container.width - 4);
          assert.ok(Math.abs(d.lead.right - d.container.right) < 4);
          assert.equal(d.h1Lines, 1);
          assert.ok(d.dropCenterDelta <= 1, `xmlpdf dropzone misalignment ${d.dropCenterDelta}px`);
          for (const row of d.dropDeltas) {
            assert.ok(row.delta <= 1, `xmlpdf ${row.tag} delta ${row.delta}px`);
          }
        }
        await page.close();
      }
    } finally {
      await browser.close();
    }
  });
});

test("A4200 dropzone centering on /ghid/verificare-a4200/", { skip: CHROME ? false : "no Chrome" }, async () => {
  const { chromium } = await import("playwright-core");
  await withServer(async (port) => {
    const browser = await chromium.launch({ executablePath: CHROME, headless: true });
    try {
      for (const width of [1280, 390]) {
        const page = await browser.newPage({ viewport: { width, height: 900 } });
        await page.goto(`http://127.0.0.1:${port}/ghid/verificare-a4200/`, { waitUntil: "load" });
        const d = await page.evaluate(A4200_MEASURE);
        assert.equal(d.ok, true, d.reason);
        assert.ok(d.scrollWidth <= d.viewport);
        assert.ok(d.dropCenterDelta <= 1, `a4200 dropzone ${d.dropCenterDelta}px at ${width}px`);
        for (const row of d.dropDeltas) {
          assert.ok(row.delta <= 1, `a4200 ${row.className} delta ${row.delta}px at ${width}px`);
        }
        await page.close();
      }
    } finally {
      await browser.close();
    }
  });
});

const THUMB_PAGES = [
  { path: "/unelte/ordin-de-deplasare/", blankId: "odd-blank" },
  { path: "/unelte/proces-verbal-anulare-bon-fiscal/", blankId: "pv-blank" },
  { path: "/unelte/proces-verbal-predare-primire/", blankId: "pvpp-blank" },
] as const;

test("thumbnail row side-by-side at 1280px", { skip: CHROME ? false : "no Chrome" }, async () => {
  const { chromium } = await import("playwright-core");
  await withServer(async (port) => {
    const browser = await chromium.launch({ executablePath: CHROME, headless: true });
    try {
      const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
      for (const { path, blankId } of THUMB_PAGES) {
        await page.goto(`http://127.0.0.1:${port}${path}`, { waitUntil: "networkidle" });
        await page.waitForFunction((id) => {
          const img = document.getElementById(id)?.querySelector("img");
          return img != null && parseFloat(getComputedStyle(img).width) < 200;
        }, blankId);
        const d = await page.evaluate(THUMB_MEASURE(blankId));
        assert.equal(d.ok, true, `${path}: ${d.reason}`);
        assert.ok(d.sideBySide, `${path}: text stacked below thumbnail (gapTop ${d.gapTop})`);
        const imgRight = d.imgLeft + d.imgWidth;
        assert.ok(d.pLeft >= imgRight - 4, `${path}: paragraph should sit beside thumbnail (${d.pLeft} vs img right ${imgRight})`);
      }
      await page.close();
    } finally {
      await browser.close();
    }
  });
});

test("source: full-width guide/tool layout utilities in global.css", () => {
  const css = readFileSync(join(process.cwd(), "src/styles/global.css"), "utf8");
  assert.doesNotMatch(css, /\[data-guide-toc-root\][\s\S]{0,400}max-width:\s*36em/);
  assert.doesNotMatch(css, /\.pg-lead\s*\{[^}]*max-width:\s*44rem/);
  assert.doesNotMatch(css, /\.site-reading\s*\{/);
  assert.match(
    css,
    /data-guide-sidebar=(?:"false"|false)[\s\S]{0,600}max-width:\s*50rem/,
  );
  assert.match(css, /\.ut-dropzone[\s\S]*text-align:\s*center/s);
  assert.match(css, /\.ut-blank-preview/s);
  assert.match(css, /\.a4200-checker/);
});