import { expect, test } from "@playwright/test";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { parseCsv } from "../src/server/feed/csv.mjs";
import { importFeed, loadImportedFeed } from "../src/server/feed/import.mjs";

const SAMPLE =
  process.env.SERPULIX_FEED_DIR ||
  "C:\\Users\\koush\\Desktop\\WhatApp Doc\\2026-12-23-koushik-wheeler-pacing-feed-sample";
const hasSample = existsSync(join(SAMPLE, "manifest.json"));

function tempDir(prefix: string) {
  return mkdtempSync(join(tmpdir(), prefix));
}

function sha256(buf: Buffer) {
  return createHash("sha256").update(buf).digest("hex");
}

test.describe("sample feed import", () => {
  test.skip(!hasSample, "Sample feed folder not present");

  test("imports the sample manifest row counts and stores IDs as text", async () => {
    const storeDir = tempDir("feed-store-");
    try {
      const result = await importFeed({ feedDir: SAMPLE, storeDir });
      expect(result.accounts).toBe(12);
      expect(result.campaigns).toBe(75);
      expect(result.campaign_day["2025-12"]).toBe(1608);
      expect(result.campaign_day["2026-01"]).toBe(766);
      expect(result.ids_without_data).toEqual(["9000000099"]);

      const loaded = loadImportedFeed(storeDir);
      expect(loaded).not.toBeNull();
      expect(loaded!.accounts).toHaveLength(12);
      expect(typeof loaded!.accounts[0].customer_id).toBe("string");
      expect(loaded!.accounts[0].customer_id).toMatch(/^\d{10}$/);
    } finally {
      rmSync(storeDir, { recursive: true, force: true });
    }
  });

  test("keeps the sample edge cases", async () => {
    const storeDir = tempDir("feed-store-");
    try {
      await importFeed({ feedDir: SAMPLE, storeDir });
      const loaded = loadImportedFeed(storeDir)!;
      const accounts = loaded.accounts as Record<string, string>[];
      const campaigns = loaded.campaigns as Record<string, string>[];
      const campaignDay = loaded.campaign_day as Record<string, Record<string, string>[]>;
      expect(accounts.some((a) => a.data_through === "2026-01-09")).toBe(true);
      expect(accounts.some((a) => a.client_name.includes(" | "))).toBe(true);
      expect(campaigns.some((c) => c.budget_shared === "true")).toBe(true);
      expect(campaigns.some((c) => c.budget_period === "CUSTOM_PERIOD" && c.budget_amount === "")).toBe(true);
      expect(campaigns.some((c) => c.campaign_name.includes(","))).toBe(true);

      const days = [...campaignDay["2025-12"], ...campaignDay["2026-01"]];
      expect(days.some((r) => r.campaign_id === "20299000000")).toBe(true);
      const campaignIds = new Set(campaigns.map((c) => c.campaign_id));
      expect(campaignIds.has("20299000000")).toBe(false);

      const one = days.filter((r) => r.campaign_id === campaigns[0].campaign_id);
      const dates = new Set(one.map((r) => r.date));
      expect(dates.size).toBeGreaterThan(0);
      expect(dates.size).toBeLessThan(62);
    } finally {
      rmSync(storeDir, { recursive: true, force: true });
    }
  });

  test("schema_version other than 1 keeps the previous import", async () => {
    const storeDir = tempDir("feed-store-");
    const feedDir = tempDir("feed-src-");
    try {
      await importFeed({ feedDir: SAMPLE, storeDir });
      cpSync(SAMPLE, feedDir, { recursive: true });
      const manifest = JSON.parse(readFileSync(join(feedDir, "manifest.json"), "utf8"));
      manifest.schema_version = 2;
      writeFileSync(join(feedDir, "manifest.json"), JSON.stringify(manifest));
      await expect(importFeed({ feedDir, storeDir })).rejects.toThrow(/schema_version/);
      expect(loadImportedFeed(storeDir)!.accounts).toHaveLength(12);
    } finally {
      rmSync(storeDir, { recursive: true, force: true });
      rmSync(feedDir, { recursive: true, force: true });
    }
  });

  test("a checksum failure keeps the previous import", async () => {
    const storeDir = tempDir("feed-store-");
    const feedDir = tempDir("feed-src-");
    try {
      await importFeed({ feedDir: SAMPLE, storeDir });
      cpSync(SAMPLE, feedDir, { recursive: true });
      const manifest = JSON.parse(readFileSync(join(feedDir, "manifest.json"), "utf8"));
      const accounts = manifest.files.find((f: { data_set: string }) => f.data_set === "accounts");
      const broken = gzipSync("customer_id,account_name\n1,broken\n");
      const newHash = sha256(broken);
      const newPath = `v1/accounts/${newHash}.csv.gz`;
      writeFileSync(join(feedDir, newPath), broken);
      accounts.path = newPath;
      accounts.sha256 = "0".repeat(64);
      accounts.bytes = broken.length;
      accounts.rows = 1;
      writeFileSync(join(feedDir, "manifest.json"), JSON.stringify(manifest));
      await expect(importFeed({ feedDir, storeDir })).rejects.toThrow(/SHA-256/);
      expect(loadImportedFeed(storeDir)!.accounts).toHaveLength(12);
    } finally {
      rmSync(storeDir, { recursive: true, force: true });
      rmSync(feedDir, { recursive: true, force: true });
    }
  });

  test("a missing month in a later manifest is deleted in one swap", async () => {
    const storeDir = tempDir("feed-store-");
    const feedDir = tempDir("feed-src-");
    try {
      await importFeed({ feedDir: SAMPLE, storeDir });
      cpSync(SAMPLE, feedDir, { recursive: true });
      const manifest = JSON.parse(readFileSync(join(feedDir, "manifest.json"), "utf8"));
      manifest.files = manifest.files.filter((f: { month?: string }) => f.month !== "2025-12");
      writeFileSync(join(feedDir, "manifest.json"), JSON.stringify(manifest));
      await importFeed({ feedDir, storeDir });
      const loaded = loadImportedFeed(storeDir)!;
      expect(loaded.campaign_day["2025-12"]).toBeUndefined();
      expect(loaded.campaign_day["2026-01"]).toHaveLength(766);
    } finally {
      rmSync(storeDir, { recursive: true, force: true });
      rmSync(feedDir, { recursive: true, force: true });
    }
  });
});

test("CSV reader keeps quoted commas and unknown columns", () => {
  const parsed = parseCsv('id,name,extra\n1,"Dealer, West",keep\n');
  expect(parsed.rows[0]).toEqual({ id: "1", name: "Dealer, West", extra: "keep" });
});

test("S3: fixtures and tracked files use made-up names", () => {
  const accounts = readFileSync(join(process.cwd(), "src", "modules", "pacing", "fixtures", "accounts.json"), "utf8");
  expect(accounts).toContain("Sample Dealer 01");
  expect(accounts).not.toMatch(/9000000001/);
});

test("S2: no NEXT_PUBLIC feed key names in tracked app files", () => {
  const example = readFileSync(join(process.cwd(), ".env.example"), "utf8");
  expect(example).not.toMatch(/^NEXT_PUBLIC_/m);
  expect(example).toContain("SERPULIX_FEED_SECRET_ACCESS_KEY=");
  expect(example).not.toMatch(/SERPULIX_FEED_SECRET_ACCESS_KEY=.+/);
});

test("S4: production client bundles do not contain imported sample campaign ids", () => {
  const staticDir = join(process.cwd(), ".next", "static");
  test.skip(!existsSync(staticDir), "Run npm run build first");
  const stack = [staticDir];
  const hits: string[] = [];
  while (stack.length) {
    const dir = stack.pop()!;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) stack.push(full);
      else if (/\.(js|css|html)$/.test(entry.name)) {
        const text = readFileSync(full, "utf8");
        if (text.includes("20299000000") || text.includes("9000000099")) hits.push(full);
      }
    }
  }
  expect(hits).toEqual([]);
});
