/** @type {WeakMap<import('playwright-core').Page, number>} */
export const lastStatusByPage = new WeakMap();

/**
 * @param {import('playwright-core').Page} page
 * @param {import('./load-flow.mjs').FlowStep} step
 * @returns {Promise<{ label: string; ok: boolean; detail?: string }>}
 */
export async function runAssertion(page, step) {
  const label = typeof step.label === "string" ? step.label : step.type;
  switch (step.type) {
    case "status": {
      const resp = page.mainFrame().url();
      const status = lastStatusByPage.get(page);
      const expected = Number(step.expected ?? 200);
      const ok = status === expected;
      return { label, ok, detail: ok ? undefined : `got HTTP ${status ?? "unknown"}, expected ${expected} (${resp})` };
    }
    case "titleEquals": {
      const title = await page.title();
      const expected = String(step.expected);
      const ok = title === expected;
      return { label, ok, detail: ok ? undefined : `got "${title}"` };
    }
    case "metaDescriptionEquals": {
      const content = await page.locator('meta[name="description"]').getAttribute("content");
      const expected = String(step.expected);
      const ok = content === expected;
      return { label, ok, detail: ok ? undefined : `got "${content ?? ""}"` };
    }
    case "visible": {
      const sel = String(step.selector);
      const loc = page.locator(sel).first();
      const ok = await loc.isVisible();
      let detail;
      if (ok && step.textContains) {
        const text = (await loc.innerText()).replace(/\s+/g, " ").trim();
        const needle = String(step.textContains);
        if (!text.includes(needle)) {
          return { label, ok: false, detail: `visible but text missing "${needle}" (have: "${text.slice(0, 120)}…")` };
        }
      }
      return { label, ok, detail: ok ? undefined : `not visible: ${sel}` };
    }
    case "linkPresent": {
      const sel = String(step.selector);
      const ok = (await page.locator(sel).count()) > 0;
      return { label, ok, detail: ok ? undefined : `missing: ${sel}` };
    }
    case "noHorizontalOverflow": {
      const overflow = await page.evaluate(() => {
        const el = document.documentElement;
        return el.scrollWidth > el.clientWidth + 1;
      });
      return { label, ok: !overflow, detail: overflow ? "document scrollWidth exceeds viewport" : undefined };
    }
    case "bodyContains": {
      const needle = String(step.expected);
      const text = await page.locator("body").innerText();
      const ok = text.includes(needle);
      return { label, ok, detail: ok ? undefined : `missing exact text (${needle.slice(0, 60)}…)` };
    }
    case "tableBodyRows": {
      const sel = String(step.selector);
      const expected = Number(step.expected);
      const count = await page.locator(`${sel} tbody tr`).count();
      const ok = count === expected;
      return { label, ok, detail: ok ? undefined : `expected ${expected} rows, got ${count}` };
    }
    case "anchorInViewport": {
      const sel = String(step.selector);
      const ok = await page.locator(sel).first().evaluate((el) => {
        const r = el.getBoundingClientRect();
        return r.top >= 0 && r.top < window.innerHeight * 0.85;
      });
      return { label, ok, detail: ok ? undefined : `${sel} not in viewport after hash scroll` };
    }
    case "fieldAcceptsInput": {
      const sel = String(step.selector);
      const value = String(step.value ?? "Test cofetărie");
      const loc = page.locator(sel);
      await loc.fill(value);
      const ok = (await loc.inputValue()) === value;
      return { label, ok, detail: ok ? undefined : `could not set ${sel}` };
    }
    default:
      return { label, ok: false, detail: `unknown assertion type: ${step.type}` };
  }
}