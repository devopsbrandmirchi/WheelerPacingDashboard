import type { DateRange } from "@/modules/pacing/types";

/** One cell of the manager x account-category budget plan: how many Active accounts and how much Monthly Budget. */
export interface ManagerCategoryEntry {
  manager: string;
  category: string;
  accounts: number;
  budget: number;
}

/** Raw (fixture) Overview data, as it will later be supplied by verified Supabase data. */
export interface OverviewFixture {
  /** Period the fixture spend and pacing figures describe. */
  referencePeriod: { current: DateRange; compare: DateRange };
  inactiveAccounts: number;
  /** Active accounts that currently report a Google Ads access error. */
  accessErrorAccounts: number;
  /** Active accounts that have a Monthly Budget on file. */
  activeWithBudget: number;
  currentSpend: number;
  compareSpend: number;
  /** Active accounts per pacing bucket for the reference period. */
  pacingSnapshot: { onPace: number; watch: number; offPace: number };
  /** Account categories in column order. */
  categories: string[];
  entries: ManagerCategoryEntry[];
}

export interface OverviewKpis {
  totalAccounts: number;
  activeAccounts: number;
  inactiveAccounts: number;
  accessErrorAccounts: number;
  totalBudget: number;
  activeWithBudget: number;
  currentSpend: number;
  compareSpend: number;
}

export interface CategoryCard {
  name: string;
  accounts: number;
  budget: number;
}

export interface ManagerCard {
  name: string;
  accounts: number;
  budget: number;
  /** Categories this manager has accounts in, largest budget first. */
  byCategory: CategoryCard[];
}

export interface CrossTabRow {
  manager: string;
  byCategory: Record<string, number>;
  total: number;
}

export interface CrossTab {
  categories: string[];
  rows: CrossTabRow[];
  totals: { byCategory: Record<string, number>; total: number };
}

export interface OverviewModel {
  kpis: OverviewKpis;
  snapshot: { onPace: number; watch: number; offPace: number };
  categories: CategoryCard[];
  managers: ManagerCard[];
  crossTab: CrossTab;
}
