/**
 * Add or remove a named dashboard user in MongoDB. Passwords are stored hashed.
 *
 *   node scripts/auth-user.mjs add <username> <password> <admin|emp>
 *   node scripts/auth-user.mjs remove <username>
 *
 * Run `npm run seed:auth` first so `roles` and `users` exist. Never commit credentials.
 */
import { randomBytes, scryptSync } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { MongoClient } from "mongodb";
import { AUTH_COLLECTIONS, isRoleId } from "../src/server/mongo/auth-mapping.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const KEY_LEN = 32;
const SCRYPT = { N: 16384, r: 8, p: 1 };

function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, KEY_LEN, SCRYPT);
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString("base64url")}$${hash.toString("base64url")}`;
}

function loadEnvLocal() {
  const file = join(ROOT, ".env.local");
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    if (line.trim().startsWith("#")) continue;
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
    if (!m) continue;
    const value = m[2].replace(/^(['"])(.*)\1$/, "$2");
    if (process.env[m[1]] === undefined || process.env[m[1]] === "") process.env[m[1]] = value;
  }
}

const [command, username, password, roleId] = process.argv.slice(2);
if (!command || !username || (command === "add" && (!password || !isRoleId(roleId)))) {
  console.error("Usage: node scripts/auth-user.mjs add <username> <password> <admin|emp>");
  console.error("       node scripts/auth-user.mjs remove <username>");
  process.exit(1);
}

loadEnvLocal();
const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("MONGODB_URI is not set.");
  process.exit(1);
}

const client = new MongoClient(uri, { serverSelectionTimeoutMS: 15_000 });
try {
  await client.connect();
  const users = client.db(process.env.MONGODB_DB || "wheeler_pacing").collection(AUTH_COLLECTIONS.users);
  const existing = await users.findOne({ username: { $regex: `^${username.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" } });

  if (command === "add") {
    const doc = {
      _id: existing?._id ?? `u_${Date.now().toString(36)}`,
      username: username.trim(),
      passwordHash: hashPassword(password),
      roleId,
    };
    await users.updateOne({ _id: doc._id }, { $set: { username: doc.username, passwordHash: doc.passwordHash, roleId: doc.roleId } }, { upsert: true });
    console.log(`Saved user ${doc.username} (${doc.roleId})`);
  } else if (command === "remove") {
    if (!existing) {
      console.error(`No user named ${username}`);
      process.exit(1);
    }
    await users.deleteOne({ _id: existing._id });
    console.log(`Removed user ${username}`);
  } else {
    console.error(`Unknown command: ${command}`);
    process.exit(1);
  }
} catch (error) {
  console.error("auth-user failed:", error instanceof Error ? error.message.replace(/mongodb(\+srv)?:\/\/\S+/g, "<uri>") : "unknown error");
  process.exitCode = 1;
} finally {
  await client.close();
}
