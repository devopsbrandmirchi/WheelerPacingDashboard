/** One campaign that has current-period spend but no usable budget figure on file. */
export interface NoBudgetCampaign {
  name: string;
  /** Account category written in the budget sheet; null when the campaign has none (shown as a dash). */
  category: string | null;
  /** Spend in the applied current period, whole dollars. */
  spend: number;
  /** Row of the budget-sheet line the campaign is linked to; null when it is not in the sheet yet. */
  sheetRow: number | null;
}

/** One account (dealer) group of the report. */
export interface NoBudgetGroup {
  account: string;
  manager: string;
  campaigns: NoBudgetCampaign[];
}

/** A group prepared for display: campaigns sorted by spend, plus how many rows "Insert into sheet" would write. */
export interface NoBudgetGroupView extends NoBudgetGroup {
  id: string;
  /** Campaigns that are not linked to a budget-sheet row yet (what "Insert N rows into sheet" would add). */
  insertable: number;
}

export interface NoBudgetReportModel {
  totalCampaigns: number;
  groups: NoBudgetGroupView[];
}
