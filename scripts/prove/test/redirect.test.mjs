import assert from "node:assert/strict";
import http from "node:http";
import { once } from "node:events";
import { test } from "node:test";
import { chromium } from "playwright-core";
import { resolveChromeExecutable } from "../../playwright-chrome.mjs";
import {
  assertPageOriginsAllowed,
  buildAllowedHostnames,
  hostResolverRules,
  installNetworkGuard,
} from "../network.mjs";

async function listen(port, handler) {
  const server = http.createServer(handler);
  server.listen(port, "127.0.0.1");
  await once(server, "listening");
  return server;
}

test("redirect to non-allowlisted host does not PASS origin check", async () => {
  const server = await listen(9873, (_req, res) => {
    res.writeHead(302, { Location: "http://evil.example/landing" });
    res.end();
  });

  const baseUrl = "http://127.0.0.1:9873/";
  const allowed = buildAllowedHostnames(baseUrl, []);
  const blocked = new Set();

  const browser = await chromium.launch({
    headless: true,
    executablePath: resolveChromeExecutable() || undefined,
    args: [hostResolverRules(baseUrl, [...allowed])],
  });
  try {
    const context = await browser.newContext();
    await installNetworkGuard(context, baseUrl, allowed, { blocked, readOnly: true });
    const page = await context.newPage();
    await page.goto(baseUrl, { waitUntil: "domcontentloaded", timeout: 10_000 }).catch(() => {});
    const finalUrl = page.url();
    const originCheck = await assertPageOriginsAllowed(page, baseUrl, allowed);
    await context.close();
    assert.equal(originCheck.ok, true, "frame origins must remain allowlisted");
    assert.ok(!finalUrl.includes("evil.example"), "must not land on foreign host");
    if (finalUrl && finalUrl !== "about:blank") {
      assert.equal(new URL(finalUrl).hostname, "127.0.0.1");
    }
  } finally {
    await browser.close();
    server.close();
  }
});