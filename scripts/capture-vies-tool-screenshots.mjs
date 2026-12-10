import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

const out = "/opt/cursor/artifacts/verificare-vies-2026-12-07";
const base = "http://127.0.0.1:4321";

const mockValid = {
  status: "valid",
  countryCode: "DE",
  vatNumber: "123456789",
  requestDate: "2026-12-07T11:40:00.000Z",
  valid: true,
  requestIdentifier: "WAPIAAAAEXAMPLE",
  name: "Beispiel GmbH",
  address: "Musterstraße 1, Berlin",
  detail: "Numărul apare ca valid în serviciul oficial VIES la data cererii.",
};

await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true });

for (const width of [1280, 390]) {
  const page = await browser.newPage({ viewport: { width, height: width === 390 ? 1400 : 900 } });
  await page.route("**/api/vies/check", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(mockValid),
    });
  });
  await page.goto(`${base}/unelte/verificare-vies/`, { waitUntil: "networkidle" });
  await page.screenshot({ path: join(out, `verificare-vies-${width}px-form.png`), fullPage: true });
  await page.selectOption("#vies-country", "DE");
  await page.fill("#vies-vat", "123456789");
  await page.click("#vies-search");
  await page.waitForSelector("#vies-results:not(.hidden)", { timeout: 10000 });
  await page.screenshot({ path: join(out, `verificare-vies-${width}px-results.png`), fullPage: true });
  await page.close();
}

await browser.close();
console.log("saved", out);