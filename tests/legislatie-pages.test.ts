// Run after `npm run build`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const DIST = join(process.cwd(), "dist");
const DATA = join(process.cwd(), "src/data/legislatie");
const SITEMAP = join(DIST, "sitemap-0.xml");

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

const summary = JSON.parse(readFileSync(join(DATA, "summary.json"), "utf8")) as {
  disclaimer: string;
};
const findingsBundle = JSON.parse(readFileSync(join(DATA, "findings.json"), "utf8")) as {
  findings: {
    id: string;
    source_act: string;
    source_unit: string;
    source_unit_id: string | null;
    is_historical_or_transitional: boolean;
  }[];
  anaf_form_issues: { form: string; url: string }[];
};
const DISCLAIMER_RO = summary.disclaimer;

const ROUTES = ["/legislatie/", ...LEGISLATIE_SLUGS.map((s) => `/legislatie/${s}/`)];

const FORBIDDEN = /\b(Datecs|PFA\b|datecs)/i;

function htmlPath(route: string): string {
  const rel = route === "/" ? "index.html" : `${route.replace(/^\//, "").replace(/\/$/, "")}/index.html`;
  return join(DIST, rel);
}

function readPage(route: string): string {
  return readFileSync(htmlPath(route), "utf8");
}

function meta(html: string, name: string): string | null {
  const re = new RegExp(`<meta name="${name}" content="([^"]*)"`, "i");
  return re.exec(html)?.[1] ?? null;
}

function titleText(html: string): string {
  return html.match(/<title>([^<]*)<\/title>/i)?.[1] ?? "";
}

test("legislatie: toate rutele există în dist și în sitemap", () => {
  const sitemap = readFileSync(SITEMAP, "utf8");
  for (const route of ROUTES) {
    readPage(route);
    const loc = `https://tapselo.com${route}`;
    assert.match(sitemap, new RegExp(`<loc>${loc.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}</loc>`));
  }
});

for (const route of ROUTES) {
  test(`legislatie SEO ${route}: title ≤ 60, description ≤ 155, disclaimer`, () => {
    const html = readPage(route);
    const title = titleText(html);
    const desc = meta(html, "description");
    assert.ok(title.length > 0 && title.length <= 60, `title len ${title.length}: ${title}`);
    assert.ok(desc && desc.length <= 155, `desc len ${desc?.length}: ${desc}`);
    assert.ok(html.includes(DISCLAIMER_RO), "missing Romanian disclaimer from summary.json");
  });
}

test("legislatie: amendment_note_count în UI, fără amendment_notes_count expus", () => {
  const index = readPage("/legislatie/");
  assert.match(index, /data-amendment-note-count="/);
  assert.doesNotMatch(index, /amendment_notes_count/);
  const hg = readPage("/legislatie/hg-1-2016/");
  assert.match(hg, /data-amendment-note-count="/);
  assert.doesNotMatch(hg, /\bamendment_notes_count\b/);
});

test("hg-1-2016: dom_id unic în date și în HTML randat", () => {
  const unitsFile = JSON.parse(readFileSync(join(DATA, "units/hg-1-2016.json"), "utf8")) as {
    units: { dom_id: string }[];
  };
  const domIds = unitsFile.units.map((u) => u.dom_id);
  assert.equal(domIds.length, new Set(domIds).size, "duplicate dom_id in units bundle");
  const html = readPage("/legislatie/hg-1-2016/");
  for (const id of domIds.slice(0, 50)) {
    const count = html.split(`id="${id}"`).length - 1;
    assert.ok(count <= 1, `duplicate HTML id ${id}: ${count}`);
  }
});

test("findings: source_unit_id null nu generează href spurious în pagini act", () => {
  const nullFindings = findingsBundle.findings.filter((f) => f.source_unit_id === null);
  assert.ok(nullFindings.length >= 6, "expected ambiguous Norme findings with null source_unit_id");
  for (const f of nullFindings.filter((x) => !x.is_historical_or_transitional)) {
    const html = readPage(`/legislatie/${f.source_act}/`);
    assert.ok(html.includes(f.source_unit), `missing source_unit text for ${f.id}`);
    assert.doesNotMatch(
      html,
      new RegExp(`href="#[^"]*">${f.source_unit.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}</a>`),
      `unexpected anchor for null source_unit_id on ${f.id}`,
    );
  }
});

test("legislatie index: toate cele 3 anaf_form_issues în payload și tab ANAF", () => {
  const html = readPage("/legislatie/");
  assert.equal(findingsBundle.anaf_form_issues.length, 3);
  for (const issue of findingsBundle.anaf_form_issues) {
    assert.match(html, new RegExp(issue.form));
    assert.match(html, new RegExp(issue.url.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }
});

test("legislatie index: tab copy și scripturi client împachetate de Vite", () => {
  const html = readPage("/legislatie/");
  assert.match(html, /Constatări de coerență \(49\)/);
  assert.doesNotMatch(html, /Constatare igienă text/);
  assert.doesNotMatch(html, /scripts\/legislatie\/[^"']+\.ts/);
  assert.match(html, /\/_astro\/[^"']+\.js/);
  assert.doesNotMatch(html, /\(amendment_note_count\)/);
});

test("legislatie: fără șiruri interzise (Datecs, PFA) în main", () => {
  for (const route of ROUTES) {
    const html = readPage(route);
    const main = html.match(/<main[\s\S]*?<\/main>/i)?.[0] ?? html;
    assert.doesNotMatch(main, FORBIDDEN, `forbidden string on ${route}`);
  }
});

test("legislatie dist: fără note interne sau câmpuri amendment_count în HTML", () => {
  for (const route of ROUTES) {
    const html = readPage(route);
    assert.doesNotMatch(html, /Phase 0 report/, route);
    assert.doesNotMatch(html, /Generic per-act check/, route);
    assert.doesNotMatch(html, /"amendment_count"/, route);
  }
});

test("legislatie act pages: titluri SEO fără slug brut", () => {
  for (const slug of ["hg-1-2016", "legea-207-2015", "oug-28-1999"] as const) {
    const html = readPage(`/legislatie/${slug}/`);
    const title = titleText(html);
    const desc = meta(html, "description");
    assert.ok(title.length <= 60, title);
    assert.ok(desc && desc.length <= 155, desc);
    assert.doesNotMatch(title, new RegExp(`^${slug}`));
    assert.doesNotMatch(desc ?? "", new RegExp(`^${slug}`));
  }
});