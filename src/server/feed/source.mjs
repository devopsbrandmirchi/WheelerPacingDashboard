import { existsSync, readFileSync } from "node:fs";
import { join, normalize, relative, resolve } from "node:path";

/**
 * @param {string} relPath
 */
export function assertSafeFeedPath(relPath) {
  if (!relPath || relPath.includes("\\") || relPath.startsWith("/") || relPath.includes("..")) {
    throw new Error(`Unsafe feed path: ${relPath}`);
  }
}

/**
 * Local/sample folder. Real S3 download is stubbed until a read-only key exists.
 * @param {{ feedDir?: string }} [options]
 */
export function createFeedSource(options = {}) {
  const feedDir = options.feedDir || process.env.SERPULIX_FEED_DIR || "";
  if (feedDir) {
    const root = resolve(/*turbopackIgnore: true*/ feedDir);
    return {
      kind: "local",
      /**
       * @param {string} relPath
       */
      read(relPath) {
        assertSafeFeedPath(relPath);
        const full = normalize(join(/*turbopackIgnore: true*/ root, relPath));
        const rel = relative(root, full);
        if (rel.startsWith("..")) throw new Error(`Unsafe feed path: ${relPath}`);
        if (!existsSync(/*turbopackIgnore: true*/ full)) throw new Error(`Feed file not found: ${relPath}`);
        return readFileSync(/*turbopackIgnore: true*/ full);
      },
    };
  }

  const hasS3 =
    process.env.SERPULIX_FEED_BUCKET &&
    process.env.SERPULIX_FEED_ACCESS_KEY_ID &&
    process.env.SERPULIX_FEED_SECRET_ACCESS_KEY;
  if (hasS3) {
    return {
      kind: "s3-stub",
      read() {
        throw new Error("S3 feed download is not enabled in this round. Set SERPULIX_FEED_DIR to a local sample folder.");
      },
    };
  }

  throw new Error("Set SERPULIX_FEED_DIR to the sample feed folder. S3 keys are not available yet.");
}
