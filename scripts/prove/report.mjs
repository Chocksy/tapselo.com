import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { expectedCheckPlan } from "./flow-schema.mjs";

/**
 * @typedef {{ phase: string; profile: string; name: string; ok: boolean; detail?: string }} ExecutedCheck
 * @typedef {{ phase: string; profile: string; file: string; seconds?: number }} VideoEntry
 */

/**
 * @param {object} input
 * @param {Record<string, unknown>} input.flow
 * @param {ExecutedCheck[]} input.checks
 * @param {VideoEntry[]} input.videos
 * @param {{ phase: string; url: string }[]} input.phaseUrls
 * @param {boolean} input.withBefore
 * @param {boolean} input.recorderCompleted
 * @param {boolean} input.deadlineHit
 * @param {string[]} input.problems
 * @param {string[]} input.blockedHosts
 * @param {number} input.runStartedMs
 */
export function evaluateVerdict(input) {
  const plan = expectedCheckPlan(input.flow, { withBefore: input.withBefore });
  const problems = [...input.problems];
  let executedCount = 0;

  if (!input.recorderCompleted) {
    problems.push("recorder did not complete (interrupted or crashed)");
  }
  if (input.deadlineHit) {
    problems.push("60s recording deadline reached before all steps ran");
  }

  for (const phase of plan.phases) {
    for (const profile of ["phone", "desktop"]) {
      const key = `${phase}/${profile}`;
      const expected = plan.perPhaseProfile.get(key) ?? [];
      const actual = input.checks.filter((c) => c.phase === phase && c.profile === profile);
      executedCount += actual.length;
      if (actual.length !== expected.length) {
        problems.push(`${key}: expected ${expected.length} checks, executed ${actual.length}`);
      }
      const remaining = actual.map((c) => c.name);
      for (const name of expected) {
        const i = remaining.indexOf(name);
        if (i < 0) problems.push(`${key}: missing check: ${name}`);
        else remaining.splice(i, 1);
      }
      if (remaining.length) {
        problems.push(`${key}: unexpected check(s): ${remaining.join("; ")}`);
      }
      const prefix = input.withBefore ? (phase === "before" ? "before-" : "after-") : "";
      const videoFile = `${prefix}${profile}.mp4`;
      const vid = input.videos.find((v) => v.phase === phase && v.profile === profile && v.file === videoFile);
      if (!vid || !fileFresh(join(input.outDir ?? "", videoFile), input.runStartedMs)) {
        problems.push(`${key}: video missing or stale: ${videoFile}`);
      }
    }
  }

  const failedAfter = input.checks.filter(
    (c) => !c.ok && (c.phase === "after" || c.phase === "main"),
  );
  let verdict = "PASS";
  if (failedAfter.length) verdict = "FAIL";
  else if (problems.length) verdict = "INCOMPLETE";
  if (plan.total === 0) verdict = "INCOMPLETE";

  return { verdict, problems, expectedCount: plan.total, executedCount, failed: failedAfter };
}

/**
 * @param {string} file
 * @param {number} runStartedMs
 */
function fileFresh(file, runStartedMs) {
  try {
    const st = statSync(file);
    return st.isFile() && st.size > 0 && st.mtimeMs >= runStartedMs - 500;
  } catch {
    return false;
  }
}

/**
 * @param {object} opts
 */
export function renderProofMd(opts) {
  const {
    verdict,
    expectedCount,
    executedCount,
    problems,
    flow,
    checks,
    videos,
    blockedHosts,
    meta,
    autoNotRepresentative,
  } = opts;

  const lines = [
    `# Video proof`,
    ``,
    `**Verdict:** ${verdict}`,
    `**Checks executed:** ${executedCount} of ${expectedCount} expected (${checks.filter((c) => c.ok).length} passed, ${checks.filter((c) => !c.ok).length} failed)`,
    ``,
    `| | |`,
    `|---|---|`,
    `| PR | ${meta.pr ?? "—"} |`,
    `| After URL | ${meta.baseUrl} |`,
  ];
  if (meta.beforeUrl) lines.push(`| Before URL | ${meta.beforeUrl} |`);
  lines.push(`| PR head SHA | ${meta.prHeadSha} |`);
  if (meta.shaNote) lines.push(`| SHA note | ${meta.shaNote} |`);
  lines.push(`| Run ID | ${meta.runId} |`, `| Date | ${meta.date} |`, ``);

  if (problems.length) {
    lines.push(`## Run problems`, ``);
    for (const p of problems) lines.push(`- ${p}`);
    lines.push(``);
  }

  lines.push(`## Done when`, ``, String(flow.doneWhen), ``);

  for (const phase of opts.phases) {
    const title = phase === "main" ? "After (PR build)" : phase === "after" ? "After (PR build)" : "Before (prod)";
    lines.push(`## Checklist — ${title}`, ``);
    const phaseChecks = checks.filter((c) => c.phase === phase);
    if (!phaseChecks.length) lines.push(`- (no checks recorded)`);
    for (const c of phaseChecks) {
      const diffNote = phase === "before" && !c.ok ? " (differs on prod, expected)" : "";
      lines.push(`- ${c.ok ? "✅" : "❌"} [${c.profile}] ${c.name}${c.detail ? ` — ${c.detail}` : ""}${diffNote}`);
    }
    lines.push(``);
  }

  lines.push(`## Videos`, ``);
  for (const v of videos) lines.push(`- ${v.file} (${v.phase}, ${v.profile}${v.seconds != null ? `, ${v.seconds}s` : ""})`);
  lines.push(``);

  if (blockedHosts.length) {
    lines.push(`## Blocked network requests`, ``);
    for (const h of blockedHosts.sort()) lines.push(`- ${h}`);
    lines.push(``);
  }

  lines.push(`## Not representative`, ``);
  for (const n of [...(flow.notRepresentative ?? []), ...autoNotRepresentative]) lines.push(`- ${n}`);
  lines.push(``);

  lines.push(`## Not checked`, ``);
  for (const n of /** @type {string[]} */ (flow.notChecked ?? [])) lines.push(`- ${n}`);
  lines.push(``);

  return lines.join("\n");
}