import { existsSync } from "node:fs";

const MAC_CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const LINUX_CHROME = "/usr/bin/google-chrome";

/** First existing Chrome/Chromium path for Playwright launch (env, Linux, macOS). */
export function resolveChromeExecutable() {
  const candidates = [process.env.CHROME_PATH, LINUX_CHROME, MAC_CHROME].filter(Boolean);
  for (const p of candidates) {
    if (existsSync(p)) return p;
  }
  return undefined;
}

export function chromiumLaunchOptions() {
  const executablePath = resolveChromeExecutable();
  return { headless: true, ...(executablePath ? { executablePath } : {}) };
}
