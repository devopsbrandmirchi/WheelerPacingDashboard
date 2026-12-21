import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { BudgetSnapshot } from "./types";

/**
 * Server-only. Reads the snapshot written by `npm run import:budget` (git-ignored: real dealer data, public repository).
 * Returns `null` when it has not been generated on this machine yet. The page is prerendered, so the file is read
 * at build time only; it does not need to be traced into the deployed server bundle.
 */
export function loadBudgetSnapshot(): BudgetSnapshot | null {
  const path = join(/*turbopackIgnore: true*/ process.cwd(), "src", "modules", "budgetSheet", "data", "budget-sheet.json");
  if (!existsSync(/*turbopackIgnore: true*/ path)) return null;
  return JSON.parse(readFileSync(/*turbopackIgnore: true*/ path, "utf8")) as BudgetSnapshot;
}
