# PR video proof (`npm run prove`)

Records short H.264 screen videos (phone + desktop) of a declarative **flow** against a running site build, plus assertion screenshots and a `proof.md` checklist with a strict **PASS / FAIL / INCOMPLETE** verdict.

## Prerequisites

- **Node** ≥ 22 (same as the repo).
- **Chrome or Chromium**: set `CHROME_PATH` if not on the default Linux/macOS paths (`scripts/playwright-chrome.mjs`).
- **ffmpeg** on `PATH` (converts Playwright `.webm` to H.264 `.mp4`).
- **Playwright ffmpeg helper** (one-time, for in-browser capture):  
  `node node_modules/playwright-core/cli.js install ffmpeg`

Preflight checks **chrome** and **system ffmpeg** before recording.

## Typical workflow for a PR branch

1. Check out and build the PR branch (separate worktree is fine).
2. `npm ci && npm run build && npm run preview` (default **http://localhost:4321**).
3. From the branch that contains this tooling:

```bash
npm run prove -- http://localhost:4321 tort-148 --pr 148 --app-dir ../tapselo-w53
```

Use `--app-dir` (or `--sha`) so **PR head SHA** in `proof.md` refers to the build under test, not the tooling checkout.

### Output directory

- Default: `./proof/tapselo-<pr>/` (or `/workspace/proof/...` when `/workspace` exists).
- **Lock**: only one run per `--out` at a time (`.prove.lock`).
- **Reruns**: existing output is moved to `<out>.prev-<timestamp>`; `proof.md` is written as **INCOMPLETE** immediately, then replaced with the final verdict.
- Videos are recorded in a fresh temp dir; stale `.webm` folders and old `.mp4` files are removed before capture.

### Verdict

**PASS** only if:

- Every expected check (declared in the flow’s `expectedChecks.phone` / `expectedChecks.desktop`, per phase) was executed exactly once per profile,
- All checks passed,
- The recorder completed,
- Fresh videos exist for this run.

Anything else is **FAIL** or **INCOMPLETE**; exit code is non-zero unless the verdict is **PASS**.

### `--before` (prod comparison)

```bash
npm run prove -- http://localhost:4321 my-flow --pr 99 --before https://tapselo.com --app-dir ../pr-build
```

Produces `before-*.mp4` and `after-*.mp4` with separate checklists. The **before** phase is **read-only** (GET/HEAD only; no clicks; workers/WebSockets/EventSource/sendBeacon blocked; all form submits including `submit()` / `requestSubmit()` blocked). Use `beforeExpectedChecks` and per-step `before: "absent"|"skip"` so prod diffs do not fail the run.

### Network policy

- Allowlist: **base URL origin**, optional `allowedHosts` in the flow, plus loopback names for resolver rules.
- Other hosts are blocked; blocked hosts appear under **Blocked network requests** in `proof.md`.
- Blocked **navigation** fails the run.
- Non-allowlisted hosts are blocked via Chromium host-resolver rules; after each navigation/action all frame origins must stay allowlisted.

## Flow files (JSON only)

`scripts/prove/flows/<name>.json` must include:

| Field | Purpose |
|--------|---------|
| `doneWhen` | Plain-language success sentence |
| `notChecked` | Required array (use `[]` if empty) |
| `notRepresentative` | Optional; merged with automatic notes |
| `expectedChecks.phone` / `.desktop` | Exact assertion `label` strings the flow will run on that profile |
| `pages` | Paths and steps (`scroll`, `wait`, assertions, …) |

Run `npm run test:prove` for verdict/schema unit tests.

## Timing (order of magnitude)

One **prove** run (both viewports, ffmpeg): often **1.5–3 minutes**. **`npm run build`** for this site is often **1–3 minutes** on a VM.

## Caveats

- Local preview is **not** Cloudflare Pages (see **Not representative** in every report).
- Flows that hit **CUI / ANAF tools** may still trigger the site’s **dev proxy** to live ANAF/VIES when those pages are exercised — the browser guard does not disable that server-side proxy.
- `proof/` is gitignored — do not commit videos or screenshots.