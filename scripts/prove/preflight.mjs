import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { resolveChromeExecutable } from "../playwright-chrome.mjs";

export function preflightTools() {
  const errors = [];
  const chrome = resolveChromeExecutable();
  if (!chrome || !existsSync(chrome)) {
    errors.push("Chrome/Chromium not found; set CHROME_PATH");
  }
  const ff = spawnSync("ffmpeg", ["-version"], { encoding: "utf8" });
  if (ff.status !== 0) errors.push("ffmpeg not found on PATH (required for mp4 conversion)");
  return errors;
}