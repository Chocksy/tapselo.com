import { mkdirSync, readdirSync, rmdirSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { chromium } from "playwright-core";
import { resolveChromeExecutable } from "../playwright-chrome.mjs";
import { lastStatusByPage, runAssertion } from "./assertions.mjs";

const MAX_MS = 60_000;

/** @param {number} deadline */
function remainingMs(deadline) {
  return Math.max(0, deadline - Date.now());
}

/**
 * @param {import('playwright-core').Page} page
 * @param {string} selector
 * @param {number} deadline
 */
async function smoothScrollTo(page, selector, deadline) {
  const budget = remainingMs(deadline);
  if (budget <= 0) return;
  await page.evaluate(
    async ({ sel, ms }) => {
      const el = document.querySelector(sel);
      if (!el) return;
      const target = el.getBoundingClientRect().top + window.scrollY - 72;
      const start = window.scrollY;
      const dist = target - start;
      if (Math.abs(dist) < 8) return;
      const duration = Math.min(ms, Math.max(350, Math.abs(dist) * 0.4));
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
    { sel: selector, ms: Math.min(1400, budget) },
  );
}

/**
 * @param {import('./load-flow.mjs').FlowStep} step
 * @param {import('playwright-core').Page} page
 * @param {number} deadline
 * @param {(r: import('./load-flow.mjs').AssertionResult) => void} onAssertion
 * @param {(path: string) => void} onScreenshot
 * @param {string} screenshotDir
 * @param {number} shotIndex
 */
const ASSERTION_TYPES = [
  "status",
  "titleEquals",
  "metaDescriptionEquals",
  "visible",
  "linkPresent",
  "noHorizontalOverflow",
  "fieldAcceptsInput",
  "bodyContains",
  "tableBodyRows",
  "anchorInViewport",
];

/**
 * @param {import('./load-flow.mjs').FlowStep} step
 * @param {string} profileName
 */
function skipStepForProfile(step, profileName) {
  if (step.onlyProfile && step.onlyProfile !== profileName) return true;
  return false;
}

async function runStep(step, page, deadline, onAssertion, onScreenshot, screenshotDir, shotIndex, profileName) {
  if (remainingMs(deadline) <= 0) return shotIndex;
  if (skipStepForProfile(step, profileName)) return shotIndex;

  switch (step.type) {
    case "gotoHash": {
      const hash = String(step.hash ?? step.anchor).replace(/^#/, "");
      const base = page.url().split("#")[0];
      await page.goto(`${base}#${hash}`, { waitUntil: "domcontentloaded", timeout: 15_000 });
      await page.waitForTimeout(Math.min(400, remainingMs(deadline)));
      break;
    }
    case "scrollHorizontal": {
      const sel = String(step.selector);
      const delta = Number(step.delta ?? 160);
      await page.locator(sel).first().evaluate((el, d) => {
        el.scrollLeft += d;
      }, delta);
      await page.waitForTimeout(Math.min(500, remainingMs(deadline)));
      break;
    }
    case "wait":
      await page.waitForTimeout(Math.min(Number(step.ms ?? 500), remainingMs(deadline)));
      break;
    case "scroll": {
      const target = step.selector
        ? String(step.selector)
        : step.anchor
          ? `#${String(step.anchor).replace(/^#/, "")}`
          : null;
      if (target) await smoothScrollTo(page, target, deadline);
      break;
    }
    case "click":
      await page.locator(String(step.selector)).first().click({ timeout: Math.min(10_000, remainingMs(deadline)) });
      break;
    default:
      if (step.type && ASSERTION_TYPES.includes(step.type)) {
        const result = await runAssertion(page, step);
        onAssertion(result);
        const name = `assert-${String(shotIndex).padStart(2, "0")}-${step.type}.png`;
        const path = join(screenshotDir, name);
        await page.screenshot({ path, fullPage: false });
        onScreenshot(path);
        return shotIndex + 1;
      }
      break;
  }
  return shotIndex;
}

/**
 * @param {object} opts
 * @param {string} opts.baseUrl
 * @param {import('./load-flow.mjs').FlowFile} flow
 * @param {{ width: number; height: number; isMobile: boolean; hasTouch: boolean; name: string }} opts.profile
 * @param {string} opts.videoPath Absolute .mp4 path (without extension for staging webm dir)
 * @param {string} opts.screenshotDir
 */
export async function runRecording({ baseUrl, flow, profile, videoPath, screenshotDir }) {
  mkdirSync(screenshotDir, { recursive: true });
  const videoDir = `${videoPath}.webm-dir`;
  mkdirSync(videoDir, { recursive: true });

  const executablePath = resolveChromeExecutable();
  const launchOpts = { headless: true, ...(executablePath ? { executablePath } : {}) };

  /** @type {import('./load-flow.mjs').AssertionResult[]} */
  const assertions = [];
  const screenshots = [];

  const browser = await chromium.launch(launchOpts);
  try {
    const context = await browser.newContext({
      viewport: { width: profile.width, height: profile.height },
      isMobile: profile.isMobile,
      hasTouch: profile.hasTouch,
      locale: "ro-RO",
      recordVideo: { dir: videoDir, size: { width: profile.width, height: profile.height } },
    });
    const page = await context.newPage();
    const deadline = Date.now() + MAX_MS;

    for (const { path, steps } of flow.pages) {
      const url = new URL(path, baseUrl).href;
      const response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30_000 });
      lastStatusByPage.set(page, response?.status() ?? 0);

      let shotIndex = 1;
      for (const step of steps) {
        if (remainingMs(deadline) <= 0) break;
        shotIndex = await runStep(
          step,
          page,
          deadline,
          (r) => assertions.push(r),
          (p) => screenshots.push(p),
          screenshotDir,
          shotIndex,
          profile.name,
        );
      }
      if (remainingMs(deadline) <= 0) break;
    }

    await page.waitForTimeout(Math.min(400, remainingMs(deadline)));
    await context.close();
  } finally {
    await browser.close();
  }

  const webm = readdirSync(videoDir).find((f) => f.endsWith(".webm"));
  if (!webm) throw new Error(`No webm recording in ${videoDir}`);
  const webmPath = join(videoDir, webm);

  const ff = spawnSync(
    "ffmpeg",
    ["-y", "-i", webmPath, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart", videoPath],
    { encoding: "utf8" },
  );
  if (ff.status !== 0) {
    throw new Error(`ffmpeg failed: ${ff.stderr || ff.stdout}`);
  }
  unlinkSync(webmPath);
  try {
    rmdirSync(videoDir);
  } catch {
    /* ignore */
  }

  return { assertions, screenshots, profile: profile.name };
}