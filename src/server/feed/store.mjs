import { cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

export function defaultStoreDir() {
  return process.env.SERPULIX_FEED_STORE || join(process.cwd(), ".data", "feed");
}

/**
 * @param {string} storeDir
 */
export function readState(storeDir) {
  const path = join(storeDir, "state.json");
  if (!existsSync(path)) return null;
  return JSON.parse(readFileSync(path, "utf8"));
}

/**
 * @param {string} storeDir
 * @param {string} name
 */
export function readJson(storeDir, name) {
  return JSON.parse(readFileSync(join(storeDir, name), "utf8"));
}

/**
 * Atomic directory swap. A reader never sees a half-written import.
 * @param {string} storeDir
 * @param {string} stagingDir
 */
export function swapStore(storeDir, stagingDir) {
  mkdirSync(dirname(storeDir), { recursive: true });
  const backup = `${storeDir}.prev`;
  rmSync(backup, { recursive: true, force: true });
  if (existsSync(storeDir)) renameSync(storeDir, backup);
  try {
    renameSync(stagingDir, storeDir);
  } catch (err) {
    if (existsSync(backup) && !existsSync(storeDir)) renameSync(backup, storeDir);
    throw err;
  }
  rmSync(backup, { recursive: true, force: true });
}

/**
 * @param {string} dir
 * @param {string} name
 * @param {unknown} data
 */
export function writeJson(dir, name, data) {
  const path = join(dir, name);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(data), "utf8");
}

/**
 * Copy a previously imported gzip into staging when the path is unchanged.
 * @param {string} fromStore
 * @param {string} stagingDir
 * @param {string} relGzip
 */
export function copyExistingGzip(fromStore, stagingDir, relGzip) {
  const src = join(fromStore, "raw", relGzip);
  const dest = join(stagingDir, "raw", relGzip);
  mkdirSync(dirname(dest), { recursive: true });
  cpSync(src, dest);
}
