import { finalizeRow, type PeriodContext, type RowInputs } from "./calculations";
import type { Account, Campaign, PacingRow, PacingSubTab } from "./types";

interface Accumulator {
  key: string;
  name: string;
  manager?: string;
  accountName?: string;
  campaignCategory?: string;
  location?: string;
  status?: Account["status"];
  accountIds: Set<string>;
  campaigns: number;
  /** Σ campaign budgets (null until a campaign with a budget is seen). */
  campaignBudget: number | null;
  /** Account-level budget (pacing view only). */
  accountBudget: number | null;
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

function emptyAccumulator(key: string, name: string): Accumulator {
  return {
    key,
    name,
    accountIds: new Set(),
    campaigns: 0,
    campaignBudget: null,
    accountBudget: null,
    spend: 0,
    spendCmp: 0,
    clicks: 0,
    clicksCmp: 0,
    impressions: 0,
    impressionsCmp: 0,
    conversions: 0,
    conversionsCmp: 0,
    lastDaySpend: 0,
    lastDayClicks: 0,
  };
}

function add(acc: Accumulator, c: Campaign, ctx: PeriodContext) {
  const f = ctx.currentFactor;
  const g = ctx.compareFactor;
  acc.accountIds.add(c.accountId);
  acc.campaigns += 1;
  if (c.budget != null) acc.campaignBudget = (acc.campaignBudget ?? 0) + c.budget;
  acc.spend += c.spend * f;
  acc.spendCmp += c.spendCmp * g;
  acc.clicks += c.clicks * f;
  acc.clicksCmp += c.clicksCmp * g;
  acc.impressions += c.impressions * f;
  acc.impressionsCmp += c.impressionsCmp * g;
  acc.conversions += c.conversions * f;
  acc.conversionsCmp += c.conversionsCmp * g;
  // last-day figures always describe yesterday, regardless of the applied range
  acc.lastDaySpend += c.lastDaySpend;
  acc.lastDayClicks += c.lastDayClicks;
}

function toInputs(acc: Accumulator, budget: number | null): RowInputs {
  return {
    key: acc.key,
    name: acc.name,
    manager: acc.manager,
    accountName: acc.accountName,
    campaignCategory: acc.campaignCategory,
    location: acc.location,
    status: acc.status,
    accounts: acc.accountIds.size,
    campaigns: acc.campaigns,
    budget,
    spend: { current: acc.spend, compare: acc.spendCmp },
    clicks: { current: acc.clicks, compare: acc.clicksCmp },
    impressions: { current: acc.impressions, compare: acc.impressionsCmp },
    conversions: { current: acc.conversions, compare: acc.conversionsCmp },
    lastDaySpend: acc.lastDaySpend,
    lastDayClicks: acc.lastDayClicks,
  };
}

export interface BuildRowsOptions {
  /** All campaigns of each account, unfiltered (used to scope account budgets when campaign filters apply). */
  allCampaignsByAccount: ReadonlyMap<string, Campaign[]>;
  /** True when a campaign-level filter is active, so account budgets are scoped to the matching campaigns. */
  scopeAccountBudget: boolean;
}

/** Group the (already filtered) campaigns into rows for the requested tab. */
export function buildRows(
  view: PacingSubTab,
  campaigns: Campaign[],
  accountsById: ReadonlyMap<string, Account>,
  ctx: PeriodContext,
  options: BuildRowsOptions,
): PacingRow[] {
  const groups = new Map<string, Accumulator>();
  const totalSpend = campaigns.reduce((s, c) => s + c.spend * ctx.currentFactor, 0);

  for (const c of campaigns) {
    const account = accountsById.get(c.accountId)!;
    let key: string;
    let name: string;
    switch (view) {
      case "pacing":
        key = account.id;
        name = account.name;
        break;
      case "category":
        key = c.category;
        name = c.category;
        break;
      case "location":
        key = c.location;
        name = c.location;
        break;
      case "campaign":
        key = c.id;
        name = c.name;
        break;
    }
    let acc = groups.get(key);
    if (!acc) {
      acc = emptyAccumulator(key, name);
      if (view === "pacing") {
        acc.manager = account.manager;
        acc.status = account.status;
        acc.accountBudget = account.monthlyBudget;
      }
      if (view === "campaign") {
        acc.manager = account.manager;
        acc.accountName = account.name;
        acc.campaignCategory = c.category;
        acc.location = c.location;
      }
      groups.set(key, acc);
    }
    add(acc, c, ctx);
  }

  const rows: PacingRow[] = [];
  for (const acc of groups.values()) {
    let budget: number | null;
    if (view === "pacing") {
      budget = acc.accountBudget;
      if (budget != null && options.scopeAccountBudget) {
        const all = options.allCampaignsByAccount.get(acc.key) ?? [];
        const allBudget = all.reduce((s, c) => s + (c.budget ?? 0), 0);
        const share = allBudget > 0 ? (acc.campaignBudget ?? 0) / allBudget : acc.campaigns / Math.max(1, all.length);
        budget = Math.round(budget * share);
      }
    } else {
      budget = acc.campaignBudget;
    }
    rows.push(finalizeRow(toInputs(acc, budget), ctx, totalSpend));
  }
  return rows;
}

/** Grand-total row for the grouped views (By Category / By Location). */
export function buildTotalRow(
  label: string,
  campaigns: Campaign[],
  ctx: PeriodContext,
  rowCount: number,
): PacingRow {
  const acc = emptyAccumulator("__total__", label);
  for (const c of campaigns) add(acc, c, ctx);
  const total = acc.spend;
  const row = finalizeRow(toInputs(acc, acc.campaignBudget), ctx, total);
  return { ...row, name: `${label} (${rowCount})`, shareOfTotal: total > 0 ? 1 : 0 };
}
