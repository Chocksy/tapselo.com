import {
  assertionTargetSelector,
  locatorIntersectsViewport,
  remainingMs,
  smoothScrollSelectorIntoView,
} from "./scroll-into-view.mjs";

/** @type {WeakMap<import('playwright-core').Page, number>} */
export const lastStatusByPage = new WeakMap();

/**
 * @param {import('playwright-core').Page} page
 * @param {import('./load-flow.mjs').FlowStep} step
 * @param {{ deadline: number }} ctx
 * @returns {Promise<{ label: string; ok: boolean; detail?: string }>}
 */
export async function runAssertion(page, step, ctx) {
  const deadline = ctx.deadline;
  const label = typeof step.label === "string" ? step.label : step.type;
  const targetSel = assertionTargetSelector(step);
  if (targetSel) {
    await smoothScrollSelectorIntoView(page, targetSel, deadline);
    const hold = Number(step.holdMs ?? 0);
    if (hold > 0) {
      await page.waitForTimeout(Math.min(hold, remainingMs(deadline)));
    }
  }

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
    case "absent": {
      const sel = typeof step.selector === "string" ? step.selector.trim() : "";
      if (!sel) return { label, ok: false, detail: "absent assertion requires non-empty selector" };
      const count = await page.locator(sel).count();
      if (count === 0) return { label, ok: true };
      const needle = step.textContains ? String(step.textContains) : null;
      for (let i = 0; i < count; i++) {
        const loc = page.locator(sel).nth(i);
        const visible = await loc.isVisible();
        if (!visible) continue;
        if (needle) {
          const text = (await loc.innerText()).replace(/\s+/g, " ").trim();
          if (text.includes(needle)) {
            return { label, ok: false, detail: `still present: ${sel} match ${i + 1} with "${needle}"` };
          }
        } else {
          return { label, ok: false, detail: `still visible: ${sel} (match ${i + 1} of ${count})` };
        }
      }
      return { label, ok: true };
    }
    case "visible": {
      const sel = String(step.selector);
      const loc = page.locator(sel).first();
      if ((await loc.count()) === 0) return { label, ok: false, detail: `missing: ${sel}` };
      const cssVisible = await loc.isVisible();
      const inView = cssVisible ? await locatorIntersectsViewport(loc) : false;
      let ok = cssVisible && inView;
      let detail = !cssVisible ? `not visible: ${sel}` : !inView ? `not in viewport after scroll: ${sel}` : undefined;
      if (ok && step.textContains) {
        const text = (await loc.innerText()).replace(/\s+/g, " ").trim();
        const needle = String(step.textContains);
        if (!text.includes(needle)) {
          ok = false;
          detail = `visible but text missing "${needle}" (have: "${text.slice(0, 120)}…")`;
        }
      }
      return { label, ok, detail };
    }
    case "linkPresent": {
      const sel = String(step.selector);
      const loc = page.locator(sel).first();
      const count = await page.locator(sel).count();
      if (count === 0) return { label, ok: false, detail: `missing: ${sel}` };
      const inView = await locatorIntersectsViewport(loc);
      return { label, ok: inView, detail: inView ? undefined : `link present but not in viewport: ${sel}` };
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
      const loc = page.locator(sel).first();
      const inView = count > 0 ? await locatorIntersectsViewport(loc) : false;
      const ok = count === expected && inView;
      let detail;
      if (count !== expected) detail = `expected ${expected} rows, got ${count}`;
      else if (!inView) detail = `table not in viewport after scroll: ${sel}`;
      return { label, ok, detail };
    }
    case "anchorInViewport": {
      const sel = String(step.selector);
      const loc = page.locator(sel).first();
      if ((await loc.count()) === 0) return { label, ok: false, detail: `missing: ${sel}` };
      const ok = await locatorIntersectsViewport(loc);
      return { label, ok, detail: ok ? undefined : `${sel} not in viewport after hash scroll` };
    }
    case "fieldAcceptsInput": {
      const sel = String(step.selector);
      const value = String(step.value ?? "Test cofetărie");
      const loc = page.locator(sel).first();
      if ((await loc.count()) === 0) return { label, ok: false, detail: `missing: ${sel}` };
      const inView = await locatorIntersectsViewport(loc);
      if (!inView) return { label, ok: false, detail: `field not in viewport: ${sel}` };
      await loc.fill(value, { timeout: 5000 });
      const ok = (await loc.inputValue()) === value;
      return { label, ok, detail: ok ? undefined : `could not set ${sel}` };
    }
    default:
      return { label, ok: false, detail: `unknown assertion type: ${step.type}` };
  }
}