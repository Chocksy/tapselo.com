#!/usr/bin/env node
/**
 * Video proof runner for Tapselo PRs.
 */

import { existsSync } from "node:fs";
import { mkdirSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { loadFlow } from "./load-flow.mjs";
import { validateFlow, expectedCheckPlan } from "./flow-schema.mjs";
import { runRecording } from "./run-recording.mjs";
import { acquireOutLock, archivePreviousOutSafe, isOutLocked, writeAtomic } from "./output.mjs";
import { evaluateVerdict, renderProofMd } from "./report.mjs";
import { preflightTools } from "./preflight.mjs";
import { urlHost } from "./network.mjs";

function usage() {
  console.error(
    `Usage: npm run prove -- <baseUrl> <flow> [--pr <n>] [--out <dir>] [--before <prodBaseUrl>] [--sha <sha>] [--app-dir <path>]`,
  );
  process.exit(2);
}

function parseArgs(argv) {
  if (argv.length < 2) usage();
  const baseUrl = argv[0];
  const flowName = argv[1];
  let pr;
  let out;
  let before;
  let sha;
  let appDir;
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === "--pr") pr = argv[++i];
    else if (argv[i] === "--out") out = argv[++i];
    else if (argv[i] === "--before") before = argv[++i];
    else if (argv[i] === "--sha") sha = argv[++i];
    else if (argv[i] === "--app-dir") appDir = argv[++i];
    else usage();
  }
  return { baseUrl, flowName, pr, out, before, sha, appDir };
}

function defaultOutDir(pr) {
  const suffix = pr ? `tapselo-${pr}` : "tapselo-local";
  if (existsSync("/workspace")) return join("/workspace/proof", suffix);
  return join(process.cwd(), "proof", suffix);
}

/** @param {{ sha?: string; appDir?: string }} opts */
function resolvePrHeadSha(opts) {
  /** @type {string[]} */
  const notes = [];
  if (opts.sha) {
    notes.push("SHA passed via --sha (claimed, not verified against served build)");
    return { sha: opts.sha, note: notes.join("; ") };
  }
  if (opts.appDir) {
    const r = spawnSync("git", ["rev-parse", "HEAD"], { cwd: opts.appDir, encoding: "utf8" });
    const dirty = spawnSync("git", ["status", "--porcelain"], { cwd: opts.appDir, encoding: "utf8" });
    if (dirty.stdout?.trim()) notes.push("app-dir worktree has uncommitted changes");
    if (r.status === 0) return { sha: r.stdout.trim(), note: notes.join("; ") || undefined };
  }
  return { sha: "unknown (pass --sha or --app-dir)", note: undefined };
}

function isLocalhostBase(baseUrl) {
  try {
    const h = new URL(baseUrl).hostname;
    return h === "localhost" || h === "127.0.0.1" || h === "::1";
  } catch {
    return false;
  }
}

const PHONE = { name: "phone", width: 390, height: 844, isMobile: true, hasTouch: true };
const DESKTOP = { name: "desktop", width: 1440, height: 900, isMobile: false, hasTouch: false };

function renderIncomplete(flow, meta) {
  return renderProofMd({
    verdict: "INCOMPLETE",
    expectedCount: 0,
    executedCount: 0,
    problems: ["run did not finish"],
    flow,
    checks: [],
    videos: [],
    blockedHosts: [],
    phases: [],
    meta,
    autoNotRepresentative: defaultNotRep(meta.baseUrl),
  });
}

function defaultNotRep(baseUrl) {
  const auto = [
    "Local `astro preview` static build — not Cloudflare Pages (no Functions, edge headers, or branch deploy URL).",
    "Phone viewport is emulated in headless Chromium, not a physical device.",
    "Analytics and third-party hosts outside the allowlist are blocked during recording.",
  ];
  if (isLocalhostBase(baseUrl)) {
    auto.push(
      "Preview may proxy ANAF/VIES lookups for CUI tools if those pages are exercised (existing site dev-proxy behaviour).",
    );
  }
  return auto;
}

/**
 * @param {object} params
 */
async function recordPhase(params) {
  const {
    baseUrl,
    flow,
    outDir,
    phase,
    videoPrefix,
    readOnly,
    runStartedMs,
    problems,
    allBlocked,
  } = params;

  const screenshotPhase = phase === "main" ? "main" : phase;
  const screenshotBase = join(outDir, "screenshots", screenshotPhase);
  mkdirSync(screenshotBase, { recursive: true });

  /** @type {import('./report.mjs').VideoEntry[]} */
  const videos = [];
  /** @type {import('./report.mjs').ExecutedCheck[]} */
  const checks = [];
  let completed = true;
  let deadlineHit = false;

  for (const profile of [PHONE, DESKTOP]) {
    const prefix = videoPrefix ? `${videoPrefix}-` : "";
    const mp4 = join(outDir, `${prefix}${profile.name}.mp4`);
    const result = await runRecording({
      baseUrl,
      flow,
      profile,
      videoPath: mp4,
      screenshotDir: join(screenshotBase, profile.name),
      phase,
      readOnly,
      runStartedMs,
      onBlockedNavigation: (url) => problems.push(`blocked navigation to ${urlHost(url)}`),
    });
    checks.push(...result.checks);
    for (const h of result.blocked) allBlocked.add(h);
    if (result.deadlineHit) deadlineHit = true;
    if (!result.completed) completed = false;
    if (result.blockedNavigation) completed = false;
    videos.push({
      phase,
      profile: profile.name,
      file: `${prefix}${profile.name}.mp4`,
      seconds: result.seconds,
    });
  }

  return { checks, videos, completed, deadlineHit };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const pre = preflightTools();
  if (pre.length) {
    console.error(pre.join("\n"));
    process.exit(2);
  }

  const flow = await loadFlow(args.flowName);
  const outDir = args.out ?? defaultOutDir(args.pr);
  const validationErrors = validateFlow(flow, { withBefore: Boolean(args.before) });
  if (validationErrors.length) {
    console.error("Flow validation failed:\n" + validationErrors.map((e) => `- ${e}`).join("\n"));
    process.exit(2);
  }

  if (isOutLocked(outDir)) {
    console.error(`Output directory is locked (another prove run?): ${outDir}`);
    process.exit(2);
  }
  const archived = archivePreviousOutSafe(outDir);
  if (archived) console.error(`[prove] archived previous output → ${archived}`);

  /** @type {ReturnType<typeof acquireOutLock> | null} */
  let lock = null;
  try {
    lock = acquireOutLock(outDir);
  } catch {
    console.error(`Could not lock output directory: ${outDir}`);
    process.exit(2);
  }

  const runId = randomUUID();
  const runStartedMs = Date.now();

  const releaseLock = () => {
    try {
      lock?.release();
    } catch {
      /* */
    }
  };
  const { sha: prHeadSha, note: shaNote } = resolvePrHeadSha({ sha: args.sha, appDir: args.appDir });
  const date = new Date().toISOString().slice(0, 10);

  const proofPath = join(outDir, "proof.md");
  writeAtomic(proofPath, renderIncomplete(flow, { pr: args.pr, baseUrl: args.baseUrl, prHeadSha, runId, date }));

  const plan = expectedCheckPlan(flow, { withBefore: Boolean(args.before) });
  /** @type {string[]} */
  const problems = [];
  const allBlocked = new Set();
  /** @type {import('./report.mjs').ExecutedCheck[]} */
  let allChecks = [];
  /** @type {import('./report.mjs').VideoEntry[]} */
  let allVideos = [];
  let recorderCompleted = true;
  let deadlineHit = false;

  const phases = plan.phases;
  try {
    for (const phase of phases) {
      const isBefore = phase === "before";
      const baseUrl = isBefore ? args.before : args.baseUrl;
      const videoPrefix = args.before ? (isBefore ? "before" : "after") : "";
      const readOnly = isBefore || !isLocalhostBase(baseUrl);
      const phaseName = args.before ? phase : "main";
      const { checks, videos, completed, deadlineHit: dh } = await recordPhase({
        baseUrl,
        flow,
        outDir,
        phase: phaseName,
        videoPrefix,
        readOnly,
        runStartedMs,
        problems,
        allBlocked,
      });
      allChecks = allChecks.concat(checks);
      allVideos = allVideos.concat(videos);
      if (!completed) recorderCompleted = false;
      if (dh) deadlineHit = true;
    }
  } catch (err) {
    problems.push(String(err?.message ?? err));
    recorderCompleted = false;
  }

  const evalResult = evaluateVerdict({
    flow,
    checks: allChecks,
    videos: allVideos,
    withBefore: Boolean(args.before),
    recorderCompleted,
    deadlineHit,
    problems,
    blockedHosts: [...allBlocked],
    runStartedMs,
    outDir,
  });

  const md = renderProofMd({
    verdict: evalResult.verdict,
    expectedCount: evalResult.expectedCount,
    executedCount: evalResult.executedCount,
    problems: evalResult.problems,
    flow,
    checks: allChecks,
    videos: allVideos,
    blockedHosts: [...allBlocked],
    phases: args.before ? ["before", "after"] : ["main"],
    meta: {
      pr: args.pr,
      baseUrl: args.baseUrl,
      beforeUrl: args.before,
      prHeadSha,
      shaNote,
      runId,
      date,
    },
    autoNotRepresentative: defaultNotRep(args.baseUrl),
  });

  writeAtomic(proofPath, md);
  releaseLock();

  if (evalResult.verdict === "PASS") {
    console.log(`Proof PASS → ${proofPath}`);
    process.exit(0);
  }
  console.error(`Proof ${evalResult.verdict} → ${proofPath}`);
  process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});