/** Shared types for the Pacing module (Phase 1: local fixture data only). */

export type PacingSubTab = "pacing" | "category" | "location" | "campaign";

export type AccountStatus = "active" | "paused" | "removed";

export interface Account {
  id: string;
  name: string;
  manager: string;
  accountCategory: string;
  location: string;
  status: AccountStatus;
  /** Monthly budget from the master sheet. `null` = no budget on file. */
  monthlyBudget: number | null;
}

/**
 * Campaign-level base facts. Everything shown in the four tables is derived from these.
 * `*Cmp` fields hold the compare-period value of the same metric.
 * Fixture values describe the reference periods (current: Dec 1-19, compare: Nov 1-30).
 */
export interface Campaign {
  id: string;
  accountId: string;
  name: string;
  category: string;
  location: string;
  /** Campaign "Amount" from the sheet; `null` = none on file. */
  budget: number | null;
  spend: number;
  spendCmp: number;
  clicks: number;
  clicksCmp: number;
  impressions: number;
  impressionsCmp: number;
  conversions: number;
  conversionsCmp: number;
  lastDaySpend: number;
  lastDayClicks: number;
}

/** ISO calendar dates (yyyy-mm-dd). */
export interface DateRange {
  start: string;
  end: string;
}

export type CurrentPreset = "mtd" | "yesterday" | "last7" | "last14" | "last30" | "lastMonth" | "custom";
export type ComparePreset = "lastMonth" | "previousPeriod" | "sameLastMonth" | "custom";

export interface PeriodSelection<P extends string> {
  preset: P;
  range: DateRange;
}

export interface PeriodState {
  current: PeriodSelection<CurrentPreset>;
  compare: PeriodSelection<ComparePreset>;
}

export interface MetricPair {
  current: number;
  compare: number;
}

/** A pacing "row" is the shared shape rendered by all four tables. */
export interface PacingRow {
  key: string;
  /** Primary label: account / category / location / campaign name. */
  name: string;
  manager?: string;
  accountName?: string;
  campaignCategory?: string;
  location?: string;
  accounts: number;
  campaigns: number;

  /** Monthly budget in scope for this row (account budget or summed campaign budgets). */
  budget: number | null;
  spend: MetricPair;
  clicks: MetricPair;
  impressions: MetricPair;
  conversions: MetricPair;
  lastDaySpend: number;
  lastDayClicks: number;

  // ---- derived (see calculations.ts)
  expected: number | null;
  pacing: number | null;
  comparePacing: number | null;
  perDaySpendNeeded: number | null;
  lastDayCpc: number | null;
  cpc: { current: number | null; compare: number | null };
  ctr: { current: number | null; compare: number | null };
  /** Share of the total spend of all rows (0-1). */
  shareOfTotal: number;
  status?: AccountStatus;
}

export type FilterOperator = ">" | "<" | ">=" | "<=" | "=";

export type ValueFilterDimension = "campaignCategory" | "account" | "manager" | "location" | "accountCategory" | "campaign";
export type ValueFilterMetric = "spend" | "clicks" | "impressions" | "conversions" | "cpc" | "ctr" | "budget" | "pacing";

export interface ValueFilter {
  id: string;
  dimension: ValueFilterDimension;
  /** `null` = (any) */
  value: string | null;
  metric: ValueFilterMetric;
  operator: FilterOperator;
  /** `null` = no numeric condition. */
  threshold: number | null;
}

export interface DashboardFilters {
  manager: string[];
  account: string[];
  accountCategory: string[];
  campaignCategory: string[];
  location: string[];
  campaign: string[];
  search: string;
  pacingOperator: FilterOperator;
  pacingValue: string;
  valueFilters: ValueFilter[];
}

export type SortDirection = "asc" | "desc";
