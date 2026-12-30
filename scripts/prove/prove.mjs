#!/usr/bin/env node
/**
 * Video proof runner for Tapselo PRs.
 */

import { existsSync, mkdirSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { loadFlow } from "./load-flow.mjs";
import { validateFlow, expectedCheckPlan } from "./flow-schema.mjs";
import { runRecording } from "./run-recording.mjs";
import {
  acquireRunLock,
  archivePreviousOutSafe,
  normalizeOutDir,
  writeAtomic,
} from "./output.mjs";
import { evaluateVerdict, renderProofMd } from "./report.mjs";
import { preflightTools } from "./preflight.mjs";
import { urlHost } from "./network.mjs";
import { createResultsStore, loadChecksFromJsonl } from "./results-store.mjs";

function usage() {
  console.error(
    `Usage: npm run prove -- <baseUrl> <flow> [--pr <n>] [--out <dir>] [--before <prodBaseUrl>] [--sha <sha>] [--app-dir <path>] [--flow-dir <dir>]`,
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
  let flowDir;
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === "--pr") pr = argv[++i];
    else if (argv[i] === "--out") out = argv[++i];
    else if (argv[i] === "--before") {
      if (i + 1 >= argv.length || argv[i + 1].startsWith("--")) {
        console.error("error: --before requires a URL argument");
        process.exit(2);
      }
      before = argv[++i];
      if (!before?.trim()) {
        console.error("error: --before requires a non-empty URL");
        process.exit(2);
      }
    }     else if (argv[i] === "--sha") sha = argv[++i];
    else if (argv[i] === "--app-dir") appDir = argv[++i];
    else if (argv[i] === "--flow-dir") flowDir = argv[++i];
    else usage();
  }
  return { baseUrl, flowName, pr, out, before, sha, appDir, flowDir };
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
    notes.push("SHA from --app-dir (claimed, not verified against served build)");
    if (dirty.stdout?.trim()) notes.push("app-dir worktree has uncommitted changes");
    if (r.status === 0) return { sha: r.stdout.trim(), note: notes.join("; ") };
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

function renderIncomplete(flow, meta, extraProblems = ["run did not finish"]) {
  return renderProofMd({
    verdict: "INCOMPLETE",
    expectedCount: 0,
    executedCount: 0,
    problems: extraProblems,
    flow: flow ?? { doneWhen: "—", notChecked: [] },
    checks: [],
    videos: [],
    blockedHosts: [],
    phases: [],
    meta,
    autoNotRepresentative: defaultNotRep(meta.baseUrl ?? ""),
  });
}

function defaultNotRep(baseUrl) {
  const auto = [
    "Phone viewport is emulated in headless Chromium, not a physical device.",
    "Analytics and third-party hosts outside the allowlist are blocked during recording.",
  ];
  if (isLocalhostBase(baseUrl)) {
    auto.push(
      "Local `astro preview` static build — not Cloudflare Pages (no Functions, edge headers, or branch deploy URL).",
      "Preview may proxy ANAF/VIES lookups for CUI tools if those pages are exercised (existing site dev-proxy behaviour).",
    );
  } else {
    auto.push(
      "Recording targets a remote origin; Cloudflare edge behaviour and production-only assets may differ from branch preview.",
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
    allBlockedActions,
    resultsStore,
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
      onCheck: (entry) => resultsStore.append({ kind: "check", t: Date.now(), ...entry }),
    });
    checks.push(...result.checks);
    for (const h of result.blocked) allBlocked.add(h);
    for (const a of result.blockedActions ?? []) allBlockedActions.add(a);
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

/** @param {string} outDir */
function beginRunOutput(outDir, flow, meta, problems = []) {
  mkdirSync(outDir, { recursive: true });
  const proofPath = join(outDir, "proof.md");
  writeAtomic(
    proofPath,
    renderIncomplete(flow, meta, problems.length ? problems : ["run did not finish"]),
  );
  return { proofPath, resultsStore: createResultsStore(outDir) };
}

const STUB_FLOW = { doneWhen: "—", notChecked: [] };

/**
 * @param {object} p
 */
function writeFailProofAndExit(p) {
  const { outDir, args, meta, flow, problems, exitCode = 2 } = p;
  /** @type {ReturnType<typeof acquireRunLock> | null} */
  let lock = null;
  try {
    lock = acquireRunLock(outDir);
    const archived = archivePreviousOutSafe(outDir);
    if (archived) console.error(`[prove] archived previous output → ${archived}`);
    mkdirSync(outDir, { recursive: true });
    const proofPath = join(outDir, "proof.md");
    writeAtomic(
      proofPath,
      renderProofMd({
        verdict: "FAIL",
        expectedCount: 0,
        executedCount: 0,
        problems,
        flow: flow ?? STUB_FLOW,
        checks: [],
        videos: [],
        blockedHosts: [],
        blockedActions: [],
        phases: [],
        meta,
        autoNotRepresentative: defaultNotRep(args.baseUrl),
      }),
    );
  } catch (e) {
    console.error(String(e?.message ?? e));
  } finally {
    lock?.release();
  }
  process.exit(exitCode);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const pre = preflightTools();
  if (pre.length) {
    console.error(pre.join("\n"));
    process.exit(2);
  }

  const outDir = normalizeOutDir(args.out ?? defaultOutDir(args.pr));
  const runId = randomUUID();
  const date = new Date().toISOString().slice(0, 10);
  const { sha: prHeadSha, note: shaNote } = resolvePrHeadSha({ sha: args.sha, appDir: args.appDir });
  const meta = {
    pr: args.pr,
    baseUrl: args.baseUrl,
    beforeUrl: args.before,
    prHeadSha,
    shaNote,
    runId,
    date,
  };

  /** @type {Awaited<ReturnType<typeof loadFlow>> | null} */
  let flow = null;
  try {
    flow = await loadFlow(args.flowName, args.flowDir ? { flowDir: args.flowDir } : {});
  } catch (err) {
    console.error(String(err?.message ?? err));
    writeFailProofAndExit({
      outDir,
      args,
      meta,
      flow: STUB_FLOW,
      problems: [`flow not found: ${args.flowName}`, String(err?.message ?? err)],
    });
    return;
  }

  const validationErrors = validateFlow(flow, { withBefore: Boolean(args.before) });
  if (validationErrors.length) {
    console.error("Flow validation failed:\n" + validationErrors.map((e) => `- ${e}`).join("\n"));
    /** @type {ReturnType<typeof acquireRunLock> | null} */
    let lock = null;
    try {
      lock = acquireRunLock(outDir);
      const archived = archivePreviousOutSafe(outDir);
      if (archived) console.error(`[prove] archived previous output → ${archived}`);
      const { proofPath } = beginRunOutput(outDir, flow, meta, [
        "flow validation failed",
        ...validationErrors,
      ]);
      writeAtomic(
        proofPath,
        renderProofMd({
          verdict: "FAIL",
          expectedCount: 0,
          executedCount: 0,
          problems: ["flow validation failed", ...validationErrors],
          flow,
          checks: [],
          videos: [],
          blockedHosts: [],
          blockedActions: [],
          phases: [],
          meta,
          autoNotRepresentative: defaultNotRep(args.baseUrl),
        }),
      );
    } catch (e) {
      console.error(String(e?.message ?? e));
    } finally {
      lock?.release();
    }
    process.exit(2);
  }

  /** @type {ReturnType<typeof acquireRunLock> | null} */
  let lock = null;
  const releaseLock = () => {
    try {
      lock?.release();
    } catch {
      /* */
    }
  };

  process.on("SIGINT", () => {
    console.error("\n[prove] interrupted");
    releaseLock();
    process.exit(130);
  });
  process.on("SIGTERM", () => {
    console.error("\n[prove] terminated");
    releaseLock();
    process.exit(143);
  });

  try {
    lock = acquireRunLock(outDir);
  } catch (e) {
    console.error(`Could not acquire run lock: ${e?.message ?? e}`);
    process.exit(2);
  }

  const archived = archivePreviousOutSafe(outDir);
  if (archived) console.error(`[prove] archived previous output → ${archived}`);

  const runStartedMs = Date.now();
  const { proofPath, resultsStore } = beginRunOutput(outDir, flow, meta);

  const plan = expectedCheckPlan(flow, { withBefore: Boolean(args.before) });
  /** @type {string[]} */
  const problems = [];
  const allBlocked = new Set();
  const allBlockedActions = new Set();
  /** @type {import('./report.mjs').ExecutedCheck[]} */
  let allChecks = [];
  /** @type {import('./report.mjs').VideoEntry[]} */
  let allVideos = [];
  let recorderCompleted = true;
  let deadlineHit = false;

  try {
    for (const phase of plan.phases) {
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
        allBlockedActions,
        resultsStore,
      });
      allChecks = allChecks.concat(checks);
      allVideos = allVideos.concat(videos);
      if (!completed) recorderCompleted = false;
      if (dh) deadlineHit = true;
    }
  } catch (err) {
    problems.push(String(err?.message ?? err));
    recorderCompleted = false;
    resultsStore.append({ kind: "error", t: Date.now(), message: String(err?.message ?? err) });
  }

  const fromJsonl = loadChecksFromJsonl(resultsStore.path);
  if (fromJsonl.length > allChecks.length) allChecks = fromJsonl;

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
    blockedActions: [...allBlockedActions],
    phases: args.before ? ["before", "after"] : ["main"],
    meta,
    autoNotRepresentative: defaultNotRep(args.baseUrl),
  });

  writeAtomic(proofPath, md);
  resultsStore.append({ kind: "verdict", t: Date.now(), verdict: evalResult.verdict });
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