import { closeSync, existsSync, mkdirSync, openSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/**
 * @param {string} outDir
 */
export function isOutLocked(outDir) {
  return existsSync(join(outDir, ".prove.lock"));
}

/**
 * @param {string} outDir
 */
export function acquireOutLock(outDir) {
  mkdirSync(outDir, { recursive: true });
  const lockPath = join(outDir, ".prove.lock");
  const fd = openSync(lockPath, "wx");
  writeFileSync(fd, String(process.pid));
  return {
    lockPath,
    release() {
      try {
        closeSync(fd);
      } catch {
        /* */
      }
      try {
        rmSync(lockPath);
      } catch {
        /* */
      }
    },
  };
}

/**
 * @param {string} outDir
 */
export function archivePreviousOutSafe(outDir) {
  if (!existsSync(outDir)) return null;
  const names = readdirSync(outDir).filter((n) => n !== ".prove.lock");
  if (names.length === 0) return null;
  const archived = `${outDir}.prev-${Date.now()}`;
  renameSync(outDir, archived);
  mkdirSync(outDir, { recursive: true });
  return archived;
}

export function writeAtomic(file, content) {
  const tmp = `${file}.tmp-${process.pid}`;
  writeFileSync(tmp, content);
  renameSync(tmp, file);
}