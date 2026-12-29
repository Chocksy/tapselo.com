# PR video proof (`npm run prove`)

Records short H.264 screen videos (phone + desktop) of a declarative **flow** against a running site build, plus assertion screenshots and a `proof.md` checklist. Intended for PRs where Cloudflare Pages does not deploy branch previews (only `main`).

## Prerequisites

- **Node** ≥ 22 (same as the repo).
- **Chrome or Chromium** for Playwright: set `CHROME_PATH` if not at `/usr/bin/google-chrome` (Linux) or `/Applications/Google Chrome.app/...` (macOS).
- **ffmpeg** on `PATH` (converts Playwright `.webm` to H.264 `.mp4` after recording).
- **Playwright’s ffmpeg helper** for in-browser video capture (one-time):  
  `node node_modules/playwright-core/cli.js install ffmpeg`

## Typical workflow for a PR branch

1. Check out and build the PR branch, e.g. `feat/w53-tort-snippet`.
2. `npm ci && npm run build && npm run preview` (serves `dist/` at **http://localhost:4321** by default).
3. From any branch that contains this tooling, run:

```bash
npm run prove -- http://localhost:4321 tort-148 --pr 148 --app-dir ../tapselo-w53
```

Point `--app-dir` at the PR branch checkout so `proof.md` records that branch’s **PR head SHA** (or pass `--sha` explicitly). Without either, the SHA line reads `unknown (pass --sha or --app-dir)`.

Output defaults to `./proof/tapselo-148/` (or `/workspace/proof/tapselo-148/` when `/workspace` exists): `phone.mp4`, `desktop.mp4`, `screenshots/`, and `proof.md`. Exit code is non-zero if any assertion fails (videos and `proof.md` are still written).

Optional comparison against production (bug fixes):

```bash
npm run prove -- http://localhost:4321 my-flow --pr 99 --before https://tapselo.com
```

This adds `before-*.mp4` (prod) and `after-*.mp4` (your base URL).

Custom output directory: `--out /path/to/dir`.

## Timing (order of magnitude)

On a Linux VM with local preview, one **prove** run (both viewports, ~10 assertions, ffmpeg) is usually **under 2 minutes** wall-clock, excluding `npm run build`. A full **`npm run build`** for this site is often **1–3 minutes** depending on CPU; add ~5 s for preview startup.

## Flow files

Flows live in `scripts/prove/flows/<name>.json` (or `.ts` exporting `default`). Each flow defines `doneWhen`, optional `notChecked`, and `pages` with `path` and `steps` (`scroll`, `click`, `wait`, and assertion steps). See `tort-148.json` for PR #148.

`proof/` is gitignored — do not commit videos or screenshots.