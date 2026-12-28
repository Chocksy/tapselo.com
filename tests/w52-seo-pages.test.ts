// Run after `npm run build`. W52 brief: EAN section, brutărie guide, barcode mobile overflow.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { resolveChromeExecutable } from "../scripts/playwright-chrome.mjs";

const DIST = join(process.cwd(), "dist");
const CHROME = resolveChromeExecutable();

const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"');

async function load(relative: string) {
  return readFile(join(DIST, relative), "utf8");
}

test("verificare-cod-de-bare: W52 EAN section before Ghiduri utile", async () => {
  const html = await load("unelte/verificare-cod-de-bare/index.html");
  const main = /<main[\s\S]*?<\/main>/.exec(html)?.[0] ?? "";
  assert.match(main, /class="site-prose kb-prose"/);
  assert.match(main, /Verificare cod EAN-13 și EAN-8: prefix 594/);
  assert.match(main, /Unealta de mai sus verifică <strong>coduri EAN-13 de 13 cifre<\/strong>/);
  assert.match(main, /mt-6 overflow-x-auto/);
  assert.match(main, /<th scope="col">Tip cod EAN<\/th>/);
  assert.match(main, /<a href="\/program-gestiune-magazin\/">program de gestiune magazin<\/a>/);
  const toolPos = main.indexOf('id="bc-form"');
  const eanPos = main.indexOf("Verificare cod EAN-13 și EAN-8");
  const relatedPos = main.indexOf('id="related-title"');
  assert.ok(toolPos >= 0 && eanPos > toolPos && relatedPos > eanPos, "tool → EAN section → Ghiduri utile");
  assert.equal(
    decode(/<title>([^<]*)<\/title>/.exec(html)![1]),
    "Verificare cod de bare (EAN) – caută produs online | Gratuit",
  );
});

test("deschide-brutarie-patiserie: title, H1, Pe scurt and question H2s", async () => {
  const html = await load("ghid/deschide-brutarie-patiserie/index.html");
  assert.equal(
    decode(/<title>([^<]*)<\/title>/.exec(html)![1]),
    "Cum deschizi o brutărie sau patiserie: pași, CAEN | Tapselo",
  );
  const h1 = decode(/<h1[^>]*class="pg-h1"[^>]*>([\s\S]*?)<\/h1>/.exec(html)![1].replace(/<[^>]+>/g, "").trim());
  assert.equal(h1, "Cum deschizi o brutărie sau patiserie");
  const main = /<main[\s\S]*?<\/main>/.exec(html)?.[0] ?? "";
  assert.match(main, /Pe scurt: cum deschizi o brutărie sau patiserie în România/);
  assert.match(main, /documentul se emite în cel mult 30 de zile/);
  assert.match(main, /Ce coduri CAEN Rev\.3 îți trebuie pentru o brutărie sau patiserie\?/);
  assert.match(main, /Care sunt pașii pentru deschiderea unei brutării sau patiserii\?/);
  assert.match(main, /Ce program de casă de marcat și gestiune folosești într-o brutărie\?/);
  const posIdx = main.indexOf("Ce program de casă de marcat și gestiune");
  const docIdx = main.indexOf("Documente de păstrat");
  assert.ok(posIdx > 0 && docIdx > posIdx, "POS H2 before Documente de păstrat");
});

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

test("verificare-cod-de-bare: no horizontal page overflow at 320px and 390px", { skip: CHROME ? false : "no Chrome" }, async () => {
  const { chromium } = await import("playwright-core");
  await withServer(async (port) => {
    const browser = await chromium.launch({ executablePath: CHROME, headless: true });
    try {
      for (const width of [320, 390]) {
        const page = await browser.newPage({ viewport: { width, height: 844 } });
        await page.goto(`http://127.0.0.1:${port}/unelte/verificare-cod-de-bare/`, { waitUntil: "load" });
        const d = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          viewport: window.innerWidth,
        }));
        assert.ok(
          d.scrollWidth <= d.viewport,
          `horizontal overflow ${d.scrollWidth}px > ${d.viewport}px at ${width}px`,
        );
        await page.close();
      }
    } finally {
      await browser.close();
    }
  });
});