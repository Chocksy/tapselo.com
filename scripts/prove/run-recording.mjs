import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, rmdirSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { chromium } from "playwright-core";
import { resolveChromeExecutable } from "../playwright-chrome.mjs";
import { lastStatusByPage, runAssertion } from "./assertions.mjs";
import {
  ELEMENT_ASSERTION_TYPES,
  remainingMs,
  smoothScrollSelectorIntoView,
} from "./scroll-into-view.mjs";

const MAX_MS = 60_000;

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
 * @param {string} path
 */
function fileSha256(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

/**
 * @param {import('./load-flow.mjs').FlowStep} step
 * @param {string} profileName
 */
function skipStepForProfile(step, profileName) {
  if (step.onlyProfile && step.onlyProfile !== profileName) return true;
  return false;
}

async function runStep(
  step,
  page,
  deadline,
  onAssertion,
  screenshotDir,
  shotIndex,
  profileName,
  pageTopHash,
) {
  if (remainingMs(deadline) <= 0) return shotIndex;
  if (skipStepForProfile(step, profileName)) return shotIndex;

  switch (step.type) {
    case "gotoHash": {
      const hash = String(step.hash ?? step.anchor).replace(/^#/, "");
      const base = page.url().split("#")[0];
      await page.goto(`${base}#${hash}`, { waitUntil: "domcontentloaded", timeout: 15_000 });
      await smoothScrollSelectorIntoView(page, `#${hash}`, deadline);
      await page.waitForTimeout(Math.min(400, remainingMs(deadline)));
      break;
    }
    case "scrollHorizontal": {
      const sel = String(step.selector);
      const wrapper = page.locator(sel).first();
      await smoothScrollSelectorIntoView(page, "table.kb-table-erori-a4200", deadline);
      await wrapper.evaluate((el, d) => {
        el.scrollLeft += d;
      }, Number(step.delta ?? 160));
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
      if (target) await smoothScrollSelectorIntoView(page, target, deadline);
      break;
    }
    case "click":
      await page.locator(String(step.selector)).first().click({ timeout: Math.min(10_000, remainingMs(deadline)) });
      break;
    default:
      if (step.type && ASSERTION_TYPES.includes(step.type)) {
        let result = await runAssertion(page, step, { deadline });
        const name = `assert-${String(shotIndex).padStart(2, "0")}-${step.type}.png`;
        const path = join(screenshotDir, name);
        await page.screenshot({ path, fullPage: false });

        if (ELEMENT_ASSERTION_TYPES.has(step.type) && pageTopHash) {
          const shotHash = fileSha256(path);
          if (shotHash === pageTopHash) {
            result = {
              ...result,
              ok: false,
              detail: [result.detail, "screenshot does not show target"].filter(Boolean).join("; "),
            };
          }
        }
        onAssertion(result);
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

      const topRef = join(screenshotDir, "_page-top-ref.png");
      await page.screenshot({ path: topRef, fullPage: false });
      const pageTopHash = fileSha256(topRef);
      unlinkSync(topRef);

      let shotIndex = 1;
      for (const step of steps) {
        if (remainingMs(deadline) <= 0) break;
        shotIndex = await runStep(step, page, deadline, (r) => assertions.push(r), screenshotDir, shotIndex, profile.name, pageTopHash);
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

  return { assertions, profile: profile.name };
}