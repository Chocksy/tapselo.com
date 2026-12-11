// Resurse mega-menu: three columns must stay inside the white dropdown card (no horizontal page scroll).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join } from "node:path";

const DIST = join(process.cwd(), "dist");
const CHROME = process.env.CHROME_PATH ?? "/usr/bin/google-chrome";

const MEASURE = `(() => {
  const rect = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
  };
  const bg = document.querySelector(".sb-bg");
  const pa = document.querySelector(".sb-p-re.on");
  if (!bg || !pa) return { open: false };
  const ghiduri = pa.children[1];
  const maiMult = pa.querySelector(".sb-side");
  return {
    open: true,
    dropdownCard: rect(bg),
    ghiduriCol: rect(ghiduri),
    maiMultCol: rect(maiMult),
    scrollWidth: document.documentElement.scrollWidth,
    viewportWidth: window.innerWidth,
  };
})()`;

const MOBILE_RESURSE = `(() => {
  const mm = document.getElementById("sb-mm");
  const open = mm && !mm.hidden && mm.querySelector("details[data-mm-re][open]");
  return {
    open: !!open,
    scrollWidth: document.documentElement.scrollWidth,
    viewportWidth: window.innerWidth,
  };
})()`;

function staticServer() {
  const types: Record<string, string> = {
    ".html": "text/html",
    ".js": "text/javascript",
    ".css": "text/css",
    ".svg": "image/svg+xml",
    ".woff2": "font/woff2",
  };
  return createServer((req, res) => {
    let p = join(DIST, decodeURIComponent((req.url ?? "/").split("?")[0]));
    if (existsSync(p) && statSync(p).isDirectory()) p = join(p, "index.html");
    if (!existsSync(p)) return void res.writeHead(404).end();
    res.writeHead(200, { "content-type": types[extname(p)] ?? "application/octet-stream" }).end(readFileSync(p));
  }).listen(0);
}

async function openResurseDesktop(page: import("playwright-core").Page) {
  await page.locator('button.sb-t[data-p="re"]').hover();
  await page.waitForTimeout(350);
  await page.waitForFunction(() => document.querySelector(".sb-p-re.on"));
}

function assertDesktopLayout(d: NonNullable<Awaited<ReturnType<typeof measureDesktop>>>, label: string) {
  assert.equal(d.open, true, `${label}: Resurse panel not open`);
  const card = d.dropdownCard!;
  const gh = d.ghiduriCol!;
  const mm = d.maiMultCol!;
  assert.ok(card.left >= 0, `${label}: dropdown left ${card.left}`);
  assert.ok(card.right <= d.viewportWidth, `${label}: dropdown right ${card.right} > viewport ${d.viewportWidth}`);
  assert.ok(mm.right <= card.right + 0.5, `${label}: Mai mult right ${mm.right} > card ${card.right}`);
  assert.ok(gh.right <= mm.left + 0.5, `${label}: Ghiduri right ${gh.right} > Mai mult left ${mm.left}`);
  assert.ok(d.scrollWidth <= d.viewportWidth, `${label}: page scrollWidth ${d.scrollWidth}`);
}

async function measureDesktop(page: import("playwright-core").Page) {
  return page.evaluate(MEASURE) as Promise<{
    open: boolean;
    dropdownCard?: { left: number; right: number };
    ghiduriCol?: { right: number };
    maiMultCol?: { right: number; left: number };
    scrollWidth: number;
    viewportWidth: number;
  }>;
}

test(
  "Resurse mega-menu columns stay inside the dropdown card",
  { timeout: 120_000, skip: !existsSync(CHROME) && "no Chrome" },
  async () => {
    assert.ok(existsSync(join(DIST, "index.html")), "run npm run build first");
    const { chromium } = await import("playwright-core");
    const server = staticServer();
    const port = (server.address() as { port: number }).port;
    const browser = await chromium.launch({ executablePath: CHROME });
  try {
    for (const width of [1440, 1280, 1100]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
      await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "load" });
      await openResurseDesktop(page);
      const d = await measureDesktop(page);
      assertDesktopLayout(d, `${width}px`);
      await page.close();
    }
    // Below 1100px the marketing nav uses the phone drawer (breakpoint 1099.98px).
    const page = await browser.newPage({ viewport: { width: 1024, height: 768 } });
    await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "load" });
    await page.locator("[data-mm-open]").click();
    await page.locator("details[data-mm-re] summary").click();
    const mobile = await page.evaluate(MOBILE_RESURSE);
    assert.equal(mobile.open, true, "1024px: Resurse accordion should be open");
    assert.ok(mobile.scrollWidth <= mobile.viewportWidth, `1024px mobile scrollWidth ${mobile.scrollWidth}`);
    await page.close();
    const m390 = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await m390.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
    await m390.goto(`http://127.0.0.1:${port}/`, { waitUntil: "load" });
    await m390.locator("[data-mm-open]").click();
    await m390.locator("details[data-mm-re] summary").click();
    const m = await m390.evaluate(MOBILE_RESURSE);
    assert.equal(m.open, true);
    assert.ok(m.scrollWidth <= 390, `390px scrollWidth ${m.scrollWidth}`);
    await m390.close();
  } finally {
    await browser.close();
    server.close();
  }
  },
);