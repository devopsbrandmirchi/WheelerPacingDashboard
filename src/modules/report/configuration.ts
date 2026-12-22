import { FIXTURE_META } from "@/modules/pacing/configuration";
import type { DashboardPeriodOptions } from "@/modules/pacing/usePacingDashboard";
import { OVERVIEW_PERIOD_OPTIONS, OVERVIEW_TODAY } from "@/modules/overview/configuration";

/** The Report reference screenshots were taken the same day as the Overview ones, so they share the period baseline. */
export const REPORT_TODAY = OVERVIEW_TODAY;
export const REPORT_PERIOD_OPTIONS: DashboardPeriodOptions = OVERVIEW_PERIOD_OPTIONS;

/** Header subtitle and data-status strip values shown in the Report reference (fixture values, not live). */
export const REPORT_META = {
  generatedDate: "2026-12-22",
  refreshedAt: "Dec 22, 1:44 PM",
  sheetSyncedAt: "Dec 22, 1:44 PM",
  estimatedAccounts: 111,
  campaignTypesLabel: FIXTURE_META.campaignTypesLabel,
} as const;

/** Sub-navigation of the Report page. Only the No-Budget Report has a reference design so far. */
export const REPORT_TABS = [
  { id: "no-budget", label: "No-Budget Report" },
  { id: "budget-mismatch", label: "Budget Mismatch" },
  { id: "access-issues", label: "Access Issues" },
  { id: "uncategorized", label: "Uncategorized" },
  { id: "zero-last-day-spend", label: "Zero Last-Day Spend" },
  { id: "daily-snapshots", label: "Daily Snapshots" },
] as const;

export type ReportTabId = (typeof REPORT_TABS)[number]["id"];
