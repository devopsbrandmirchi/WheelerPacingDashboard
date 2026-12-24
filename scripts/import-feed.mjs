/**
 * Import the Serpulix sample/local feed into the git-ignored store.
 * Reads SERPULIX_FEED_DIR (and other names) from the environment or `.env.local`.
 * Does not print secrets. Does not write feed rows into the repository.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { importFeed } from "../src/server/feed/import.mjs";

function loadEnvLocal() {
  const path = join(process.cwd(), ".env.local");
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

loadEnvLocal();

try {
  const result = await importFeed();
  console.log(
    JSON.stringify(
      {
        ok: result.ok,
        generated_at: result.generated_at,
        accounts: result.accounts,
        campaigns: result.campaigns,
        campaign_day: result.campaign_day,
        ids_without_data: result.ids_without_data,
      },
      null,
      2,
    ),
  );
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
}
