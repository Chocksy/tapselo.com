import { existsSync, mkdtempSync, readdirSync, rmSync, statSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { chromium } from "playwright-core";
import { resolveChromeExecutable } from "../playwright-chrome.mjs";
import { lastStatusByPage, runAssertion } from "./assertions.mjs";
import {
  ASSERTION_STEP_TYPES,
  resolveAssertionStep,
  stepRunsInPhase,
} from "./flow-schema.mjs";
import {
  assertPageOriginsAllowed,
  buildAllowedHostnames,
  hostResolverRules,
  installNetworkGuard,
  urlHost,
} from "./network.mjs";
import { READ_ONLY_INIT_SCRIPT } from "./read-only-init.mjs";
import { remainingMs, smoothScrollSelectorIntoView } from "./scroll-into-view.mjs";

/** Multi-page flows (e.g. efactura-copy) need headroom for 4× goto + screenshots + ffmpeg. */
const WALL_CLOCK_MS = 90_000;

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
    onCheck,
  } = opts;

  prepareVideoOutput(videoPath, runStartedMs);
  const videoDir = mkdtempSync(join(tmpdir(), "prove-vid-"));

  /** @type {{ phase: string; profile: string; name: string; ok: boolean; detail?: string; expectedDiff?: boolean }[]} */
  const checks = [];
  const blocked = new Set();
  /** @type {Set<string>} */
  const blockedActions = new Set();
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

  /** @type {import('playwright-core').BrowserContext | null} */
  let context = null;
  /** @type {import('playwright-core').Page | null} */
  let page = null;
  const runStarted = Date.now();

  const forceAbort = () => {
    if (deadlineHit) return;
    deadlineHit = true;
    void context?.close().catch(() => {});
  };
  const wallTimer = setTimeout(forceAbort, WALL_CLOCK_MS);

  const recordPhase = phase === "main" ? "main" : phase;

  try {
    context = await browser.newContext({
      viewport: { width: profile.width, height: profile.height },
      isMobile: profile.isMobile,
      hasTouch: profile.hasTouch,
      locale: "ro-RO",
      serviceWorkers: "block",
      recordVideo: { dir: videoDir, size: { width: profile.width, height: profile.height } },
    });

    if (readOnly) {
      await context.addInitScript(READ_ONLY_INIT_SCRIPT);
    }

    await installNetworkGuard(context, baseUrl, allowedHosts, {
      blocked,
      readOnly,
      onBlockedNavigation: (url) => {
        blockedNavigation = true;
        onBlockedNavigation?.(url);
      },
    });

    page = await context.newPage();
    page.setDefaultTimeout(8_000);
    const deadline = runStarted + WALL_CLOCK_MS;
    let shotIndex = 1;

    const originsOk = async () => {
      const r = await assertPageOriginsAllowed(page, baseUrl, allowedHosts);
      if (!r.ok) {
        blockedNavigation = true;
        onBlockedNavigation?.(r.detail ?? page.url());
        checks.push({
          phase: recordPhase,
          profile: profile.name,
          name: "all frame origins allowlisted",
          ok: false,
          detail: r.detail,
        });
        onCheck?.({
          phase: recordPhase,
          profile: profile.name,
          name: "all frame origins allowlisted",
          ok: false,
          detail: r.detail,
        });
        return false;
      }
      return true;
    };

    outer: for (const { path, steps } of flow.pages) {
      const url = new URL(path, baseUrl).href;
      const response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30_000 });
      lastStatusByPage.set(page, response?.status() ?? 0);
      if (deadlineHit) break;
      if (!(await originsOk())) break;

      for (const rawStep of steps) {
        if (Date.now() >= deadline || deadlineHit) {
          deadlineHit = true;
          break outer;
        }
        const profileName = profile.name;
        if (skipStepForProfile(rawStep, profileName)) continue;
        if (!stepRunsInPhase(rawStep, recordPhase)) continue;

        const step = /** @type {import('./load-flow.mjs').FlowStep} */ (rawStep);
        if (readOnly && step.type === "click") {
          const entry = {
            phase: recordPhase,
            profile: profileName,
            name: step.label ?? "click",
            ok: false,
            detail: "click blocked in read-only phase",
          };
          checks.push(entry);
          onCheck?.(entry);
          continue;
        }

        if (ACTION_STEP_TYPES.has(step.type)) {
          if (readOnly && (step.type === "fieldAcceptsInput" || step.type === "scrollHorizontal")) {
            continue;
          }
          await runAction(step, page, deadline, profileName, flow);
          if (!(await originsOk())) break outer;
          continue;
        }

        if (ASSERTION_STEP_TYPES.has(step.type)) {
          const assertStep = resolveAssertionStep(/** @type {Record<string, unknown>} */ (step), recordPhase);
          const label = typeof assertStep.label === "string" ? assertStep.label : assertStep.type;
          const result = await runAssertion(page, assertStep, { deadline });
          const entry = {
            phase: recordPhase,
            profile: profileName,
            name: label,
            ok: result.ok,
            detail: result.detail,
          };
          checks.push(entry);
          onCheck?.(entry);
          const name = `assert-${String(shotIndex).padStart(2, "0")}-${assertStep.type}.png`;
          await page.screenshot({ path: join(screenshotDir, name), fullPage: false });
          shotIndex += 1;
          if (!(await originsOk())) break outer;
        }
      }
      if (blockedNavigation) break;
    }

    if (!deadlineHit) {
      await page.waitForTimeout(Math.min(300, remainingMs(deadline)));
    }
    if (!blockedNavigation && !deadlineHit) {
      await originsOk();
    }
    if (readOnly) {
      const actions = await page.evaluate(() => window.__proveBlockedActions ?? []);
      for (const a of actions) blockedActions.add(String(a));
    }
    const video = page.video();
    const webmPath = video ? await video.path() : null;
    await context.close();
    context = null;

    if (webmPath && existsSync(webmPath)) {
      convertWebm(webmPath, videoPath);
    } else {
      const webm = readdirSync(videoDir).find((f) => f.endsWith(".webm"));
      if (!webm) throw new Error(`No webm recording in ${videoDir}`);
      convertWebm(join(videoDir, webm), videoPath);
    }
    completed = !blockedNavigation && !deadlineHit;
  } catch (err) {
    if (!deadlineHit) throw err;
    completed = false;
  } finally {
    clearTimeout(wallTimer);
    try {
      await context?.close();
    } catch {
      /* */
    }
    await browser.close();
    rmSync(videoDir, { recursive: true, force: true });
  }

  let seconds;
  const probe = spawnSync(
    "ffprobe",
    ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", videoPath],
    { encoding: "utf8" },
  );
  if (probe.status === 0) seconds = Number(probe.stdout.trim());

  return {
    checks,
    blocked: [...blocked],
    blockedActions: [...blockedActions],
    deadlineHit,
    completed,
    blockedNavigation,
    seconds,
    videoFile: videoPath,
  };
}

/**
 * @param {import('./load-flow.mjs').FlowStep} step
 * @param {import('playwright-core').Page} page
 * @param {number} deadline
 * @param {string} profileName
 * @param {Record<string, unknown>} flow
 */
async function runAction(step, page, deadline, profileName, flow) {
  switch (step.type) {
    case "gotoHash": {
      const hash = String(step.hash ?? step.anchor).replace(/^#/, "");
      const base = page.url().split("#")[0];
      await page.goto(`${base}#${hash}`, { waitUntil: "domcontentloaded", timeout: 15_000 });
      await page.waitForTimeout(Math.min(400, remainingMs(deadline)));
      break;
    }
    case "scrollHorizontal": {
      const tableSel = String(step.scrollSelector ?? "table.kb-table-erori-a4200");
      const sel = String(step.selector);
      await smoothScrollSelectorIntoView(page, tableSel, deadline);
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