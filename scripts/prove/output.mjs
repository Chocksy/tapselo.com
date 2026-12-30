import {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";

/** @param {string} out */
export function normalizeOutDir(out) {
  let p = resolve(out);
  p = p.replace(/[/\\]+$/, "");
  return p;
}

export function siblingLockPath(outDir) {
  return `${normalizeOutDir(outDir)}.lock`;
}

/**
 * @param {string} lockPath
 */
function lockIsStale(lockPath) {
  try {
    const raw = readFileSync(lockPath, "utf8");
    const [pidStr] = raw.split(/\s+/);
    const pid = Number(pidStr);
    if (!Number.isFinite(pid)) return true;
    try {
      process.kill(pid, 0);
      return false;
    } catch {
      return true;
    }
  } catch {
    return true;
  }
}

/**
 * @param {string} outDir
 */
export function acquireRunLock(outDir) {
  const lockPath = siblingLockPath(outDir);
  mkdirSync(dirname(lockPath), { recursive: true });

  if (existsSync(lockPath) && !lockIsStale(lockPath)) {
    const err = new Error(`another prove run holds lock: ${lockPath}`);
    // @ts-expect-error code
    err.code = "ELOCKED";
    throw err;
  }
  if (existsSync(lockPath)) {
    renameSync(lockPath, `${lockPath}.stale-${process.pid}-${Date.now()}`);
  }

  let fd;
  try {
    fd = openSync(lockPath, "wx");
  } catch (e) {
  // @ts-expect-error code
    if (e?.code === "EEXIST") {
      const err = new Error(`another prove run holds lock: ${lockPath}`);
      // @ts-expect-error code
      err.code = "ELOCKED";
      throw err;
    }
    throw e;
  }
  writeFileSync(fd, `${process.pid} ${Date.now()}\n`);
  return {
    lockPath,
    release() {
      try {
        closeSync(fd);
      } catch {
        /* */
      }
      try {
        unlinkSync(lockPath);
      } catch {
        /* */
      }
    },
  };
}

/**
 * @param {string} outDir normalized
 */
export function archivePreviousOutSafe(outDir) {
  if (!existsSync(outDir)) return null;
  const names = readdirSync(outDir);
  if (names.length === 0) return null;
  const parent = dirname(outDir);
  const base = outDir.slice(parent.length + 1);
  const archived = join(parent, `${base}.prev-${Date.now()}`);
  renameSync(outDir, archived);
  mkdirSync(outDir, { recursive: true });
  return archived;
}

export function writeAtomic(file, content) {
  const tmp = `${file}.tmp-${process.pid}`;
  writeFileSync(tmp, content);
  renameSync(tmp, file);
}