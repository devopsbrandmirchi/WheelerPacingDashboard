import type {
  BreakdownRow,
  BudgetDealer,
  BudgetFilters,
  CountBudget,
  CrossTab,
  DealerAllocation,
  ManagerCard,
  ManagerRollupRow,
  OverviewKpis,
} from "./types";

/**
 * All Overview-page calculations live here (no framework imports, no math in components).
 * "Active" follows the sheet's own `Account Status` column; every other status counts as inactive/paused as labelled.
 */

const UNASSIGNED = "(none)";

export const isActive = (d: BudgetDealer) => d.status === "Active";
export const isPaused = (d: BudgetDealer) => d.status === "Paused";
export const isInactive = (d: BudgetDealer) => !isActive(d) && !isPaused(d);
export const budgetOf = (d: BudgetDealer) => d.monthlyBudget ?? 0;
export const managerOf = (d: BudgetDealer) => d.manager ?? UNASSIGNED;
/** URL-safe id for a manager name ("Kavita" -> "kavita", "(none)" -> "none"); used by `/overview/managers/[manager]`. */
export const managerSlug = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "none";
/** Dealers of the manager with this slug (empty array when no manager matches). */
export const dealersOfManager = (dealers: BudgetDealer[], slug: string) => dealers.filter((d) => managerSlug(managerOf(d)) === slug);
export const categoryOf = (d: BudgetDealer) => d.category ?? UNASSIGNED;
export const warningCount = (d: BudgetDealer) => d.warnings.filter((w) => w.severity === "warning").length;

const byBudgetThenName = (a: CountBudget, b: CountBudget) => b.budget - a.budget || b.accounts - a.accounts || a.name.localeCompare(b.name);

function groupCountBudget(dealers: BudgetDealer[], key: (d: BudgetDealer) => string): CountBudget[] {
  const map = new Map<string, CountBudget>();
  for (const d of dealers) {
    const name = key(d);
    const entry = map.get(name) ?? { name, accounts: 0, budget: 0 };
    entry.accounts += 1;
    entry.budget += budgetOf(d);
    map.set(name, entry);
  }
  return [...map.values()].sort(byBudgetThenName);
}

export function overviewKpis(dealers: BudgetDealer[]): OverviewKpis {
  const active = dealers.filter(isActive);
  return {
    totalAccounts: dealers.length,
    activeAccounts: active.length,
    inactiveAccounts: dealers.length - active.length,
    totalBudget: active.reduce((s, d) => s + budgetOf(d), 0),
    activeWithBudget: active.filter((d) => budgetOf(d) > 0).length,
    dealersWithWarnings: dealers.filter((d) => warningCount(d) > 0).length,
    warningCount: dealers.reduce((s, d) => s + warningCount(d), 0),
  };
}

/** "Account categories (Active accounts)": accounts and budget per account category, largest budget first. */
export function categoryCards(dealers: BudgetDealer[]): CountBudget[] {
  return groupCountBudget(dealers.filter(isActive), categoryOf);
}

/** "Active accounts by manager": per manager totals with the per-category split. Managers without active accounts are omitted. */
export function managerCards(dealers: BudgetDealer[]): ManagerCard[] {
  const active = dealers.filter(isActive);
  return groupCountBudget(active, managerOf).map((m) => ({
    ...m,
    byCategory: groupCountBudget(
      active.filter((d) => managerOf(d) === m.name),
      categoryOf,
    ),
  }));
}

/** Manager Rollup table rows (all dealers), largest budget first; managers with $0 sort last by account count. */
export function managerRollup(dealers: BudgetDealer[]): { rows: ManagerRollupRow[]; total: ManagerRollupRow } {
  const managers = [...new Set(dealers.map(managerOf))];
  const build = (name: string, list: BudgetDealer[]): ManagerRollupRow => {
    const active = list.filter(isActive);
    const byCat = groupCountBudget(active, categoryOf)
      .sort((a, b) => b.accounts - a.accounts || a.name.localeCompare(b.name))
      .map((c) => `${c.name} ${c.accounts}`)
      .join(", ");
    return {
      manager: name,
      accounts: list.length,
      active: active.length,
      paused: list.filter(isPaused).length,
      inactive: list.filter(isInactive).length,
      budget: list.reduce((s, d) => s + budgetOf(d), 0),
      noBudgetActive: active.filter((d) => budgetOf(d) <= 0).length,
      noBudgetInactive: list.filter((d) => !isActive(d) && budgetOf(d) <= 0).length,
      activeByCategory: byCat,
    };
  };
  const rows = managers
    .map((m) =>
      build(
        m,
        dealers.filter((d) => managerOf(d) === m),
      ),
    )
    .sort((a, b) => b.budget - a.budget || b.accounts - a.accounts || a.manager.localeCompare(b.manager));
  return { rows, total: build("TOTAL", dealers) };
}

/** "Budget by manager x category (Active accounts)". Columns are ordered like the category cards. */
export function managerCategoryCrossTab(dealers: BudgetDealer[]): CrossTab {
  const active = dealers.filter(isActive);
  const categories = groupCountBudget(active, categoryOf).map((c) => c.name);
  const managers = groupCountBudget(active, managerOf).map((m) => m.name);
  const rows = managers.map((manager) => {
    const mine = active.filter((d) => managerOf(d) === manager);
    const byCategory: Record<string, number> = {};
    for (const c of categories) byCategory[c] = mine.filter((d) => categoryOf(d) === c).reduce((s, d) => s + budgetOf(d), 0);
    return { manager, byCategory, total: mine.reduce((s, d) => s + budgetOf(d), 0) };
  });
  const totals: CrossTab["totals"] = { byCategory: {}, total: active.reduce((s, d) => s + budgetOf(d), 0) };
  for (const c of categories) totals.byCategory[c] = active.filter((d) => categoryOf(d) === c).reduce((s, d) => s + budgetOf(d), 0);
  return { categories, rows, totals };
}

const sortedByName = (map: Map<string, BreakdownRow>): BreakdownRow[] => [...map.values()].sort((a, b) => a.name.localeCompare(b.name));

/** Totals and the category / location breakdowns for one dealer's campaign table (recomputed, not copied from the sheet). */
export function dealerAllocation(dealer: BudgetDealer): DealerAllocation {
  const budget = dealer.sheetBudget ?? dealer.monthlyBudget ?? 0;
  const cats = new Map<string, BreakdownRow>();
  const locs = new Map<string, BreakdownRow>();
  let percent = 0;
  let amount = 0;
  const add = (map: Map<string, BreakdownRow>, name: string, p: number, a: number) => {
    const row = map.get(name) ?? { name, percent: 0, amount: 0, campaigns: 0 };
    row.percent += p;
    row.amount += a;
    row.campaigns += 1;
    map.set(name, row);
  };
  for (const c of dealer.campaigns) {
    const p = c.percentBudget ?? 0;
    const a = c.amount ?? 0;
    percent += p;
    amount += a;
    if (c.category) add(cats, c.category, p, a);
    if (c.location) add(locs, c.location, p, a);
  }
  return {
    percent,
    amount,
    effectivePercent: budget > 0 ? amount / budget : 0,
    byCategory: sortedByName(cats),
    byLocation: sortedByName(locs),
  };
}

export function filterDealers(dealers: BudgetDealer[], f: BudgetFilters): BudgetDealer[] {
  const q = f.search.trim().toLowerCase();
  return dealers.filter(
    (d) =>
      (f.managers.length === 0 || f.managers.includes(managerOf(d))) &&
      (f.categories.length === 0 || f.categories.includes(categoryOf(d))) &&
      (f.statuses.length === 0 || f.statuses.includes(d.status ?? UNASSIGNED)) &&
      (q === "" || d.name.toLowerCase().includes(q)),
  );
}

export function uniqueSorted(values: (string | null)[]): string[] {
  return [...new Set(values.map((v) => v ?? UNASSIGNED))].sort((a, b) => a.localeCompare(b));
}

/** Short badge text for the warning codes the importer emits. */
export const WARNING_LABELS: Record<string, string> = {
  "percent-not-100": "Not 100%",
  "amount-differs-budget": "Sum differs from budget",
  "unknown-category": "Unknown category",
  "blank-name": "Blank campaign name",
  "blank-category": "Blank category",
  "blank-location": "Blank location",
  "no-amount": "Row without amount",
  "empty-row": "Empty row",
  "duplicate-campaign": "Duplicate campaign",
  "budget-mismatch": "Budget mismatch",
  "title-mismatch": "Title mismatch",
  "missing-sheet": "No dealer sheet",
  "no-total-row": "No TOTAL row",
};
