/**
 * Types for the budgetSheet module (data source of the Overview page): a read-only view of the "All Dealers Pacing Sheets - Master" workbook.
 * The snapshot is produced by `scripts/import-budget-sheet.mjs` (see DATA_DICTIONARY.md). Values are copied
 * exactly as they appear in the sheet; irregularities are flagged, never corrected.
 */

export type WarningSeverity = "warning" | "info";

export interface BudgetWarning {
  severity: WarningSeverity;
  code: string;
  message: string;
}

export type CampaignFlag =
  | "blank-name"
  | "blank-category"
  | "unknown-category"
  | "blank-location"
  | "no-amount"
  | "placeholder-row";

/** One row of a dealer sheet's campaign table. `null` = the cell is empty in the sheet. */
export interface BudgetCampaign {
  /** Row number in the dealer sheet (for tracing back to the workbook). */
  sheetRow: number;
  name: string;
  category: string | null;
  location: string | null;
  /** "Search", "Performance Max", ... (3 sheets have no such column; some rows are empty). */
  type: string | null;
  /** Fraction of the monthly budget (0.05 = 5%). */
  percentBudget: number | null;
  /** "$ Override (optional)" */
  override: number | null;
  amount: number | null;
  /** Fraction of the monthly budget as shown in the sheet's "Effective %" column. */
  effectivePercent: number | null;
  warnings: CampaignFlag[];
}

export interface BudgetDealer {
  id: string;
  /** Row number in `Sheet1` (the roster). */
  rosterRow: number;
  name: string;
  manager: string | null;
  /** Account category (RV, Powersports, ...). */
  category: string | null;
  googleAdsId: string | null;
  accountPresentIn: string | null;
  ga4PropertyId: string | null;
  homePage: string | null;
  /** "Active" | "Inactive" in the current workbook. */
  status: string | null;
  statusReason: string | null;
  remarks: string | null;
  /** Roster "Total Budget" (= the dealer sheet's B2). */
  monthlyBudget: number | null;
  sheetName: string | null;
  sheetBudget: number | null;
  campaigns: BudgetCampaign[];
  /** The sheet's own TOTAL row. */
  sheetTotal: { percentBudget: number | null; amount: number | null } | null;
  warnings: BudgetWarning[];
}

export interface BudgetSnapshot {
  meta: {
    source: string;
    dealerCount: number;
    campaignCount: number;
    sheetCount: number;
  };
  /** The 17 allowed campaign categories ("Category List" sheet). */
  categories: string[];
  rosterWarnings: BudgetWarning[];
  dealers: BudgetDealer[];
}

export interface BudgetFilters {
  managers: string[];
  categories: string[];
  statuses: string[];
  search: string;
}

export interface OverviewKpis {
  totalAccounts: number;
  activeAccounts: number;
  inactiveAccounts: number;
  /** Sum of monthly budgets of ACTIVE accounts. */
  totalBudget: number;
  activeWithBudget: number;
  /** Dealers with at least one `warning`-level entry. */
  dealersWithWarnings: number;
  warningCount: number;
}

export interface CountBudget {
  name: string;
  accounts: number;
  budget: number;
}

export interface ManagerCard extends CountBudget {
  byCategory: CountBudget[];
}

export interface ManagerRollupRow {
  manager: string;
  accounts: number;
  active: number;
  paused: number;
  inactive: number;
  budget: number;
  noBudgetActive: number;
  noBudgetInactive: number;
  /** "RV 10, Powersports 4" (active accounts by account category, largest first). */
  activeByCategory: string;
}

export interface CrossTab {
  categories: string[];
  rows: { manager: string; byCategory: Record<string, number>; total: number }[];
  totals: { byCategory: Record<string, number>; total: number };
}

export interface BreakdownRow {
  name: string;
  /** Fraction of the monthly budget. */
  percent: number;
  amount: number;
  campaigns: number;
}

export interface DealerAllocation {
  percent: number;
  amount: number;
  effectivePercent: number;
  byCategory: BreakdownRow[];
  byLocation: BreakdownRow[];
}
