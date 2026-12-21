/**
 * Pure, dependency-free mapping from the Budget Sheet snapshot roster to the MongoDB `dealers` collection (TD-011).
 * No network, no framework imports, so it can be used by `scripts/seed-mongodb.mjs` (plain Node) and the
 * TypeScript app, and unit-tested without a database.
 *
 * Only the nine roster fields are stored (plus `_id`). Campaign rows, remarks and warnings are NOT stored.
 * Empty cells stay `null`; values are copied exactly as they appear in the sheet.
 *
 * @typedef {{ id: string; name: string; manager: string | null; category: string | null; googleAdsId: string | null;
 *   accountPresentIn: string | null; ga4PropertyId: string | null; homePage: string | null;
 *   monthlyBudget: number | null; status: string | null }} SnapshotDealer
 * @typedef {{ _id: string; dealerName: string; manager: string | null; category: string | null;
 *   googleAdsId: string | null; accountPresentIn: string | null; ga4PropertyId: string | null;
 *   homePageLink: string | null; budget: number | null; accountStatus: string | null }} DealerDoc
 */

export const COLLECTIONS = { dealers: "dealers", managers: "managers", categories: "categories" };

/** Collections created by the earlier (superseded) fixture-based seed; dropped by the seed script if present. */
export const LEGACY_COLLECTIONS = ["accounts", "accountBudgets"];

/** The nine requested fields, in display order (excluding `_id`). */
export const DEALER_FIELDS = [
  "dealerName",
  "manager",
  "category",
  "googleAdsId",
  "accountPresentIn",
  "ga4PropertyId",
  "homePageLink",
  "budget",
  "accountStatus",
];

/** Trim strings; empty / missing -> null. */
const text = (value) => {
  if (value === null || value === undefined) return null;
  const s = String(value).trim();
  return s === "" ? null : s;
};

/**
 * @param {SnapshotDealer[]} dealers
 * @returns {DealerDoc[]}
 */
export function buildDealerDocuments(dealers) {
  return dealers.map((d) => ({
    _id: d.id,
    dealerName: text(d.name) ?? d.id,
    manager: text(d.manager),
    category: text(d.category),
    googleAdsId: text(d.googleAdsId),
    accountPresentIn: text(d.accountPresentIn),
    ga4PropertyId: text(d.ga4PropertyId),
    homePageLink: text(d.homePage),
    budget: typeof d.monthlyBudget === "number" ? d.monthlyBudget : null,
    accountStatus: text(d.status),
  }));
}

/** "Kavita" -> "kavita", "Auto " -> "auto"; stable, URL-safe id for lookup documents. */
export function slugify(name) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** @typedef {{ _id: string; name: string }} LookupDoc */

/** @param {unknown[]} values @returns {LookupDoc[]} distinct, trimmed, non-empty names sorted A-Z. */
function buildLookup(values) {
  /** @type {Map<string, LookupDoc>} */
  const map = new Map();
  for (const v of values) {
    const name = text(v);
    if (name !== null && !map.has(slugify(name))) map.set(slugify(name), { _id: slugify(name), name });
  }
  return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
}

/** `managers`: the distinct managers on the roster. @param {SnapshotDealer[]} dealers */
export const buildManagerDocuments = (dealers) => buildLookup(dealers.map((d) => d.manager));

/** `categories`: the distinct account categories (RV, Powersports, ...) on the roster. @param {SnapshotDealer[]} dealers */
export const buildCategoryDocuments = (dealers) => buildLookup(dealers.map((d) => d.category));

/** $jsonSchema validator shared by the `managers` and `categories` lookup collections. */
export const LOOKUP_VALIDATOR = {
  $jsonSchema: {
    bsonType: "object",
    required: ["_id", "name"],
    additionalProperties: false,
    properties: { _id: { bsonType: "string" }, name: { bsonType: "string" } },
  },
};

/** $jsonSchema validator for the `dealers` collection. */
export const DEALERS_VALIDATOR = {
  $jsonSchema: {
    bsonType: "object",
    required: ["_id", "dealerName", ...DEALER_FIELDS.filter((f) => f !== "dealerName")],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "string" },
      dealerName: { bsonType: "string" },
      manager: { bsonType: ["string", "null"] },
      category: { bsonType: ["string", "null"] },
      googleAdsId: { bsonType: ["string", "null"] },
      accountPresentIn: { bsonType: ["string", "null"] },
      ga4PropertyId: { bsonType: ["string", "null"] },
      homePageLink: { bsonType: ["string", "null"] },
      budget: { bsonType: ["double", "int", "long", "decimal", "null"] },
      accountStatus: { bsonType: ["string", "null"] },
    },
  },
};
