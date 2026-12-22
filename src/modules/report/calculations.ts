import type { NoBudgetGroup, NoBudgetReportModel } from "./types";

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/**
 * Prepares the No-Budget Report for display: groups ordered by account name, campaigns by spend (largest first, then
 * name), the number of rows "Insert into sheet" would write per group and the report total shown in the heading.
 */
export function buildNoBudgetReport(groups: NoBudgetGroup[]): NoBudgetReportModel {
  const views = groups
    .map((g) => ({
      ...g,
      id: slug(g.account),
      campaigns: [...g.campaigns].sort((a, b) => b.spend - a.spend), // stable: equal spend keeps the source order
      insertable: g.campaigns.filter((c) => c.sheetRow === null).length,
    }))
    .sort((a, b) => a.account.localeCompare(b.account, "en", { sensitivity: "base" }));
  return { totalCampaigns: views.reduce((s, g) => s + g.campaigns.length, 0), groups: views };
}
