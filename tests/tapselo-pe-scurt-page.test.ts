// Run after `npm run build`. /tapselo-pe-scurt/ fact page (TAP-PE-SCURT).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, relative } from "node:path";
import { resolveChromeExecutable } from "../scripts/playwright-chrome.mjs";
import { TAPS_PRICE_CANON } from "../src/data/tapselo-product-copy.ts";

const PATH = "https://tapselo.com/tapselo-pe-scurt/";
const file = join(process.cwd(), "dist/tapselo-pe-scurt/index.html");
const adminFile = join(process.cwd(), "dist/admin/index.html");
const TITLE = "Tapselo pe scurt: ce este și cum funcționează";
const META =
  "Ce este Tapselo, pentru cine este, pe ce dispozitive și cu ce echipamente funcționează, ce integrări are și cât costă.";
const CHROME = resolveChromeExecutable();

const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
const text = (html: string) =>
  decode(html.replace(/<script\b[\s\S]*?<\/script>/gi, "").replace(/<style\b[\s\S]*?<\/style>/gi, "").replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();

async function page() {
  const html = await readFile(file, "utf8");
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  const article = /<article[^>]*data-tapselo-pe-scurt[^>]*>([\s\S]*?)<\/article>/.exec(html)?.[1] ?? "";
  return { html, blocks, article };
}

test("title, meta, canonical, H1, indexable", async () => {
  const { html } = await page();
  assert.match(html, new RegExp(`<title>${TITLE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}</title>`));
  assert.ok(TITLE.length <= 60, `title length ${TITLE.length}`);
  const esc = META.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  assert.match(html, new RegExp(`<meta name="description" content="${esc.replace(/[+]/g, "\\+")}"`));
  assert.ok(META.length <= 155);
  assert.match(html, new RegExp(`<link rel="canonical" href="${PATH.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`));
  assert.match(html, /<h1[^>]*>Tapselo pe scurt<\/h1>/);
  assert.doesNotMatch(html, /name="robots" content="noindex"/);
});

test("sitemap lists page with lastmod", async () => {
  const sitemap = await readFile(join(process.cwd(), "dist/sitemap-0.xml"), "utf8");
  assert.match(sitemap, new RegExp(`<loc>${PATH}</loc>\\s*<lastmod>2026-12-29`));
});

test("llms.txt lists page without price amounts", async () => {
  const llms = await readFile(join(process.cwd(), "dist/llms.txt"), "utf8");
  const line = llms.split("\n").find((l) => l.includes("/tapselo-pe-scurt/"));
  assert.ok(line, "missing tapselo-pe-scurt in llms.txt");
  assert.doesNotMatch(line!, /\d|lei|preț/i);
});

test("price canon on page", async () => {
  const { article } = await page();
  assert.ok(text(article).includes(TAPS_PRICE_CANON));
});

test("binding copy: no e-Factura row, Stripe, device brands, em dash, cedilla", async () => {
  const { article } = await page();
  const t = text(article);
  assert.ok(!/e-Factura|e-factura/i.test(t));
  assert.ok(!t.includes("Stripe"));
  for (const w of ["Datecs", "Dibal", "testat pe"]) assert.ok(!t.includes(w), `forbidden: ${w}`);
  assert.ok(!article.includes("—") && !article.includes("&mdash;"));
  assert.ok(!/[şţŞŢ]/.test(t));
  assert.ok(t.includes("în curând"), "bakery/bar layouts marked în curând");
});

test("Pornire row: consistent tu-form", async () => {
  const { article } = await page();
  const t = text(article);
  assert.ok(t.includes("Pornești"));
  assert.ok(t.includes("Poți încerca"));
  for (const formal of ["Porniți", "Puteți"]) assert.ok(!t.includes(formal), `formal found: ${formal}`);
  assert.doesNotMatch(t.replace(/Poți încerca/g, ""), /\b(puteți|porniți|activați|începeți)\b/i);
});

test("Integrări row label and equipment copy", async () => {
  const { article } = await page();
  assert.match(article, /<th scope="row"[^>]*>Integrări<\/th>/);
  assert.doesNotMatch(article, /Alte integrări/);
  assert.ok(text(article).includes("Echipamentele compatibile sunt pe"));
  assert.match(article, /href="\/#echipamente"/);
});

function htmlFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? htmlFiles(p) : n.endsWith(".html") ? [p] : [];
  });
}

const PE_SCURT_HREF = /href="(?:https:\/\/tapselo\.com)?\/tapselo-pe-scurt\/?"/g;

test("only /admin/ links to /tapselo-pe-scurt/ site-wide (one href)", async () => {
  const dist = join(process.cwd(), "dist");
  const inbound: string[] = [];
  for (const f of htmlFiles(dist)) {
    const route = "/" + relative(dist, f).replace(/index\.html$/, "");
    const html = readFileSync(f, "utf8");
    const main = html.replace(/<link rel="canonical" href="[^"]*tapselo-pe-scurt[^"]*"/g, "");
    const matches = [...main.matchAll(PE_SCURT_HREF)];
    if (matches.length === 0) continue;
    if (route.replace(/\/$/, "") === "/tapselo-pe-scurt") continue;
    inbound.push(route);
  }
  assert.deepEqual(inbound.sort(), ["/admin/"]);
  const admin = readFileSync(adminFile, "utf8");
  assert.equal([...admin.matchAll(PE_SCURT_HREF)].length, 1);
});

test("JSON-LD: WebApplication with canon offer and BreadcrumbList", async () => {
  const { blocks } = await page();
  const types = blocks.map((b) => b["@type"]).sort();
  assert.deepEqual(types, ["BreadcrumbList", "WebApplication"]);
  const app = blocks.find((b) => b["@type"] === "WebApplication");
  assert.equal(app.offers.description, TAPS_PRICE_CANON);
});

async function withServer(run: (port: number) => Promise<void>) {
  const dist = join(process.cwd(), "dist");
  const types: Record<string, string> = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript" };
  const server = createServer((req, res) => {
    let p = join(dist, decodeURIComponent((req.url ?? "/").split("?")[0]));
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

test("no horizontal page overflow at 320px and 390px", { skip: CHROME ? false : "no Chrome" }, async () => {
  const { chromium } = await import("playwright-core");
  await withServer(async (port) => {
    const browser = await chromium.launch({ executablePath: CHROME, headless: true });
    try {
      for (const width of [320, 390]) {
        const p = await browser.newPage({ viewport: { width, height: 844 } });
        await p.goto(`http://127.0.0.1:${port}/tapselo-pe-scurt/`, { waitUntil: "load" });
        const d = await p.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          viewport: window.innerWidth,
        }));
        assert.ok(d.scrollWidth <= d.viewport, `overflow ${d.scrollWidth} > ${d.viewport} at ${width}px`);
        await p.close();
      }
    } finally {
      await browser.close();
    }
  });
});