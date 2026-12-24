import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { gunzipSync } from "node:zlib";
import { parseCsv } from "./csv.mjs";
import { createFeedSource } from "./source.mjs";
import { copyExistingGzip, defaultStoreDir, readJson, readState, swapStore, writeJson } from "./store.mjs";

/**
 * @param {Buffer} bytes
 */
function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

/**
 * @param {unknown} manifest
 */
function parseManifest(manifest) {
  if (!manifest || typeof manifest !== "object") throw new Error("manifest.json is not an object");
  const m = /** @type {Record<string, unknown>} */ (manifest);
  if (m.schema_version !== 1) {
    const err = new Error(`Unsupported schema_version ${String(m.schema_version)}; keeping the previous import.`);
    err.code = "SCHEMA";
    throw err;
  }
  if (!Array.isArray(m.files) || m.files.length === 0) throw new Error("manifest.json has no files");
  return m;
}

/**
 * @param {Buffer} gzipBytes
 * @param {{ sha256: string, rows: number, bytes?: number, path: string }} file
 */
function verifyGzip(gzipBytes, file) {
  if (typeof file.bytes === "number" && gzipBytes.length !== file.bytes) {
    throw new Error(`Byte length mismatch for ${file.path}: expected ${file.bytes}, got ${gzipBytes.length}`);
  }
  const digest = sha256(gzipBytes);
  if (digest !== file.sha256) {
    throw new Error(`SHA-256 mismatch for ${file.path}`);
  }
  const text = gunzipSync(gzipBytes).toString("utf8");
  const parsed = parseCsv(text);
  if (parsed.rows.length !== file.rows) {
    throw new Error(`Row count mismatch for ${file.path}: expected ${file.rows}, got ${parsed.rows.length}`);
  }
  return parsed.rows;
}

/**
 * @param {{ storeDir?: string, feedDir?: string, source?: { read: (path: string) => Buffer } }} [options]
 */
export async function importFeed(options = {}) {
  const storeDir = options.storeDir || defaultStoreDir();
  const source = options.source || createFeedSource({ feedDir: options.feedDir });
  const previous = readState(storeDir);
  const previousPaths = new Set((previous?.files ?? []).map((f) => f.path));

  const manifestBuf = source.read("manifest.json");
  const manifest = parseManifest(JSON.parse(manifestBuf.toString("utf8")));
  const files = /** @type {Array<{ data_set: string, path: string, rows: number, bytes?: number, sha256: string, month?: string }>} */ (
    manifest.files
  );

  const stagingDir = `${storeDir}.next`;
  rmSync(stagingDir, { recursive: true, force: true });
  mkdirSync(stagingDir, { recursive: true });

  try {
    /** @type {Record<string, string>[]} */
    let accounts = [];
    /** @type {Record<string, string>[]} */
    let campaigns = [];
    /** @type {Record<string, Record<string, string>[]>} */
    const campaignDay = {};

    for (const file of files) {
      const unchanged = previousPaths.has(file.path) && existsSync(join(storeDir, "raw", file.path));
      /** @type {Buffer} */
      let gzipBytes;
      if (unchanged) {
        copyExistingGzip(storeDir, stagingDir, file.path);
        gzipBytes = readFileSync(join(stagingDir, "raw", file.path));
      } else {
        gzipBytes = source.read(file.path);
        const dest = join(stagingDir, "raw", file.path);
        mkdirSync(dirname(dest), { recursive: true });
        writeFileSync(dest, gzipBytes);
      }
      const rows = verifyGzip(gzipBytes, file);
      if (file.data_set === "accounts") accounts = rows;
      else if (file.data_set === "campaigns") campaigns = rows;
      else if (file.data_set === "campaign_day") {
        if (!file.month) throw new Error(`campaign_day file ${file.path} is missing month`);
        campaignDay[file.month] = rows;
      } else {
        throw new Error(`Unknown data_set ${file.data_set}`);
      }
    }

    if (accounts.length === 0 && !files.some((f) => f.data_set === "accounts")) {
      throw new Error("manifest.json has no accounts file");
    }
    if (!files.some((f) => f.data_set === "campaigns")) throw new Error("manifest.json has no campaigns file");

    writeJson(stagingDir, "accounts.json", accounts);
    writeJson(stagingDir, "campaigns.json", campaigns);
    for (const [month, rows] of Object.entries(campaignDay)) {
      writeJson(stagingDir, join("campaign_day", `${month}.json`), rows);
    }
    writeJson(stagingDir, "state.json", {
      schema_version: 1,
      generated_at: manifest.generated_at ?? null,
      sample: Boolean(manifest.sample),
      ids_without_data: Array.isArray(manifest.ids_without_data) ? manifest.ids_without_data.map(String) : [],
      files: files.map((f) => ({
        data_set: f.data_set,
        path: f.path,
        month: f.month ?? null,
        sha256: f.sha256,
        rows: f.rows,
      })),
      imported_at: new Date().toISOString(),
    });

    swapStore(storeDir, stagingDir);
    return {
      ok: true,
      storeDir,
      generated_at: manifest.generated_at ?? null,
      accounts: accounts.length,
      campaigns: campaigns.length,
      campaign_day: Object.fromEntries(Object.entries(campaignDay).map(([month, rows]) => [month, rows.length])),
      ids_without_data: Array.isArray(manifest.ids_without_data) ? manifest.ids_without_data : [],
    };
  } catch (err) {
    rmSync(stagingDir, { recursive: true, force: true });
    throw err;
  }
}

export function loadImportedFeed(storeDir = defaultStoreDir()) {
  const state = readState(storeDir);
  if (!state) return null;
  const accounts = readJson(storeDir, "accounts.json");
  const campaigns = readJson(storeDir, "campaigns.json");
  /** @type {Record<string, unknown>} */
  const campaign_day = {};
  for (const file of state.files ?? []) {
    if (file.data_set === "campaign_day" && file.month) {
      campaign_day[file.month] = readJson(storeDir, join("campaign_day", `${file.month}.json`));
    }
  }
  return { state, accounts, campaigns, campaign_day };
}
