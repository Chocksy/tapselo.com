import { existsSync, mkdtempSync, readdirSync, rmSync, statSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { chromium } from "playwright-core";
import { resolveChromeExecutable } from "../playwright-chrome.mjs";
import { lastStatusByPage, runAssertion } from "./assertions.mjs";
import { ASSERTION_STEP_TYPES } from "./flow-schema.mjs";
import { buildAllowedHostnames, hostResolverRules, installNetworkGuard, urlHost } from "./network.mjs";
import { remainingMs, smoothScrollSelectorIntoView } from "./scroll-into-view.mjs";

const MAX_MS = 60_000;

const ACTION_STEP_TYPES = new Set(["wait", "scroll", "click", "gotoHash", "scrollHorizontal"]);

/**
 * @param {import('./load-flow.mjs').FlowStep} step
 * @param {string} profileName
 */
function skipStepForProfile(step, profileName) {
  if (step.onlyProfile && step.onlyProfile !== profileName) return true;
  return false;
}

/**
 * @param {string} videoPath
 * @param {number} runStartedMs
 */
function prepareVideoOutput(videoPath, runStartedMs) {
  const staleDir = `${videoPath}.webm-dir`;
  if (existsSync(staleDir)) rmSync(staleDir, { recursive: true, force: true });
  if (existsSync(videoPath)) {
    const st = statSync(videoPath);
    if (st.mtimeMs < runStartedMs - 500) unlinkSync(videoPath);
  }
}

/**
 * @param {string} webmPath
 * @param {string} mp4Path
 */
function convertWebm(webmPath, mp4Path) {
  const ff = spawnSync(
    "ffmpeg",
    ["-y", "-i", webmPath, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart", mp4Path],
    { encoding: "utf8", timeout: 120_000 },
  );
  if (ff.status !== 0) throw new Error(`ffmpeg failed: ${ff.stderr || ff.stdout}`);
}

/**
 * @param {object} opts
 */
export async function runRecording(opts) {
  const {
    baseUrl,
    flow,
    profile,
    videoPath,
    screenshotDir,
    phase,
    readOnly,
    allowedExtraHosts,
    runStartedMs,
    onBlockedNavigation,
  } = opts;

  prepareVideoOutput(videoPath, runStartedMs);
  const videoDir = mkdtempSync(join(tmpdir(), "prove-vid-"));

  /** @type {{ phase: string; profile: string; name: string; ok: boolean; detail?: string }[]} */
  const checks = [];
  const blocked = new Set();
  let deadlineHit = false;
  let blockedNavigation = false;
  let completed = false;

  const executablePath = resolveChromeExecutable();
  const allowedHosts = buildAllowedHostnames(baseUrl, allowedExtraHosts ?? flow.allowedHosts ?? []);
  const browser = await chromium.launch({
    headless: true,
    executablePath: executablePath || undefined,
    args: [hostResolverRules(baseUrl, [...allowedHosts])],
  });

  try {
    const context = await browser.newContext({
      viewport: { width: profile.width, height: profile.height },
      isMobile: profile.isMobile,
      hasTouch: profile.hasTouch,
      locale: "ro-RO",
      serviceWorkers: "block",
      recordVideo: { dir: videoDir, size: { width: profile.width, height: profile.height } },
    });

    if (readOnly) {
      await context.addInitScript(() => {
        document.addEventListener("submit", (e) => e.preventDefault(), true);
      });
    }

    await installNetworkGuard(context, baseUrl, allowedHosts, {
      blocked,
      readOnly,
      onBlockedNavigation: (url) => {
        blockedNavigation = true;
        onBlockedNavigation?.(url);
      },
    });

    const page = await context.newPage();
    page.setDefaultTimeout(8_000);
    const deadline = Date.now() + MAX_MS;
    let shotIndex = 1;

    const baseOrigin = new URL(baseUrl).origin;

    for (const { path, steps } of flow.pages) {
      const url = new URL(path, baseUrl).href;
      const response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30_000 });
      lastStatusByPage.set(page, response?.status() ?? 0);
      if (new URL(page.url()).origin !== baseOrigin) {
        blockedNavigation = true;
        checks.push({
          phase,
          profile: profile.name,
          name: "page origin matches base URL",
          ok: false,
          detail: `landed on ${page.url()}`,
        });
        break;
      }

      for (const step of steps) {
        if (remainingMs(deadline) <= 0) {
          deadlineHit = true;
          break;
        }
        const profileName = profile.name;
        if (skipStepForProfile(step, profileName)) continue;
        if (readOnly && step.type === "click") {
          checks.push({
            phase,
            profile: profileName,
            name: step.label ?? "click",
            ok: false,
            detail: "click blocked in read-only phase",
          });
          continue;
        }

        if (ACTION_STEP_TYPES.has(step.type)) {
          await runAction(step, page, deadline, profileName);
          continue;
        }

        if (ASSERTION_STEP_TYPES.has(step.type)) {
          const label = typeof step.label === "string" ? step.label : step.type;
          const result = await runAssertion(page, step, { deadline });
          checks.push({ phase, profile: profileName, name: label, ok: result.ok, detail: result.detail });
          const name = `assert-${String(shotIndex).padStart(2, "0")}-${step.type}.png`;
          await page.screenshot({ path: join(screenshotDir, name), fullPage: false });
          shotIndex += 1;
        }
      }
      if (deadlineHit || blockedNavigation) break;
    }

    await page.waitForTimeout(Math.min(300, remainingMs(deadline)));
    await context.close();
    completed = !blockedNavigation;
  } finally {
    await browser.close();
  }

  const webm = readdirSync(videoDir).find((f) => f.endsWith(".webm"));
  if (!webm) throw new Error(`No webm recording in ${videoDir}`);
  convertWebm(join(videoDir, webm), videoPath);
  rmSync(videoDir, { recursive: true, force: true });

  let seconds;
  const probe = spawnSync(
    "ffprobe",
    ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", videoPath],
    { encoding: "utf8" },
  );
  if (probe.status === 0) seconds = Number(probe.stdout.trim());

  return { checks, blocked: [...blocked], deadlineHit, completed, blockedNavigation, seconds, videoFile: videoPath };
}

/**
 * @param {import('./load-flow.mjs').FlowStep} step
 * @param {import('playwright-core').Page} page
 * @param {number} deadline
 * @param {string} profileName
 */
async function runAction(step, page, deadline, profileName) {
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
      await smoothScrollSelectorIntoView(page, "table.kb-table-erori-a4200", deadline);
      await page
        .locator(sel)
        .first()
        .evaluate((el, d) => {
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
      await page.locator(String(step.selector)).first().click({ timeout: Math.min(8_000, remainingMs(deadline)) });
      break;
    default:
      break;
  }
}