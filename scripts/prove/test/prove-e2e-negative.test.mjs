import assert from "node:assert/strict";
import { copyFileSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import http from "node:http";
import { once } from "node:events";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const FLOWS = join(ROOT, "flows");
const PROVE = join(ROOT, "prove.mjs");

async function listen(port, handler) {
  const server = http.createServer(handler);
  server.listen(port, "127.0.0.1");
  await once(server, "listening");
  return server;
}

/**
 * @param {string} flowBaseName fixture json basename without .json
 * @param {number} port
 * @param {string} outDir
 */
function runProve(flowBaseName, port, outDir) {
  const fixture = join(ROOT, "test", "fixtures", `${flowBaseName}.json`);
  const flowFile = join(FLOWS, `${flowBaseName}.json`);
  copyFileSync(fixture, flowFile);
  try {
    return spawnSync(process.execPath, [PROVE, `http://127.0.0.1:${port}/`, flowBaseName, "--out", outDir], {
      cwd: join(ROOT, "..", ".."),
      encoding: "utf8",
      timeout: 180_000,
    });
  } finally {
    rmSync(flowFile, { force: true });
  }
}

function verdictFromOut(outDir) {
  const md = readFileSync(join(outDir, "proof.md"), "utf8");
  const m = md.match(/\*\*Verdict:\*\* (\w+)/);
  return m?.[1] ?? "UNKNOWN";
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

  const outDir = mkdtempSync(join(tmpdir(), "prove-e2e-foreign-"));
  const r = runProve("foreign-click", 9888, outDir);
  server.close();

  assert.notEqual(r.status, 0, `exit code must be non-zero, got ${r.status}\n${r.stderr}`);
  assert.notEqual(verdictFromOut(outDir), "PASS");
});

test("prove CLI: delayed redirect to another local port during assertion is not PASS", async () => {
  const base = await listen(9889, (req, res) => {
    if (req.url?.startsWith("/other")) {
      res.writeHead(200, { "Content-Type": "text/html" });
      res.end("<html><body><h1>other server</h1></body></html>");
      return;
    }
    res.writeHead(200, { "Content-Type": "text/html" });
    res.end(`<html><body><div id="marker">here</div>
<script>setTimeout(() => { location.href = "http://127.0.0.1:9890/other"; }, 300);</script>
</body></html>`);
  });
  const other = await listen(9890, (_req, res) => {
    res.writeHead(200, { "Content-Type": "text/html" });
    res.end("<html><body>other</body></html>");
  });

  const outDir = mkdtempSync(join(tmpdir(), "prove-e2e-delayed-"));
  const r = runProve("delayed-local-redirect", 9889, outDir);
  base.close();
  other.close();

  assert.notEqual(r.status, 0, `exit code must be non-zero, got ${r.status}\n${r.stderr}`);
  assert.notEqual(verdictFromOut(outDir), "PASS");
});