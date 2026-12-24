/**
 * Creates MongoDB `roles` (admin, emp) and `users` collections (TD-015).
 * Does not create passwords and does not touch dealers / managers / categories.
 *
 *   npm run seed:auth
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { MongoClient } from "mongodb";
import { AUTH_COLLECTIONS, buildRoleDocuments, ROLES_VALIDATOR, USERS_VALIDATOR } from "../src/server/mongo/auth-mapping.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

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

loadEnvLocal();
const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || "wheeler_pacing";
if (!uri) {
  console.error("MONGODB_URI is not set. Add it to .env.local (git-ignored) or the environment, then re-run.");
  process.exit(1);
}

const client = new MongoClient(uri, { serverSelectionTimeoutMS: 15_000 });
try {
  await client.connect();
  const db = client.db(dbName);
  const existing = (await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name);

  if (!existing.includes(AUTH_COLLECTIONS.roles)) {
    await db.createCollection(AUTH_COLLECTIONS.roles, { validator: ROLES_VALIDATOR, validationLevel: "strict" });
    console.log('Created collection "roles".');
  } else {
    await db.command({ collMod: AUTH_COLLECTIONS.roles, validator: ROLES_VALIDATOR, validationLevel: "strict" });
  }
  if (!existing.includes(AUTH_COLLECTIONS.users)) {
    await db.createCollection(AUTH_COLLECTIONS.users, { validator: USERS_VALIDATOR, validationLevel: "strict" });
    console.log('Created collection "users".');
  } else {
    await db.command({ collMod: AUTH_COLLECTIONS.users, validator: USERS_VALIDATOR, validationLevel: "strict" });
  }

  const roles = db.collection(AUTH_COLLECTIONS.roles);
  const users = db.collection(AUTH_COLLECTIONS.users);
  await roles.createIndex({ name: 1 }, { unique: true });
  await users.createIndex({ username: 1 }, { unique: true });
  await users.createIndex({ roleId: 1 });

  const roleDocs = buildRoleDocuments();
  await roles.bulkWrite(
    roleDocs.map(({ _id, ...rest }) => ({ updateOne: { filter: { _id }, update: { $set: rest }, upsert: true } })),
  );

  const roleCount = await roles.countDocuments();
  const userCount = await users.countDocuments();
  console.log(`roles: ${roleCount} (admin, emp). users: ${userCount}.`);
} catch (error) {
  console.error("Auth seed failed:", error instanceof Error ? error.message.replace(/mongodb(\+srv)?:\/\/\S+/g, "<uri>") : "unknown error");
  process.exitCode = 1;
} finally {
  await client.close();
}
