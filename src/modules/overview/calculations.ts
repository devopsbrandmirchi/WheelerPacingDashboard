import { daysInRange } from "@/modules/pacing/dates";
import type { DateRange } from "@/modules/pacing/types";
import type {
  CategoryCard,
  CrossTab,
  ManagerCard,
  ManagerCategoryEntry,
  OverviewFixture,
  OverviewKpis,
  OverviewModel,
} from "./types";

const sum = (values: number[]) => values.reduce((s, v) => s + v, 0);

/** Descending by budget, then name, so ties are deterministic. */
const byBudgetDesc = <T extends { budget: number; name: string }>(a: T, b: T) => b.budget - a.budget || a.name.localeCompare(b.name);

/** Account-category cards: Active account count and total Monthly Budget per category, in the fixture's column order. */
export function categoryCards(categories: string[], entries: ManagerCategoryEntry[]): CategoryCard[] {
  return categories.map((name) => {
    const rows = entries.filter((e) => e.category === name);
    return { name, accounts: sum(rows.map((r) => r.accounts)), budget: sum(rows.map((r) => r.budget)) };
  });
}

/** Manager cards, largest total budget first; each card lists the manager's categories, largest budget first. */
export function managerCards(entries: ManagerCategoryEntry[]): ManagerCard[] {
  const managers = Array.from(new Set(entries.map((e) => e.manager)));
  return managers
    .map<ManagerCard>((name) => {
      const own = entries.filter((e) => e.manager === name);
      const byCategory = own.map((e) => ({ name: e.category, accounts: e.accounts, budget: e.budget })).sort(byBudgetDesc);
      return { name, accounts: sum(own.map((e) => e.accounts)), budget: sum(own.map((e) => e.budget)), byCategory };
    })
    .sort(byBudgetDesc);
}

/** Manager x category budget matrix with row and column totals (managers ordered like the manager cards). */
export function managerCategoryCrossTab(categories: string[], entries: ManagerCategoryEntry[]): CrossTab {
  const rows = managerCards(entries).map((m) => {
    const byCategory: Record<string, number> = {};
    for (const c of m.byCategory) byCategory[c.name] = c.budget;
    return { manager: m.name, byCategory, total: m.budget };
  });
  const totalsByCategory: Record<string, number> = {};
  for (const c of categories) totalsByCategory[c] = sum(rows.map((r) => r.byCategory[c] ?? 0));
  return { categories, rows, totals: { byCategory: totalsByCategory, total: sum(rows.map((r) => r.total)) } };
}

/**
 * Placeholder period scaling (same idea as the Pacing fixtures): the fixture spend describes the reference period, so
 * other ranges scale it by the number of days. Replaced by real daily data in Phase 4.
 */
export function scaleToRange(value: number, referenceRange: DateRange, range: DateRange): number {
  const base = daysInRange(referenceRange);
  const days = daysInRange(range);
  return days === base ? value : Math.round((value * days) / base);
}

export function overviewKpis(fixture: OverviewFixture, current: DateRange, compare: DateRange): OverviewKpis {
  const activeAccounts = sum(fixture.entries.map((e) => e.accounts));
  return {
    totalAccounts: activeAccounts + fixture.inactiveAccounts,
    activeAccounts,
    inactiveAccounts: fixture.inactiveAccounts,
    accessErrorAccounts: fixture.accessErrorAccounts,
    totalBudget: sum(fixture.entries.map((e) => e.budget)),
    activeWithBudget: fixture.activeWithBudget,
    currentSpend: scaleToRange(fixture.currentSpend, fixture.referencePeriod.current, current),
    compareSpend: scaleToRange(fixture.compareSpend, fixture.referencePeriod.compare, compare),
  };
}

/** Everything the Overview tab renders, for the applied current / compare periods. */
export function buildOverviewModel(fixture: OverviewFixture, current: DateRange, compare: DateRange): OverviewModel {
  return {
    kpis: overviewKpis(fixture, current, compare),
    snapshot: fixture.pacingSnapshot,
    categories: categoryCards(fixture.categories, fixture.entries),
    managers: managerCards(fixture.entries),
    crossTab: managerCategoryCrossTab(fixture.categories, fixture.entries),
  };
}
