#!/usr/bin/env node
/**
 * Video proof runner for Tapselo PRs.
 * Usage: npm run prove -- <baseUrl> <flow> [--pr <n>] [--out <dir>] [--before <prodBaseUrl>]
 */

import { existsSync } from "node:fs";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { loadFlow } from "./load-flow.mjs";
import { runRecording } from "./run-recording.mjs";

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
  if (opts.sha) return opts.sha;
  if (opts.appDir) {
    const r = spawnSync("git", ["rev-parse", "HEAD"], { cwd: opts.appDir, encoding: "utf8" });
    if (r.status === 0) return r.stdout.trim();
  }
  return "unknown (pass --sha or --app-dir)";
}

/**
 * @param {import('./load-flow.mjs').AssertionResult[]} results
 * @param {object} meta
 */
function writeProofMd(results, meta) {
  const lines = [
    `# Video proof`,
    ``,
    `| | |`,
    `|---|---|`,
    `| PR | ${meta.pr ?? "—"} |`,
    `| Base URL | ${meta.baseUrl} |`,
    `| PR head SHA | ${meta.prHeadSha} |`,
    `| Date | ${meta.date} |`,
    ``,
    `## Done when`,
    ``,
    meta.doneWhen,
    ``,
    `## Checklist`,
    ``,
  ];
  for (const r of results) {
    lines.push(`- ${r.ok ? "✅" : "❌"} ${r.label}${r.detail ? ` — ${r.detail}` : ""}`);
  }
  lines.push(``, `## Not checked`, ``);
  if (meta.notChecked.length === 0) lines.push(`nothing`);
  else for (const item of meta.notChecked) lines.push(`- ${item}`);
  lines.push(``);
  if (meta.videos.length) {
    lines.push(`## Videos`, ``);
    for (const v of meta.videos) lines.push(`- ${v}`);
    lines.push(``);
  }
  return lines.join("\n");
}

const PHONE = { name: "phone", width: 390, height: 844, isMobile: true, hasTouch: true };
const DESKTOP = { name: "desktop", width: 1440, height: 900, isMobile: false, hasTouch: false };

/**
 * @param {string} baseUrl
 * @param {import('./load-flow.mjs').FlowFile} flow
 * @param {string} outDir
 * @param {string} prefix "" | "after-" | "before-"
 */
async function recordPair(baseUrl, flow, outDir, prefix) {
  mkdirSync(outDir, { recursive: true });
  const screenshotsDir = join(outDir, "screenshots", prefix.replace(/-$/, "") || "main");
  /** @type {import('./load-flow.mjs').AssertionResult[]} */
  const allAssertions = [];

  for (const profile of [PHONE, DESKTOP]) {
    const mp4 = join(outDir, `${prefix}${profile.name}.mp4`);
    const { assertions } = await runRecording({
      baseUrl,
      flow,
      profile,
      videoPath: mp4,
      screenshotDir: join(screenshotsDir, profile.name),
    });
    for (const a of assertions) {
      allAssertions.push({ ...a, label: `[${profile.name}] ${a.label}` });
    }
  }
  return allAssertions;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const flow = await loadFlow(args.flowName);
  const outDir = args.out ?? defaultOutDir(args.pr);
  mkdirSync(outDir, { recursive: true });

  const prHeadSha = resolvePrHeadSha({ sha: args.sha, appDir: args.appDir });
  const date = new Date().toISOString().slice(0, 10);

  /** @type {import('./load-flow.mjs').AssertionResult[]} */
  let assertions = await recordPair(args.baseUrl, flow, outDir, args.before ? "after-" : "");

  if (args.before) {
    await recordPair(args.before, flow, outDir, "before-");
  }

  const videos = [];
  if (args.before) {
    videos.push("before-phone.mp4", "before-desktop.mp4", "after-phone.mp4", "after-desktop.mp4");
  } else {
    videos.push("phone.mp4", "desktop.mp4");
  }

  const proofPath = join(outDir, "proof.md");
  const md = writeProofMd(assertions, {
    pr: args.pr,
    baseUrl: args.baseUrl,
    prHeadSha,
    date,
    doneWhen: flow.doneWhen,
    notChecked: flow.notChecked ?? [],
    videos,
  });
  writeFileSync(proofPath, md, "utf8");

  const failed = assertions.filter((a) => !a.ok);
  if (failed.length) {
    console.error(`Proof FAILED (${failed.length} assertion(s)). See ${proofPath}`);
    process.exit(1);
  }
  console.log(`Proof OK → ${proofPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});