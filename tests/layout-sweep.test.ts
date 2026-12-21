// Layout regression across every built route: header alignment, heading scale, prose spacing,
// hero full width, TOC grid geometry, and conditional body measure (50rem without sidebar, full width with sidebar).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative } from "node:path";
import { resolveChromeExecutable } from "../scripts/playwright-chrome.mjs";

const DIST = join(process.cwd(), "dist");
const CHROME = resolveChromeExecutable();
const OWN_SHELL = new Set(["/404.html", "/c/", "/p/", "/r/", "/confirmare/", "/dezabonare/", "/demo/"]);

function htmlFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? htmlFiles(p) : n.endsWith(".html") ? [p] : [];
  });
}

function astroCssFiles(): string[] {
  const dir = join(DIST, "_astro");
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((n) => n.endsWith(".css"))
    .map((n) => join(dir, n));
}

function requireBuiltCss(): string {
  const files = astroCssFiles();
  assert.ok(files.length > 0, "dist/_astro/*.css missing — run npm run build first");
  assert.ok(
    files.some((f) => statSync(f).size > 100),
    "dist/_astro/*.css is empty or too small — run npm run build first",
  );
  return files.map((f) => readFileSync(f, "utf8")).join("\n");
}

function routesFromDist(): string[] {
  return htmlFiles(DIST).map((f) => "/" + relative(DIST, f).replace(/index\.html$/, ""));
}

test("built CSS: no legacy 36em cap on [data-guide-toc-root] prose", () => {
  const joined = requireBuiltCss();
  assert.doesNotMatch(
    joined,
    /\[data-guide-toc-root\][\s\S]{0,400}max-width:\s*36em/,
    "remove 36em max-width on guide-toc-root prose",
  );
});

test("built CSS: .pg-lead has no 44rem max-width cap", () => {
  const joined = requireBuiltCss();
  assert.doesNotMatch(joined, /\.pg-lead\s*\{[^}]*max-width:\s*44rem/, ".pg-lead must not cap at 44rem");
});

test("built CSS: .pg-h1 does not use text-wrap balance", () => {
  const joined = requireBuiltCss();
  assert.doesNotMatch(joined, /\.pg-h1\s*\{[^}]*text-wrap:\s*balance/, ".pg-h1 must not use text-wrap: balance");
});

test("built CSS: no .site-reading class (removed)", () => {
  const joined = requireBuiltCss();
  assert.doesNotMatch(joined, /\.site-reading\s*\{/, "built CSS must not define .site-reading");
});

test("built CSS: non-TOC pages cap prose at 50rem", () => {
  const joined = requireBuiltCss();
  assert.match(
    joined,
    /data-guide-sidebar=(?:"false"|false)[\s\S]{0,400}max-width:\s*50rem/,
    "expected 50rem cap when data-guide-sidebar=false",
  );
});

test("source CSS: Tailwind bordered/rounded cards exempt from 50rem cap", () => {
  const css = readFileSync(join(process.cwd(), "src/styles/global.css"), "utf8");
  assert.match(
    css,
    /:where\(\.ut-card,\s*\.pg-box,\s*table,\s*\[class\*="border"\]\[class\*="rounded"\]\)/,
  );
});

test("built CSS: guide grid uses 1fr + 300px (no 48rem column)", () => {
  const joined = requireBuiltCss();
  assert.doesNotMatch(joined, /guide-layout--reading/);
  assert.doesNotMatch(
    joined,
    /\.guide-layout[\s\S]{0,300}minmax\(0,\s*48rem\)/,
    "guide layout must not pin main at 48rem",
  );
  assert.match(
    joined,
    /\.guide-layout:not\(\.guide-layout--tool\)[\s\S]{0,200}grid-template-columns:\s*minmax\(0,\s*1fr\)\s*300px/,
    "1024px grid must not apply to tool layout (sidebar hidden until 1200px)",
  );
});

test("no site-hero h1.pg-h1 uses text-balance utility", () => {
  assert.ok(existsSync(DIST), "dist/ missing — run npm run build first");
  for (const f of htmlFiles(DIST)) {
    const html = readFileSync(f, "utf8");
    if (!html.includes("site-hero")) continue;
    const heroChunk = html.match(/<header[^>]*site-hero[\s\S]*?<\/header>/i)?.[0] ?? "";
    if (!heroChunk) continue;
    assert.doesNotMatch(heroChunk, /<h1[^>]*\btext-balance\b[^>]*\bpg-h1\b|<h1[^>]*\bpg-h1\b[^>]*\btext-balance\b/, relative(DIST, f));
  }
});

const AUDIT = `(() => {
  const nav = document.querySelector("nav .site-container");
  const main0 = document.querySelector("main") ?? document.body, h10 = document.querySelector("h1");
  if (!nav || !main0 || !h10) return { scrollWidth: document.documentElement.scrollWidth, viewport: innerWidth, missing: [!nav && "nav", !main0 && "main", !h10 && "h1"].filter(Boolean).join(",") };
  const ns = getComputedStyle(nav), nb = nav.getBoundingClientRect();
  const left = nb.left + parseFloat(ns.paddingLeft), right = nb.right - parseFloat(ns.paddingRight);
  const main = main0;
  const fs = (e) => parseFloat(getComputedStyle(e).fontSize);
  const vis = (sel) => [...main.querySelectorAll(sel)].filter((e) => e.offsetParent && !e.closest("aside"));
  const h1 = document.querySelector("h1");
  let cr = 0;
  for (const e of vis("h2,p,ul,ol,table,section,aside")) cr = Math.max(cr, e.getBoundingClientRect().right);
  for (const e of main.querySelectorAll("aside")) if (e.offsetParent) cr = Math.max(cr, e.getBoundingClientRect().right);
  let tight = 0;
  for (const e of vis(".kb-prose p, .kb-prose ul, .kb-prose ol, .prose-tapselo p, .prose-tapselo ul, .prose-tapselo ol, .guide-page-content p, .guide-page-content ul, .guide-page-content ol")) {
    const n = e.nextElementSibling;
    if (n && /^(P|UL|OL)$/.test(n.tagName) && n.offsetParent && n.getBoundingClientRect().top - e.getBoundingClientRect().bottom < 4) tight++;
  }
  const scrollWidth = document.documentElement.scrollWidth;
  return { scrollWidth, viewport: innerWidth, left, right, h1Left: h1.getBoundingClientRect().left, h1: fs(h1),
    h2: Math.max(0, ...vis("h2").map(fs)), h3: Math.max(0, ...vis("h3").map(fs)), contentRight: cr, tight };
})()`;

const WIDTH_AUDIT = `(() => {
  function containerInner(el) {
    if (!el) return null;
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const pl = parseFloat(cs.paddingLeft) || 0;
    const pr = parseFloat(cs.paddingRight) || 0;
    return { width: r.width - pl - pr, left: r.left + pl, right: r.right - pr };
  }
  function isFlexGridItem(el) {
    const p = el.parentElement;
    if (!p) return false;
    const pcs = getComputedStyle(p);
    return pcs.display === "flex" || pcs.display === "grid" || pcs.display === "inline-flex" || pcs.display === "inline-grid";
  }
  function isBorderedBox(el) {
    const cls = el.getAttribute("class") || "";
    return cls.includes("border") && (cls.includes("rounded-lg") || cls.includes("rounded-xl") || cls.includes("rounded"));
  }
  function isInCallout(el) {
    if (isBorderedBox(el)) return true;
    let n = el.parentElement;
    while (n && n !== document.body) {
      if (isBorderedBox(n)) return true;
      n = n.parentElement;
    }
    return false;
  }
  function isNarrowUiWidget(el) {
    const cls = el.getAttribute("class") || "";
    if (cls.includes("text-xs") && cls.includes("max-w-")) return true;
    if (cls.includes("rounded-full") || cls.includes("badge")) return true;
    return false;
  }
  function isProseTarget(el) {
    if (!el.offsetParent) return false;
    const tag = el.tagName;
    if (!/^(P|UL|OL|DD|BLOCKQUOTE)$/.test(tag)) return false;
    const cls = el.getAttribute("class") || "";
    if (cls.includes("grid") || cls.includes("flex")) return false;
    if (el.closest("table, nav, aside, .site-prose")) return false;
    if (isFlexGridItem(el)) return false;
    if (isInCallout(el)) return false;
    if (isNarrowUiWidget(el)) return false;
    if (el.closest("button")) return false;
    for (let n = el.parentElement; n; n = n.parentElement) {
      if (n.tagName === "A" && (n.getAttribute("class") || "").includes("px-")) return false;
    }
    return true;
  }
  const problems = [];
  const hero = document.querySelector("header.site-hero");
  const heroContainer = hero?.querySelector(".site-container");
  const containerW = containerInner(heroContainer)?.width;
  if (hero && heroContainer && containerW != null) {
    const h1 = hero.querySelector("h1.pg-h1");
    if (h1) {
      const tw = getComputedStyle(h1).textWrap;
      if (tw === "balance") problems.push("hero h1 textWrap=balance");
      const mw = getComputedStyle(h1).maxWidth;
      if (mw !== "none") problems.push("hero h1 maxWidth=" + mw);
      const wrap = h1.parentElement;
      const wrapW = wrap?.getBoundingClientRect().width ?? 0;
      if (wrapW < containerW - 2) problems.push("hero h1 wrapper width " + Math.round(wrapW) + " < container " + Math.round(containerW));
    }
    const lead = hero.querySelector("p.pg-lead");
    if (lead) {
      const mw = getComputedStyle(lead).maxWidth;
      if (mw !== "none") problems.push("hero lead maxWidth=" + mw);
      const lw = lead.getBoundingClientRect().width;
      if (lw < containerW - 2) problems.push("hero lead width " + Math.round(lw) + " < container " + Math.round(containerW));
    }
  }
  const mainContainer = document.querySelector("main .site-container");
  const mainContainerW = containerInner(mainContainer)?.width;
  const layout = document.querySelector(".guide-layout");
  const mainCol = document.querySelector(".guide-layout__main");
  const side = document.querySelector("aside.guide-side");
  if (layout && mainCol && mainContainerW != null) {
    const mb = mainCol.getBoundingClientRect();
    const sideVisible = !!(side && side.offsetParent);
    const isTool = layout.classList.contains("guide-layout--tool");
    if (isTool && !sideVisible && mb.width < mainContainerW - 2) {
      problems.push("tool main width " + Math.round(mb.width) + " < container inner " + Math.round(mainContainerW) + " (hidden sidebar must not reserve column)");
    }
    if (side && sideVisible && mainCol) {
      const sb = side.getBoundingClientRect();
      const gap = sb.left - mb.right;
      if (gap > 64) problems.push("guide grid gap " + Math.round(gap) + "px (aside.left - main.right)");
      if (mb.width < mainContainerW - 300 - 64) {
        problems.push("guide main width " + Math.round(mb.width) + " < expected " + Math.round(mainContainerW - 300 - 64));
      }
    }
  }
  const tocRoot = document.querySelector("[data-guide-toc-root]");
  if (mainCol && tocRoot) {
    const delta = Math.abs(mainCol.getBoundingClientRect().width - tocRoot.getBoundingClientRect().width);
    if (delta > 2) problems.push("toc-root vs main width delta " + Math.round(delta) + "px");
  }
  const sidebarOpen = !!(side && side.offsetParent);
  const sidebarAttr = tocRoot?.getAttribute("data-guide-sidebar");
  const proseFullWidth = sidebarOpen || sidebarAttr === "true";
  let cardBoxesChecked = 0;
  if (tocRoot) {
    for (const el of tocRoot.querySelectorAll("p, ul, ol, dd, blockquote")) {
      if (!isProseTarget(el)) continue;
      const mw = getComputedStyle(el).maxWidth;
      const parent = el.parentElement;
      const parentW = parent ? containerInner(parent)?.width ?? parent.getBoundingClientRect().width : 0;
      const ew = el.getBoundingClientRect().width;
      if (proseFullWidth) {
        if (mw !== "none" && mw !== "100%") problems.push("toc " + el.tagName + " maxWidth=" + mw);
        if (parentW > 0 && ew < parentW - 4) {
          problems.push("toc " + el.tagName + " width " + Math.round(ew) + " < parent " + Math.round(parentW));
        }
      } else if (parentW > 820) {
        if (mw !== "800px" && mw !== "50rem") problems.push("toc " + el.tagName + " expected 50rem cap, maxWidth=" + mw);
        if (ew > 810) {
          problems.push("toc " + el.tagName + " width " + Math.round(ew) + " exceeds 50rem cap");
        }
      }
    }
    function flexGridBetween(el, stop) {
      let n = el.parentElement;
      while (n && n !== stop) {
        const d = getComputedStyle(n).display;
        if (d === "flex" || d === "grid" || d === "inline-flex" || d === "inline-grid") return true;
        n = n.parentElement;
      }
      return false;
    }
    const cardBoxes = new Set();
    for (const b of tocRoot.querySelectorAll(".ut-card, .pg-box, table")) cardBoxes.add(b);
    for (const node of tocRoot.querySelectorAll("div, section, article, li")) {
      if (cardBoxes.has(node) || !node.offsetParent) continue;
      const cls = node.getAttribute("class") || "";
      if (cls.includes("border") && cls.includes("rounded")) cardBoxes.add(node);
    }
    cardBoxesChecked = proseFullWidth ? 0 : cardBoxes.size;
    for (const box of cardBoxes) {
      const inner = containerInner(box);
      if (!inner || inner.width < 200) continue;
      for (const el of box.querySelectorAll("p, ul, ol, dd, blockquote")) {
        if (!el.offsetParent) continue;
        const mw = getComputedStyle(el).maxWidth;
        if (mw === "800px" || mw === "50rem") problems.push("card " + el.tagName + " capped at 50rem");
      }
    }
    for (const el of tocRoot.querySelectorAll("p, ul, ol, dd, blockquote")) {
      if (!el.offsetParent || !isBorderedBox(el)) continue;
      const mw = getComputedStyle(el).maxWidth;
      if (mw !== "none" && mw !== "100%") problems.push("callout " + el.tagName + " maxWidth=" + mw);
      const parent = el.parentElement;
      const parentW = parent ? containerInner(parent)?.width ?? parent.getBoundingClientRect().width : 0;
      const ew = el.getBoundingClientRect().width;
      if (parentW > 0 && ew < parentW - 6) {
        problems.push("callout " + el.tagName + " width " + Math.round(ew) + " < parent " + Math.round(parentW));
      }
    }
  }
  return { problems, cardBoxesChecked };
})()`;

test("every route: layout width sweep (Playwright) across all built pages", { timeout: 600_000 }, async () => {
  assert.ok(existsSync(DIST), "dist/ missing — run npm run build first");
  assert.ok(CHROME, "Chrome not found; set CHROME_PATH for layout geometry checks");
  const routes = routesFromDist();
  assert.ok(routes.length > 0, "no HTML routes in dist/");

  const { chromium } = await import("playwright-core");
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
  const browser = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox"] });
  const problems: string[] = [];
  let swept = 0;
  let totalCardBoxesChecked = 0;
  try {
    for (const width of [1280, 1024, 390]) {
      const page = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 900 } });
      await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
      for (const route of routes) {
        await page.goto(`http://127.0.0.1:${port}${route}`, { waitUntil: "load" });
        swept++;
        const d = await page.evaluate(AUDIT);
        const w = await page.evaluate(WIDTH_AUDIT);
        const at = `${width} ${route}`;
        if (d.scrollWidth > d.viewport) problems.push(`${at}: page is ${d.scrollWidth}px wide (viewport ${d.viewport}px)`);
        if (width === 1280 || width === 1024) {
          totalCardBoxesChecked += w.cardBoxesChecked ?? 0;
          if (w.problems?.length) {
            for (const p of w.problems) problems.push(`${at}: ${p}`);
          }
        }
        if (OWN_SHELL.has(route)) continue;
        if (d.missing) {
          problems.push(`${at}: missing ${d.missing}`);
          continue;
        }
        if (Math.abs(d.h1Left - d.left) > 2) problems.push(`${at}: h1 left ${d.h1Left} vs header ${d.left}`);
        if (d.h2 && d.h2 >= d.h1) problems.push(`${at}: h2 ${d.h2}px >= h1 ${d.h1}px`);
        if (d.h3 && d.h2 && d.h3 >= d.h2) problems.push(`${at}: h3 ${d.h3}px >= h2 ${d.h2}px`);
        if (d.tight) problems.push(`${at}: ${d.tight} unspaced paragraph/list pairs`);
        if (width === 1280 && d.contentRight && d.right - d.contentRight > 40) {
          problems.push(`${at}: content ends ${Math.round(d.right - d.contentRight)}px before the header container`);
        }
      }
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  assert.equal(swept, routes.length * 3, `expected ${routes.length * 3} page loads, got ${swept}`);
  assert.ok(
    totalCardBoxesChecked > 0,
    `expected non-zero Tailwind/.ut-card box audits on non-TOC pages (got ${totalCardBoxesChecked})`,
  );
  assert.deepEqual(problems, []);
});

test("/unelte/verificare-cui/ hero-actions copy is full width at 1280px", { timeout: 60_000 }, async () => {
  assert.ok(CHROME, "Chrome not found");
  const { chromium } = await import("playwright-core");
  const types: Record<string, string> = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript" };
  const server = createServer((req, res) => {
    const pathOnly = decodeURIComponent((req.url ?? "/").split("?").at(0) ?? "/");
    let p = join(DIST, pathOnly);
    if (existsSync(p) && statSync(p).isDirectory()) p = join(p, "index.html");
    res.writeHead(200, { "content-type": types[extname(p)] ?? "application/octet-stream" }).end(readFileSync(p));
  }).listen(0);
  const port = (server.address() as { port: number }).port;
  const browser = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox"] });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
    await page.goto(`http://127.0.0.1:${port}/unelte/verificare-cui/`, { waitUntil: "load" });
    const d = await page.evaluate(() => {
      const hero = document.querySelector("header.site-hero");
      const container = hero?.querySelector(".site-container");
      const p = hero?.querySelector(".mt-6 p.text-sm");
      if (!container || !p) return { ok: false, reason: "missing hero container or actions p" };
      const mw = getComputedStyle(p).maxWidth;
      const cls = p.getAttribute("class") || "";
      const pw = p.getBoundingClientRect().width;
      return { ok: true, maxWidth: mw, className: cls, pWidth: pw };
    });
    assert.equal(d.ok, true, d.reason);
    assert.doesNotMatch(d.className, /max-w-md/, "hero-actions must not use max-w-md");
    assert.equal(d.maxWidth, "none");
    assert.ok(d.pWidth >= 280, "hero-actions paragraph should use available flex width (got " + d.pWidth + "px)");
    await page.close();
  } finally {
    await browser.close();
    server.close();
  }
});