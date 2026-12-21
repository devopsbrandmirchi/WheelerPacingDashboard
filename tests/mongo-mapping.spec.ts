import { expect, test } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { buildCategoryDocuments, buildDealerDocuments, buildManagerDocuments, DEALER_FIELDS } from "../src/server/mongo/mapping.mjs";

// Pure data mapping for the MongoDB `dealers` collection (TD-011). No network or database access.
// The snapshot is git-ignored (real dealer data), so these tests skip on a fresh clone.
const SNAPSHOT = join(process.cwd(), "src", "modules", "budgetSheet", "data", "budget-sheet.json");
const hasSnapshot = existsSync(SNAPSHOT);

test.describe("MongoDB dealers mapping", () => {
  test.skip(!hasSnapshot, "Budget Sheet snapshot not present (run `npm run import:budget`)");

  const snapshot = hasSnapshot ? JSON.parse(readFileSync(SNAPSHOT, "utf8")) : { dealers: [] };
  const docs = buildDealerDocuments(snapshot.dealers);

  test("one document per dealer with unique ids", () => {
    expect(docs).toHaveLength(snapshot.dealers.length);
    expect(new Set(docs.map((d) => d._id)).size).toBe(docs.length);
  });

  test("stores only the nine requested fields (no campaign data)", () => {
    for (const d of docs) expect(Object.keys(d).sort()).toEqual(["_id", ...DEALER_FIELDS].sort());
  });

  test("managers and categories are the distinct, unique roster values", () => {
    const managers = buildManagerDocuments(snapshot.dealers);
    const categories = buildCategoryDocuments(snapshot.dealers);
    const distinct = (key: "manager" | "category") =>
      new Set(snapshot.dealers.map((d: Record<string, string | null>) => d[key]?.trim()).filter(Boolean));
    expect(managers.map((m) => m.name).sort()).toEqual(Array.from(distinct("manager")).sort());
    expect(categories.map((c) => c.name).sort()).toEqual(Array.from(distinct("category")).sort());
    expect(new Set(managers.map((m) => m._id)).size).toBe(managers.length);
    expect(new Set(categories.map((c) => c._id)).size).toBe(categories.length);
    for (const doc of [...managers, ...categories]) expect(Object.keys(doc).sort()).toEqual(["_id", "name"]);
  });

  test("values match the roster and empty cells stay null", () => {
    for (const [i, src] of snapshot.dealers.entries()) {
      const d = docs[i];
      expect(d.dealerName).toBe(src.name.trim());
      expect(d.manager).toBe(src.manager?.trim() || null);
      expect(d.googleAdsId).toBe(src.googleAdsId?.trim() || null);
      expect(d.homePageLink).toBe(src.homePage?.trim() || null);
      expect(d.budget).toBe(typeof src.monthlyBudget === "number" ? src.monthlyBudget : null);
      expect(d.accountStatus).toBe(src.status?.trim() || null);
    }
  });
});
