// Run after `npm run build`. TAP-W53-M3: erori DUKIntegrator A4200 answer-first table.
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseArticlesFile } from "../src/lib/articles/schema.ts";
import { resolveChromeExecutable } from "../scripts/playwright-chrome.mjs";

const ROOT = process.cwd();
const DIST = join(ROOT, "dist");

const MSG_ZILE =
  "Numarul de zile fiscale declarate (@0@) este diferit de numarul de fisiere de tip zi fiscala gasite (@1@)";
const MSG_MULTI =
  "eroare regula: R_MULTI_A4200: Exista deja o declaratie A4200 in curs de prelucrare pentru aceasta perioada si cu acelasi nume de fisier (Perioada_raportare.p7b-semnat.pdf)";
const MSG_XML = "Eroare extragere XML din fisierul:";

const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"');

async function loadDist(relative: string) {
  return readFile(join(DIST, relative), "utf8");
}

test("erori-dukintegrator: seoTitle length, document title, H1 and meta description", async () => {
  const articles = parseArticlesFile(JSON.parse(readFileSync(join(ROOT, "src/lib/kb/articles.json"), "utf8")));
  const article = articles.find((a) => a.slug === "erori-dukintegrator");
  assert.ok(article);
  assert.equal(article!.seoTitle, "Erori DUKIntegrator A4200: cauze și soluții pas cu pas");
  assert.ok((article!.seoTitle?.length ?? 0) <= 60);

  const html = await loadDist("ghid/articole/erori-dukintegrator/index.html");
  const title = decode(/<title>([^<]*)<\/title>/.exec(html)![1]);
  assert.equal(title, "Erori DUKIntegrator A4200: cauze și soluții pas cu pas | Ghid Tapselo");
  const h1 = decode(/<h1[^>]*class="pg-h1"[^>]*>([\s\S]*?)<\/h1>/.exec(html)![1].replace(/<[^>]+>/g, "").trim());
  assert.equal(h1, "Erori DUKIntegrator la A4200");
  const desc = decode(/<meta name="description" content="([^"]*)"/.exec(html)![1]);
  assert.equal(
    desc,
    "Mesaje frecvente din DUKIntegrator la validarea A4200: folder greșit, număr de zile, fișier străin, semnătură sau nume PDF duplicat — și cum le rezolvi.",
  );
});

test("erori-dukintegrator: answer-first H2, anchor and validation table rows", async () => {
  const html = await loadDist("ghid/articole/erori-dukintegrator/index.html");
  const main = /<main[\s\S]*?<\/main>/.exec(html)?.[0] ?? "";
  assert.match(main, /id="erori-a4200"/);
  assert.match(main, /Erori DUKIntegrator la A4200: ce înseamnă și cum le rezolvați/);
  assert.doesNotMatch(main, /cum le rezolvi[^aă]/);
  assert.match(main, /validarea și depunerea A4200/);
  assert.match(main, /În mesajul real, @0@ și @1@ sunt înlocuite cu numere/);
  assert.match(main, /Apare în recipisă, după depunere/);
  assert.match(main, /mt-6 overflow-x-auto/);
  assert.match(main, /kb-table-erori-a4200/);
  assert.match(main, /<table class="kb-table kb-table-erori-a4200">/);
  assert.ok(main.includes(MSG_ZILE), "full R1.1 message quoted");
  assert.ok(main.includes(MSG_MULTI), "full R_MULTI_A4200 message quoted");
  assert.ok(main.includes(MSG_XML), "full extragere XML message quoted");
  assert.match(main, /Declaratii_R\/4200\.html/);
  assert.match(main, /InstructiuniDepunereA4200_20190114\.pdf/);

  const h2Pos = main.indexOf('id="erori-a4200"');
  const beforePos = main.indexOf("Înainte de DUKIntegrator");
  const introPos = main.indexOf("DUKIntegrator rulează validatorul oficial");
  assert.ok(introPos >= 0 && h2Pos > introPos && beforePos > h2Pos, "answer table between intro and checklist");
  const lead = decode(/<p class="pg-lead"[^>]*>([\s\S]*?)<\/p>/.exec(html)?.[1] ?? "");
  assert.equal(
    lead.replace(/<[^>]+>/g, "").trim(),
    "Mesaje frecvente din DUKIntegrator la validarea A4200: folder greșit, număr de zile, fișier străin, semnătură sau nume PDF duplicat — și cum le rezolvi.",
  );
});

test("erori-dukintegrator: no cedilla diacritics in new table section", async () => {
  const html = await loadDist("ghid/articole/erori-dukintegrator/index.html");
  const main = /<main[\s\S]*?<\/main>/.exec(html)?.[0] ?? "";
  const start = main.indexOf('id="erori-a4200"');
  const end = main.indexOf("Înainte de DUKIntegrator");
  const section = start >= 0 && end > start ? main.slice(start, end) : main;
  assert.doesNotMatch(section, /[şţŞŢ]/);
});

test("erori-dukintegrator: no horizontal page overflow at 320px and 390px", { skip: resolveChromeExecutable() ? false : "no Chrome" }, async () => {
  const { chromium } = await import("playwright-core");
  const chrome = resolveChromeExecutable()!;
  const types: Record<string, string> = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript" };
  const server = createServer((req, res) => {
    let p = join(DIST, decodeURIComponent((req.url ?? "/").split("?")[0]));
    if (existsSync(p) && statSync(p).isDirectory()) p = join(p, "index.html");
    if (!existsSync(p)) return void res.writeHead(404).end();
    res.writeHead(200, { "content-type": types[join(p).slice(p.lastIndexOf("."))] ?? "application/octet-stream" }).end(
      readFileSync(p),
    );
  }).listen(0);
  const port = (server.address() as { port: number }).port;
  const url = `http://127.0.0.1:${port}/ghid/articole/erori-dukintegrator/`;
  const browser = await chromium.launch({ executablePath: chrome, headless: true });
  try {
    for (const width of [320, 390]) {
      const page = await browser.newPage({ viewport: { width, height: 844 } });
      await page.goto(url, { waitUntil: "networkidle" });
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
    server.close();
  }
});