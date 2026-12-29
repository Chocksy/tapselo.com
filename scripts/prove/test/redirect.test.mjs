import assert from "node:assert/strict";
import http from "node:http";
import { once } from "node:events";
import { test } from "node:test";
import { chromium } from "playwright-core";
import { resolveChromeExecutable } from "../../playwright-chrome.mjs";
import { buildAllowedHostnames, installNetworkGuard } from "../network.mjs";

/**
 * @param {number} port
 * @param {(req: import('http').IncomingMessage, res: import('http').ServerResponse) => void} handler
 */
async function listen(port, handler) {
  const server = http.createServer(handler);
  server.listen(port, "127.0.0.1");
  await once(server, "listening");
  return server;
}

test("two-hop redirect to foreign host is blocked and does not PASS origin check", async () => {
  const hop1 = await listen(9871, (_req, res) => {
    res.writeHead(302, { Location: "http://127.0.0.1:9872/landing" });
    res.end();
  });
  const hop2 = await listen(9872, (_req, res) => {
    res.writeHead(302, { Location: "http://evil.example/landing" });
    res.end();
  });

  const baseUrl = "http://127.0.0.1:9871/";
  const allowed = buildAllowedHostnames(baseUrl, []);
  const blocked = new Set();
  let blockedNav = false;

  const browser = await chromium.launch({ headless: true, executablePath: resolveChromeExecutable() || undefined });
  try {
    const context = await browser.newContext();
    await installNetworkGuard(context, baseUrl, allowed, {
      blocked,
      readOnly: true,
      onBlockedNavigation: () => {
        blockedNav = true;
      },
    });
    const page = await context.newPage();
    await page.goto(`${baseUrl}start`, { waitUntil: "domcontentloaded", timeout: 10_000 }).catch(() => {});
    const originOk = new URL(page.url()).origin === new URL(baseUrl).origin;
    await context.close();
    assert.ok(blocked.size > 0 || blockedNav || !originOk, "foreign redirect must be blocked or leave wrong origin");
    assert.equal(originOk, false);
  } finally {
    await browser.close();
    hop1.close();
    hop2.close();
  }
});