import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { randomBytes, scryptSync } from "node:crypto";
import { MongoClient } from "mongodb";
import { AUTH_COLLECTIONS, buildRoleDocuments } from "../src/server/mongo/auth-mapping.mjs";

const KEY_LEN = 32;
const SCRYPT = { N: 16384, r: 8, p: 1 };

function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, KEY_LEN, SCRYPT);
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString("base64url")}$${hash.toString("base64url")}`;
}

function loadEnvLocal() {
  const file = join(process.cwd(), ".env.local");
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    if (line.trim().startsWith("#")) continue;
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
    if (!m) continue;
    const value = m[2].replace(/^(['"])(.*)\1$/, "$2");
    if (process.env[m[1]] === undefined || process.env[m[1]] === "") process.env[m[1]] = value;
  }
}

/** Ensures roles exist and upserts the Playwright employee and admin users in MongoDB. */
export default async function globalSetup() {
  loadEnvLocal();
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is required for Playwright login (TD-015).");

  const username = process.env.PLAYWRIGHT_USER ?? "playwright";
  const password = process.env.PLAYWRIGHT_PASSWORD ?? "playwright-test-pass";
  const adminUsername = process.env.PLAYWRIGHT_ADMIN_USER ?? "playwright-admin";
  const adminPassword = process.env.PLAYWRIGHT_ADMIN_PASSWORD ?? "playwright-admin-pass";
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 15_000 });
  try {
    await client.connect();
    const db = client.db(process.env.MONGODB_DB || "wheeler_pacing");
    const roles = db.collection<{ _id: string; name: string }>(AUTH_COLLECTIONS.roles);
    const users = db.collection<{ _id: string; username: string; passwordHash: string; roleId: string }>(AUTH_COLLECTIONS.users);
    await roles.bulkWrite(
      buildRoleDocuments().map(({ _id, ...rest }) => ({
        updateOne: { filter: { _id }, update: { $set: rest }, upsert: true },
      })),
    );
    await users.updateOne(
      { _id: "u_playwright" },
      { $set: { username, passwordHash: hashPassword(password), roleId: "emp" } },
      { upsert: true },
    );
    await users.updateOne(
      { _id: "u_playwright_admin" },
      { $set: { username: adminUsername, passwordHash: hashPassword(adminPassword), roleId: "admin" } },
      { upsert: true },
    );
    await users.deleteMany({ username: "Playwright Emp Manager" });
  } finally {
    await client.close();
  }
}
