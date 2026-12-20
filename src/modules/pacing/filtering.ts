import { safeDivide, type PeriodContext } from "./calculations";
import type {
  Account,
  Campaign,
  DashboardFilters,
  FilterOperator,
  PacingRow,
  SortDirection,
  ValueFilter,
  ValueFilterMetric,
} from "./types";

export const EMPTY_FILTERS: DashboardFilters = {
  manager: [],
  account: [],
  accountCategory: [],
  campaignCategory: [],
  location: [],
  campaign: [],
  search: "",
  pacingOperator: ">",
  pacingValue: "",
  valueFilters: [],
};

export function compare(value: number, operator: FilterOperator, threshold: number): boolean {
  switch (operator) {
    case ">":
      return value > threshold;
    case "<":
      return value < threshold;
    case ">=":
      return value >= threshold;
    case "<=":
      return value <= threshold;
    default:
      return Math.abs(value - threshold) < 0.005;
  }
}

/** Campaign-level metric value for the applied period, used by value filters. */
export function campaignMetric(c: Campaign, metric: ValueFilterMetric, ctx: PeriodContext): number | null {
  const spend = c.spend * ctx.currentFactor;
  const clicks = c.clicks * ctx.currentFactor;
  const impressions = c.impressions * ctx.currentFactor;
  switch (metric) {
    case "spend":
      return spend;
    case "clicks":
      return clicks;
    case "impressions":
      return impressions;
    case "conversions":
      return c.conversions * ctx.currentFactor;
    case "cpc":
      return safeDivide(spend, clicks);
    case "ctr":
      return safeDivide(clicks * 100, impressions);
    case "budget":
      return c.budget;
    case "pacing": {
      const expected = c.budget != null && c.budget > 0 ? c.budget * ctx.currentMonthShare : null;
      return expected ? (spend / expected) * 100 : null;
    }
  }
}

function matchesDimension(vf: ValueFilter, c: Campaign, account: Account): boolean {
  if (vf.value == null) return true;
  switch (vf.dimension) {
    case "campaignCategory":
      return c.category === vf.value;
    case "accountCategory":
      return account.accountCategory === vf.value;
    case "manager":
      return account.manager === vf.value;
    case "account":
      return account.id === vf.value;
    case "location":
      return c.location === vf.value;
    case "campaign":
      return c.id === vf.value;
  }
}

/** True when any filter narrows campaigns inside an account (affects how account budgets are scoped). */
export function isCampaignScoped(filters: DashboardFilters): boolean {
  return (
    filters.campaignCategory.length > 0 ||
    filters.location.length > 0 ||
    filters.campaign.length > 0 ||
    filters.valueFilters.length > 0
  );
}

/**
 * Single shared filter used by all four tabs.
 * Account-level filters (manager / account / category / search) and campaign-level filters
 * (category / location / campaign / value filters) both reduce the same campaign list.
 */
export function filterCampaigns(
  campaigns: Campaign[],
  accountsById: ReadonlyMap<string, Account>,
  filters: DashboardFilters,
  ctx: PeriodContext,
): Campaign[] {
  const search = filters.search.trim().toLowerCase();
  const sets = {
    manager: new Set(filters.manager),
    account: new Set(filters.account),
    accountCategory: new Set(filters.accountCategory),
    campaignCategory: new Set(filters.campaignCategory),
    location: new Set(filters.location),
    campaign: new Set(filters.campaign),
  };
  return campaigns.filter((c) => {
    const account = accountsById.get(c.accountId);
    if (!account) return false;
    if (sets.manager.size && !sets.manager.has(account.manager)) return false;
    if (sets.account.size && !sets.account.has(account.id)) return false;
    if (sets.accountCategory.size && !sets.accountCategory.has(account.accountCategory)) return false;
    if (sets.campaignCategory.size && !sets.campaignCategory.has(c.category)) return false;
    if (sets.location.size && !sets.location.has(c.location)) return false;
    if (sets.campaign.size && !sets.campaign.has(c.id)) return false;
    if (search && !account.name.toLowerCase().includes(search)) return false;
    for (const vf of filters.valueFilters) {
      if (!matchesDimension(vf, c, account)) return false;
      if (vf.threshold != null) {
        const value = campaignMetric(c, vf.metric, ctx);
        if (value == null || !compare(value, vf.operator, vf.threshold)) return false;
      }
    }
    return true;
  });
}

/** Row-level "Pacing %" filter from the Search / Pacing % control. */
export function filterByPacing(rows: PacingRow[], filters: DashboardFilters): PacingRow[] {
  const raw = filters.pacingValue.trim();
  if (raw === "") return rows;
  const threshold = Number(raw);
  if (!Number.isFinite(threshold)) return rows;
  return rows.filter((r) => r.pacing != null && compare(Math.round(r.pacing), filters.pacingOperator, threshold));
}

export function hasActiveFilters(filters: DashboardFilters): boolean {
  return (
    filters.manager.length > 0 ||
    filters.account.length > 0 ||
    filters.accountCategory.length > 0 ||
    filters.campaignCategory.length > 0 ||
    filters.location.length > 0 ||
    filters.campaign.length > 0 ||
    filters.search.trim() !== "" ||
    filters.pacingValue.trim() !== "" ||
    filters.valueFilters.length > 0
  );
}

/** Generic stable sort; `null` / `undefined` values always sort last. */
export function sortRows<T>(rows: T[], getValue: (row: T) => number | string | null | undefined, direction: SortDirection): T[] {
  const dir = direction === "asc" ? 1 : -1;
  return rows
    .map((row, index) => ({ row, index, value: getValue(row) }))
    .sort((a, b) => {
      const av = a.value;
      const bv = b.value;
      const aNull = av == null || (typeof av === "number" && Number.isNaN(av));
      const bNull = bv == null || (typeof bv === "number" && Number.isNaN(bv));
      if (aNull && bNull) return a.index - b.index;
      if (aNull) return 1;
      if (bNull) return -1;
      let cmp: number;
      if (typeof av === "number" && typeof bv === "number") cmp = av - bv;
      else cmp = String(av).localeCompare(String(bv), undefined, { numeric: true, sensitivity: "base" });
      return cmp === 0 ? a.index - b.index : cmp * dir;
    })
    .map((x) => x.row);
}
