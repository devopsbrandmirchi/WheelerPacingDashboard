/**
 * Resets the MongoDB Atlas database and creates the `dealers`, `managers` and `categories` collections (TD-011).
 * `managers` / `categories` are lookup tables of the distinct manager / account-category names on the roster.
 *
 *   npm run seed:mongodb              drop old data, create + load `dealers` (needs MONGODB_URI in .env.local)
 *   npm run seed:mongodb -- --dry-run print counts / fields only; no connection is made
 *
 * Source: the roster of src/modules/budgetSheet/data/budget-sheet.json (produced by `npm run import:budget`;
 * git-ignored because it holds real dealer data). Only nine fields per dealer are stored (see mapping.mjs).
 *
 * Removes ONLY: the Atlas sample database `sample_mflix`, and the earlier managers / accounts / accountBudgets
 * collections inside the target database. Atlas system databases (admin, local, config) are never touched.
 * Idempotent: documents are upserted by _id and stale ones removed. Logs counts only - never the connection string.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { MongoClient } from "mongodb";
import {
  buildCategoryDocuments,
  buildDealerDocuments,
  buildManagerDocuments,
  COLLECTIONS,
  DEALER_FIELDS,
  DEALERS_VALIDATOR,
  LEGACY_COLLECTIONS,
  LOOKUP_VALIDATOR,
} from "../src/server/mongo/mapping.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SNAPSHOT = join(ROOT, "src", "modules", "budgetSheet", "data", "budget-sheet.json");
const DRY_RUN = process.argv.includes("--dry-run");
const SAMPLE_DB = "sample_mflix";

/** Minimal .env.local loader (does not override variables already set in the environment). */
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

if (!existsSync(SNAPSHOT)) {
  console.error("Budget Sheet snapshot not found. Run `npm run import:budget -- \"<path to xlsx>\"` first.");
  process.exit(1);
}
const snapshot = JSON.parse(readFileSync(SNAPSHOT, "utf8"));
const dealers = buildDealerDocuments(snapshot.dealers);
const managers = buildManagerDocuments(snapshot.dealers);
const categories = buildCategoryDocuments(snapshot.dealers);
console.log(`Derived ${dealers.length} dealer documents with fields: _id, ${DEALER_FIELDS.join(", ")}`);
console.log(`Derived ${managers.length} managers and ${categories.length} categories`);

/** The collections to create and load, in order. */
const TARGETS = [
  { name: COLLECTIONS.managers, docs: managers, validator: LOOKUP_VALIDATOR, indexes: [[{ name: 1 }, { unique: true }]] },
  { name: COLLECTIONS.categories, docs: categories, validator: LOOKUP_VALIDATOR, indexes: [[{ name: 1 }, { unique: true }]] },
  {
    name: COLLECTIONS.dealers,
    docs: dealers,
    validator: DEALERS_VALIDATOR,
    indexes: [[{ manager: 1 }, {}], [{ accountStatus: 1 }, {}], [{ googleAdsId: 1 }, {}]],
  },
];

if (DRY_RUN) {
  console.log(`Dry run: would drop database "${SAMPLE_DB}" (if present) and old collections ${LEGACY_COLLECTIONS.join(", ")}; no connection made.`);
  process.exit(0);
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

  const before = (await client.db().admin().listDatabases()).databases.map((d) => d.name);
  console.log("Databases before:", before.join(", "));

  // 1) remove the old data
  if (before.includes(SAMPLE_DB)) {
    await client.db(SAMPLE_DB).dropDatabase();
    console.log(`Dropped database "${SAMPLE_DB}".`);
  } else {
    console.log(`Database "${SAMPLE_DB}" not present; nothing to drop.`);
  }
  const db = client.db(dbName);
  const existing = (await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name);
  for (const legacy of LEGACY_COLLECTIONS) {
    if (existing.includes(legacy)) {
      await db.dropCollection(legacy);
      console.log(`Dropped old collection "${legacy}" in "${dbName}".`);
    }
  }

  // 2) create each collection with a validator and indexes, 3) load it, 4) verify the count
  for (const { name, docs, validator, indexes } of TARGETS) {
    if (!existing.includes(name)) {
      await db.createCollection(name, { validator, validationLevel: "strict" });
      console.log(`Created collection "${name}" with validator.`);
    } else {
      await db.command({ collMod: name, validator, validationLevel: "strict" });
    }
    const collection = db.collection(name);
    for (const [keys, options] of indexes) await collection.createIndex(keys, options);

    await collection.bulkWrite(
      docs.map(({ _id, ...rest }) => ({ updateOne: { filter: { _id }, update: { $set: rest }, upsert: true } })),
      { ordered: false },
    );
    const stale = await collection.deleteMany({ _id: { $nin: docs.map((d) => d._id) } });
    console.log(`${name}: upserted ${docs.length}, removed ${stale.deletedCount} stale`);

    const count = await collection.countDocuments();
    if (count !== docs.length) throw new Error(`Verification failed for ${name}: expected ${docs.length}, found ${count}`);
  }
  const after = (await client.db().admin().listDatabases()).databases.map((d) => d.name);
  const collections = (await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name);
  console.log(`Verified. Databases after: ${after.join(", ")}. Collections in "${dbName}": ${collections.join(", ")}`);
} catch (error) {
  // Print only the message: driver errors can echo connection details.
  console.error("Seed failed:", error instanceof Error ? error.message.replace(/mongodb(\+srv)?:\/\/\S+/g, "<uri>") : "unknown error");
  process.exitCode = 1;
} finally {
  await client.close();
}
