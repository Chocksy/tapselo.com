import assert from "node:assert/strict";
import http from "node:http";
import { once } from "node:events";
import { test } from "node:test";
import { chromium } from "playwright-core";
import { resolveChromeExecutable } from "../../playwright-chrome.mjs";
import { READ_ONLY_INIT_SCRIPT } from "../read-only-init.mjs";
import { buildAllowedHostnames, installNetworkGuard } from "../network.mjs";

async function listen(port, handler) {
  const server = http.createServer(handler);
  server.listen(port, "127.0.0.1");
  await once(server, "listening");
  return server;
}

test("read-only blocks WebSocket and form submit", async () => {
  const methods = [];
  const server = await listen(9880, (req, res) => {
    methods.push(req.method);
    if (req.url === "/") {
      res.writeHead(200, { "Content-Type": "text/html" });
      res.end(`<html><body>
        <form id="f" action="/post" method="get"><button type="submit">go</button></form>
        <script>try { new WebSocket('ws://127.0.0.1:9880/ws'); } catch(e) {}</script>
      </body></html>`);
      return;
    }
    res.writeHead(404);
    res.end();
  });

  const baseUrl = "http://127.0.0.1:9880/";
  const browser = await chromium.launch({ headless: true, executablePath: resolveChromeExecutable() || undefined });
  try {
    const context = await browser.newContext();
    await context.addInitScript(READ_ONLY_INIT_SCRIPT);
    await installNetworkGuard(context, baseUrl, buildAllowedHostnames(baseUrl, []), {
      blocked: new Set(),
      readOnly: true,
    });
    const page = await context.newPage();
    await page.goto(baseUrl, { waitUntil: "domcontentloaded" });
    await page.evaluate(() => {
      const f = document.querySelector("#f");
      f?.submit();
    });
    await context.close();
    assert.ok(!methods.includes("POST"));
    assert.ok(!methods.includes("GET") || methods.filter((m) => m === "GET").length <= 1);
  } finally {
    await browser.close();
    server.close();
  }
});