import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { test } from "node:test";
import { normalizeOutDir, archivePreviousOutSafe, acquireRunLock, siblingLockPath } from "../output.mjs";

test("normalizeOutDir strips trailing slashes", () => {
  const base = mkdtempSync(join(tmpdir(), "prove-out-"));
  const nested = join(base, "proof", "run/");
  assert.equal(normalizeOutDir(nested), join(base, "proof", "run"));
});

test("trailing-slash out archives previous PASS output", () => {
  const base = mkdtempSync(join(tmpdir(), "prove-arch-"));
  const out1 = join(base, "proof", "demo");
  const outWithSlash = `${out1}/`;
  mkdirSync(out1, { recursive: true });
  writeFileSync(join(out1, "proof.md"), "PASS\n", "utf8");
  writeFileSync(join(out1, "phone.mp4"), "x", "utf8");

  const normalized = normalizeOutDir(outWithSlash);
  const archived = archivePreviousOutSafe(normalized);
  assert.ok(archived);
  assert.ok(!existsSync(join(out1, "proof.md")));
  assert.ok(existsSync(join(archived, "proof.md")));
  assert.equal(readFileSync(join(archived, "proof.md"), "utf8"), "PASS\n");
});

test("acquireRunLock creates parent directory for fresh default out", () => {
  const base = mkdtempSync(join(tmpdir(), "prove-parent-"));
  const out = join(base, "proof", "tapselo-fresh");
  const lock = acquireRunLock(out);
  assert.ok(existsSync(join(base, "proof")));
  assert.ok(existsSync(siblingLockPath(out)));
  lock.release();
});

test("stale lock removed when pid is dead", () => {
  const base = mkdtempSync(join(tmpdir(), "prove-lock-"));
  const out = join(base, "out");
  const lockPath = siblingLockPath(out);
  writeFileSync(lockPath, "99999999 1\n", "utf8");
  const lock = acquireRunLock(out);
  assert.ok(existsSync(lockPath));
  lock.release();
  assert.ok(!existsSync(lockPath));
});