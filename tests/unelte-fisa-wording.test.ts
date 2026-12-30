// Run after `npm run build` — fișă de magazie title/H1/lead/FAQ (TAP-FISA-MODEL).
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  FISA_NORMS_VERBATIM,
  LEGEA_82_ART_25,
  LEGEA_82_HREF,
  OMFP_2634_HREF,
  OMFP_ANEXA_2_HREF,
  OMFP_ANEXA_3_HREF,
} from "../src/lib/kb/fisa-magazie-legal.ts";

const dist = (p: string) => readFileSync(join(process.cwd(), "dist", p, "index.html"), "utf8");
const PAGE = "unelte/fisa-de-magazie";

const META_DESC =
  "Completați fișa de magazie cod 14-3-8, cu stoc calculat automat, print și PDF. Model după OMFP 2.634/2015 și termenul de păstrare conform Legii 82/1991.";

const LEAD_SNIPPET =
  "Completați antetul și mișcările în generator sau descărcați modelul gol în PDF pentru completare manuală.";

const FAQ_EXPECTED = [
  "Ce este fișa de magazie (cod 14-3-8)?",
  "Unde găsesc un model de fișă de magazie?",
  "Trebuie să țin câte o fișă pentru fiecare magazie și produs?",
  "Cât timp se păstrează documentele contabile?",
  "Pot descărca un model gol în PDF?",
  "Pot folosi generatorul fără cont Tapselo?",
  "Cum leg fișa de magazie de NIR?",
  "Stocul se calculează singur?",
];

test("fișă de magazie: title, H1, meta, lead și model gol în hero", () => {
  const html = dist(PAGE);
  assert.match(html, /<title>Fișă de magazie \(cod 14-3-8\) — model PDF \| Tapselo<\/title>/);
  const titleText = html.match(/<title>([^<]+)<\/title>/)?.[1] ?? "";
  assert.ok(titleText.length <= 60, `title prea lung (${titleText.length}): ${titleText}`);
  assert.match(html, /<h1[^>]*>Fișă de magazie \(cod 14-3-8\): model PDF<\/h1>/);
  assert.match(html, new RegExp(`name="description" content="${META_DESC.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`));
  assert.ok(META_DESC.length <= 155);
  assert.ok(html.includes(LEAD_SNIPPET));
  assert.match(html, /id="fm-blank-hero"/);
  assert.match(html, /<link rel="canonical" href="https:\/\/tapselo\.com\/unelte\/fisa-de-magazie\/">/);
  assert.doesNotMatch(html, /Modelul oficial are/i);
  assert.doesNotMatch(html, /Anexa nr\. 4/i);
  assert.doesNotMatch(html, /anexa nr\. 4/i);
  assert.match(html, /Normele din Anexa nr\. 2 prevăd:/);
  assert.match(html, /Este cuprinsă în/);
  assert.match(html, /Pentru păstrarea în arhivă/);
  for (const quote of FISA_NORMS_VERBATIM) {
    assert.ok(html.includes(quote), `lipsește citatul norme: ${quote.slice(0, 40)}…`);
  }
});

test("fișă de magazie: baze legale OMFP Anexele 2–3 și Legea 82 art. 25", () => {
  const html = dist(PAGE);
  assert.ok(html.includes(OMFP_2634_HREF));
  assert.ok(html.includes(OMFP_ANEXA_2_HREF));
  assert.ok(html.includes(OMFP_ANEXA_3_HREF));
  assert.ok(html.includes(LEGEA_82_HREF));
  assert.ok(html.includes(LEGEA_82_ART_25));
  assert.match(
    html,
    /Când predați gestiunea altui gestionar[\s\S]*?procesul-verbal de predare-primire/,
  );
  assert.match(html, /gratuit cât timp e în beta, apoi 79\/129 lei\/lună \+ TVA/);
});

test("llms.txt: intrare fișă de magazie (cod 14-3-8)", () => {
  const txt = readFileSync(join(process.cwd(), "dist", "llms.txt"), "utf8");
  assert.match(
    txt,
    /- \[Fișă de magazie \(cod 14-3-8\)\]\(https:\/\/tapselo\.com\/unelte\/fisa-de-magazie\/\):/,
  );
  assert.doesNotMatch(txt, /Anexa nr\. 4/i);
});

test("fișă de magazie: FAQ vizibil și FAQPage JSON-LD aliniat", () => {
  const html = dist(PAGE);
  for (const q of FAQ_EXPECTED) {
    assert.ok(html.includes(q), `lipsește întrebarea: ${q}`);
  }
  const blocks = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap((m) => {
    const j = JSON.parse(m[1]);
    return Array.isArray(j) ? j : [j];
  });
  const faq = blocks.find((b) => b["@type"] === "FAQPage");
  assert.ok(faq);
  const names = (faq.mainEntity as { name: string }[]).map((e) => e.name);
  assert.deepEqual(names, FAQ_EXPECTED);
  const answers = (faq.mainEntity as { acceptedAnswer: { text: string } }[]).map((e) => e.acceptedAnswer.text);
  assert.match(answers.join("\n"), /Modelul oficial se află în Anexa nr\. 3/);
  assert.doesNotMatch(answers.join("\n"), /legislatie\.just\.ro/);
  assert.doesNotMatch(answers.join("\n"), /https:\/\//);
  assert.doesNotMatch(answers[1], /5 ani/);
  assert.match(answers[3], /5 ani/);
  assert.match(answers[3], /1 iulie/);
  assert.doesNotMatch(answers.join("\n"), /Anexa nr\. 4/i);
  assert.ok(
    answers.some((a) => a.includes("Potrivit Anexei nr. 2 la OMFP nr. 2.634/2015")),
    "FAQ magazie/produs citează Anexa 2 fără URL",
  );
});

test("fișă de magazie: JSON-LD WebApplication cu H1 și cod", () => {
  const html = dist(PAGE);
  const blocks = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap((m) => {
    const j = JSON.parse(m[1]);
    return Array.isArray(j) ? j : [j];
  });
  const app = blocks.find((b) => b["@type"] === "WebApplication");
  assert.equal(app?.name, "Fișă de magazie (cod 14-3-8): model PDF | Tapselo");
  assert.match(app?.description ?? "", /14-3-8/);
  assert.match(app?.description ?? "", /OMFP 2\.634\/2015/);
  assert.match(app?.description ?? "", /Legii 82\/1991/);
  assert.doesNotMatch(app?.description ?? "", /Anexa nr\. 4/i);
  assert.doesNotMatch(app?.description ?? "", /legislatie\.just\.ro/);
});

test("fișă de magazie: generator fără imperativ tu (Completează / Șterge)", () => {
  const html = dist(PAGE);
  const astroDir = join(process.cwd(), "dist/_astro");
  const toolBundle = readdirSync(astroDir).find((f) => f.startsWith("FisaMagazieTool.") && f.endsWith(".js"));
  assert.ok(toolBundle, "lipsește bundle-ul FisaMagazieTool din dist/_astro");
  const toolJs = readFileSync(join(astroDir, toolBundle), "utf8");
  const source = `${html}\n${toolJs}`;
  assert.doesNotMatch(source, /Completează /);
  assert.doesNotMatch(source, />Șterge</);
  assert.doesNotMatch(toolJs, /textContent\s*=\s*["']Șterge["']/);
  assert.match(toolJs, /Ștergeți/);
});

test("fișă de magazie: sitemap lastmod pinned", () => {
  const sitemap = readFileSync(join(process.cwd(), "dist/sitemap-0.xml"), "utf8");
  assert.match(
    sitemap,
    /<loc>https:\/\/tapselo\.com\/unelte\/fisa-de-magazie\/<\/loc>\s*<lastmod>2026-12-30/,
  );
});