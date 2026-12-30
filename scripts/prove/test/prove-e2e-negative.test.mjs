import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import http from "node:http";
import { once } from "node:events";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const FIXTURES = join(ROOT, "test", "fixtures");
const PROVE = join(ROOT, "prove.mjs");
const REPO_ROOT = join(ROOT, "..", "..");

async function listen(port, handler) {
  const server = http.createServer(handler);
  server.listen(port, "127.0.0.1");
  await once(server, "listening");
  return server;
}

/**
 * @param {string[]} proveArgs arguments after prove.mjs
 */
function runProveAsync(proveArgs) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [PROVE, ...proveArgs], {
      cwd: REPO_ROOT,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d) => {
      stdout += d;
    });
    child.stderr.on("data", (d) => {
      stderr += d;
    });
    const timer = setTimeout(() => {
      child.kill("SIGTERM");
      reject(new Error(`prove timed out after 180s\n${stderr}`));
    }, 180_000);
    child.on("error", reject);
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ status: code ?? 1, stdout, stderr });
    });
  });
}

/**
 * @param {string} outDir
 */
function assertOriginOrChromeFailure(outDir) {
  const md = readFileSync(join(outDir, "proof.md"), "utf8");
  const jsonl = existsMaybe(join(outDir, "results.jsonl"));
  assert.notEqual(md.match(/\*\*Verdict:\*\* (\w+)/)?.[1], "PASS");
  const mdHit =
    md.includes("navigation failed or was blocked") ||
    (md.includes("all frame origins allowlisted") && md.includes("❌"));
  let jsonlHit = false;
  if (jsonl) {
    jsonlHit =
      jsonl.includes("navigation failed or was blocked") ||
      (jsonl.includes("all frame origins allowlisted") && jsonl.includes('"ok":false'));
  }
  assert.ok(
    mdHit || jsonlHit,
    `expected chrome-error or origin failure in proof.md or results.jsonl\n${md.slice(0, 800)}`,
  );
}

/**
 * @param {string} p
 */
function existsMaybe(p) {
  try {
    return readFileSync(p, "utf8");
  } catch {
    return null;
  }
}

/**
 * @param {string} flowName
 * @param {number} port
 */
async function proveWithFixture(flowName, port) {
  const outDir = mkdtempSync(join(tmpdir(), `prove-e2e-${flowName}-`));
  try {
    const r = await runProveAsync([
      `http://127.0.0.1:${port}/`,
      flowName,
      "--out",
      outDir,
      "--flow-dir",
      FIXTURES,
    ]);
    return { ...r, outDir };
  } catch (e) {
    rmSync(outDir, { recursive: true, force: true });
    throw e;
  }
}

test("prove CLI: click redirect to foreign host is not PASS", async () => {
  const server = await listen(9888, (req, res) => {
    if (req.url === "/hop") {
      res.writeHead(302, { Location: "http://foreign-proof.invalid/landing" });
      res.end();
      return;
    }
    res.writeHead(200, { "Content-Type": "text/html" });
    res.end('<html><body><a id="foreign-link" href="/hop">go</a></body></html>');
  });

  const { status, outDir } = await proveWithFixture("foreign-click", 9888);
  server.close();
  try {
    assert.notEqual(status, 0, "exit must be non-zero");
    assertOriginOrChromeFailure(outDir);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("prove CLI: delayed redirect to another local port during assertion is not PASS", async () => {
  const base = await listen(9889, (req, res) => {
    res.writeHead(200, { "Content-Type": "text/html" });
    res.end(`<html><body><div id="marker">here</div>
<script>setTimeout(() => { location.href = "http://127.0.0.1:9890/other"; }, 1300);</script>
</body></html>`);
  });
  const other = await listen(9890, (_req, res) => {
    res.writeHead(200, { "Content-Type": "text/html" });
    res.end('<html><body><div id="marker">on other port</div></body></html>');
  });

  const { status, outDir } = await proveWithFixture("delayed-local-redirect", 9889);
  base.close();
  other.close();
  try {
    assert.notEqual(status, 0, "exit must be non-zero");
    assertOriginOrChromeFailure(outDir);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});