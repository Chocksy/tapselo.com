import assert from "node:assert/strict";
import { test } from "node:test";
import { validateFlow } from "../flow-schema.mjs";
import { evaluateVerdict } from "../report.mjs";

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

test("evaluateVerdict FAIL when check failed", () => {
  const now = Date.now();
  const r = evaluateVerdict({
    flow: baseFlow,
    checks: [{ phase: "main", profile: "phone", name: "a", ok: false }],
    videos: [{ phase: "main", profile: "phone", file: "phone.mp4", seconds: 5 }],
    withBefore: false,
    recorderCompleted: true,
    deadlineHit: false,
    problems: ["main/phone: expected 1 checks, executed 1"],
    blockedHosts: [],
    runStartedMs: now,
    outDir: "/tmp/none",
  });
  assert.equal(r.verdict, "FAIL");
});