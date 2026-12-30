/**
 * @param {number} deadline
 */
export function remainingMs(deadline) {
  return Math.max(0, deadline - Date.now());
}

/**
 * Smooth-scroll so the element is vertically centered in the viewport.
 * @param {import('playwright-core').Page} page
 * @param {string} selector
 * @param {number} deadline
 */
export async function smoothScrollSelectorIntoView(page, selector, deadline) {
  const budget = remainingMs(deadline);
  if (budget <= 0) return;
  const loc = page.locator(selector).first();
  if ((await loc.count()) === 0) return;

  await loc.evaluate(
    async (el, ms) => {
      const r = el.getBoundingClientRect();
      const elCenterY = r.top + r.height / 2 + window.scrollY;
      const target = elCenterY - window.innerHeight / 2;
      const start = window.scrollY;
      const dist = target - start;
      if (Math.abs(dist) < 6) return;
      const duration = Math.min(ms, Math.max(400, Math.abs(dist) * 0.35));
      const t0 = performance.now();
      await new Promise((resolve) => {
        const tick = (now) => {
          const p = Math.min(1, (now - t0) / duration);
          const eased = p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
          window.scrollTo(0, start + dist * eased);
          if (p < 1) requestAnimationFrame(tick);
          else resolve();
        };
        requestAnimationFrame(tick);
      });
    },
    Math.min(1600, budget),
  );

  await loc.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {});
  await page.waitForTimeout(Math.min(280, remainingMs(deadline)));
}

/**
 * @param {import('playwright-core').Locator} loc
 */
export async function locatorIntersectsViewport(loc) {
  return loc.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const visibleH = Math.min(r.bottom, vh) - Math.max(r.top, 0);
    const visibleW = Math.min(r.right, vw) - Math.max(r.left, 0);
    return visibleH > 12 && visibleW > 12 && r.bottom > 0 && r.top < vh;
  });
}

/** Assertions that target a DOM element and must scroll before check + screenshot. */
export const ELEMENT_ASSERTION_TYPES = new Set([
  "visible",
  "linkPresent",
  "fieldAcceptsInput",
  "tableBodyRows",
  "anchorInViewport",
]);

/**
 * @param {import('./load-flow.mjs').FlowStep} step
 */
export function assertionTargetSelector(step) {
  switch (step.type) {
    case "visible":
    case "absent":
    case "linkPresent":
    case "fieldAcceptsInput":
      return String(step.selector);
    case "tableBodyRows":
      return String(step.selector);
    case "anchorInViewport":
      return null;
    default:
      return null;
  }
}