import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { BudgetSnapshot } from "./types";

/**
 * Server-only. Reads the snapshot written by `npm run import:budget` (git-ignored: real dealer data).
 * Returns `null` when it has not been generated on this machine yet. Overview pages call this after login at
 * request time so a production build does not prerender snapshot names.
 */
export function loadBudgetSnapshot(): BudgetSnapshot | null {
  const path = join(/*turbopackIgnore: true*/ process.cwd(), "src", "modules", "budgetSheet", "data", "budget-sheet.json");
  if (!existsSync(/*turbopackIgnore: true*/ path)) return null;
  return JSON.parse(readFileSync(/*turbopackIgnore: true*/ path, "utf8")) as BudgetSnapshot;
}
