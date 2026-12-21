import "server-only";
import { getDb } from "./client";
import { COLLECTIONS, type DealerDoc, type LookupDoc } from "./mapping.mjs";

export async function getManagers(): Promise<LookupDoc[]> {
  const db = await getDb();
  return db.collection<LookupDoc>(COLLECTIONS.managers).find().sort({ name: 1 }).toArray();
}

export async function getCategories(): Promise<LookupDoc[]> {
  const db = await getDb();
  return db.collection<LookupDoc>(COLLECTIONS.categories).find().sort({ name: 1 }).toArray();
}

/** Typed read helper for the MongoDB `dealers` collection (TD-011). Read-only; not wired into the UI yet. */
export async function getDealers(filter: { manager?: string; accountStatus?: string } = {}): Promise<DealerDoc[]> {
  const db = await getDb();
  return db.collection<DealerDoc>(COLLECTIONS.dealers).find(filter).sort({ _id: 1 }).toArray();
}
