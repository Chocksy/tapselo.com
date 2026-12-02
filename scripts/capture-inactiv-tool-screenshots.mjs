import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

const out = "/opt/cursor/artifacts/inactiv-tool-nov-2026";
const base = "http://127.0.0.1:4321";
const inactiveFixture = JSON.parse(
  readFileSync("tests/fixtures/anaf-v9-inactive-sample.json", "utf8"),
);
const inactiveRow = inactiveFixture.found[0];
const inactiveCompany = {
  cui: "10000008",
  name: inactiveRow.date_generale.denumire,
  address: inactiveRow.date_generale.adresa,
  registration_number: inactiveRow.date_generale.nrRegCom,
  caen: inactiveRow.date_generale.cod_CAEN,
  status: inactiveRow.date_generale.stare_inregistrare,
  vat_payer: true,
  vat_on_cash: false,
  split_vat: false,
  inactive: true,
  inactive_since: "2024-06-15",
  inactive_reactivated_on: null,
  inactive_published_on: "2024-06-20",
  deregistered_on: null,
  vat_on_cash_since: null,
  vat_on_cash_until: null,
  vat_on_cash_published: null,
  efactura_registry: false,
  efactura_since: null,
  date: inactiveRow.date_generale.data,
};

await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true });

async function shot(pagePath, prefix, opts = {}) {
  for (const width of [1280, 390]) {
    const page = await browser.newPage({ viewport: { width, height: width === 390 ? 1200 : 900 } });
    if (opts.mockApi) {
      await page.route("**/api/anaf/cui/**", async (route) => {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(opts.mockApi),
        });
      });
    }
    await page.goto(`${base}${pagePath}`, { waitUntil: "networkidle" });
    await page.screenshot({
      path: join(out, `${prefix}-${width}px-form.png`),
      fullPage: true,
    });
    if (opts.inputId && opts.submitId && opts.resultsId) {
      await page.fill(`#${opts.inputId}`, opts.cui ?? "14399840");
      await page.click(`#${opts.submitId}`);
      await page.waitForSelector(`#${opts.resultsId}:not(.hidden)`, { timeout: 8000 });
      await page.screenshot({
        path: join(out, `${prefix}-${width}px-results.png`),
        fullPage: true,
      });
    }
    await page.close();
  }
}

await shot("/unelte/verificare-firma-inactiva/", "verificare-firma-inactiva", {
  mockApi: inactiveCompany,
  inputId: "firma-inactiva-input",
  submitId: "firma-inactiva-search",
  resultsId: "firma-inactiva-results",
  cui: "10000008",
});

await shot("/unelte/verificare-tva-la-incasare/", "verificare-tva-la-incasare", {
  mockApi: { ...inactiveCompany, vat_on_cash: true, vat_on_cash_since: "2023-01-01" },
  inputId: "tva-incasare-input",
  submitId: "tva-incasare-search",
  resultsId: "tva-incasare-results",
  cui: "10000008",
});

await browser.close();
console.log("Screenshots in", out);