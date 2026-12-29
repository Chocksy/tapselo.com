import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, utimesSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { test } from "node:test";
import { validateFlow } from "../flow-schema.mjs";
import { evaluateVerdict } from "../report.mjs";

function touchMp4(dir, name, now) {
  const p = join(dir, name);
  writeFileSync(p, "vid");
  utimesSync(p, now / 1000, now / 1000);
}

const baseFlow = {
  doneWhen: "test",
  notChecked: ["x"],
  expectedChecks: { phone: ["a"], desktop: ["a"] },
  pages: [{ path: "/", steps: [{ type: "status", expected: 200, label: "a" }] }],
};

test("validateFlow rejects empty pages", () => {
  const errs = validateFlow({ ...baseFlow, pages: [] }, { withBefore: false });
  assert.ok(errs.some((e) => e.includes("pages")));
});

test("validateFlow rejects unknown step type", () => {
  const flow = {
    ...baseFlow,
    pages: [{ path: "/", steps: [{ type: "visable", label: "a" }] }],
  };
  const errs = validateFlow(flow, { withBefore: false });
  assert.ok(errs.some((e) => e.includes("unknown step")));
});

test("evaluateVerdict INCOMPLETE when checks missing", () => {
  const r = evaluateVerdict({
    flow: baseFlow,
    checks: [],
    videos: [],
    withBefore: false,
    recorderCompleted: true,
    deadlineHit: false,
    problems: [],
    blockedHosts: [],
    runStartedMs: Date.now(),
    outDir: "/tmp/none",
  });
  assert.equal(r.verdict, "INCOMPLETE");
});

test("evaluateVerdict FAIL when after check failed", () => {
  const now = Date.now();
  const outDir = mkdtempSync(join(tmpdir(), "prove-v-"));
  touchMp4(outDir, "phone.mp4", now);
  touchMp4(outDir, "desktop.mp4", now);
  const r = evaluateVerdict({
    flow: baseFlow,
    checks: [
      { phase: "main", profile: "phone", name: "a", ok: false },
      { phase: "main", profile: "desktop", name: "a", ok: true },
    ],
    videos: [
      { phase: "main", profile: "phone", file: "phone.mp4", seconds: 5 },
      { phase: "main", profile: "desktop", file: "desktop.mp4", seconds: 5 },
    ],
    withBefore: false,
    recorderCompleted: true,
    deadlineHit: false,
    problems: [],
    blockedHosts: [],
    runStartedMs: now,
    outDir,
  });
  assert.equal(r.verdict, "FAIL");
});

test("evaluateVerdict PASS when only before phase checks fail", () => {
  const now = Date.now();
  const outDir = mkdtempSync(join(tmpdir(), "prove-v-"));
  for (const f of ["before-phone.mp4", "before-desktop.mp4", "after-phone.mp4", "after-desktop.mp4"]) {
    touchMp4(outDir, f, now);
  }
  const flow = {
    ...baseFlow,
    beforeExpectedChecks: { phone: ["a"], desktop: ["a"] },
    pages: [{ path: "/", steps: [{ type: "status", expected: 200, label: "a" }] }],
  };
  const r = evaluateVerdict({
    flow,
    checks: [
      { phase: "before", profile: "phone", name: "a", ok: false },
      { phase: "before", profile: "desktop", name: "a", ok: false },
      { phase: "after", profile: "phone", name: "a", ok: true },
      { phase: "after", profile: "desktop", name: "a", ok: true },
    ],
    videos: [
      { phase: "before", profile: "phone", file: "before-phone.mp4", seconds: 1 },
      { phase: "before", profile: "desktop", file: "before-desktop.mp4", seconds: 1 },
      { phase: "after", profile: "phone", file: "after-phone.mp4", seconds: 1 },
      { phase: "after", profile: "desktop", file: "after-desktop.mp4", seconds: 1 },
    ],
    withBefore: true,
    recorderCompleted: true,
    deadlineHit: false,
    problems: [],
    blockedHosts: [],
    runStartedMs: now,
    outDir,
  });
  assert.equal(r.verdict, "PASS");
});

test("validateFlow rejects unknown step field", () => {
  const flow = {
    ...baseFlow,
    pages: [{ path: "/", steps: [{ type: "status", expected: 200, label: "a", foo: 1 }] }],
  };
  const errs = validateFlow(flow, { withBefore: false });
  assert.ok(errs.some((e) => e.includes('unknown field "foo"')));
});