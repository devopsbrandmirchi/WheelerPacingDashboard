import { FIXTURE_META } from "@/modules/pacing/configuration";
import type { DashboardPeriodOptions } from "@/modules/pacing/usePacingDashboard";

/**
 * The Overview reference screenshots were captured on 2026-12-22 (Tuesday) with data finalized through 2026-12-21, so the
 * Overview starts on "This month to date (through yesterday)" = Dec 1-21 vs "Last full month" = Nov 1-30. The Pacing page
 * keeps its own reference date (2026-12-20); both use the same filter hook with different starting options.
 */
export const OVERVIEW_TODAY = "2026-12-22";

export const OVERVIEW_PERIOD_OPTIONS: DashboardPeriodOptions = {
  today: OVERVIEW_TODAY,
  baseline: {
    current: { start: "2026-12-01", end: "2026-12-21" },
    compare: { start: "2026-11-01", end: "2026-11-30" },
  },
};

/** Header subtitle and data-status strip values shown in the Overview reference (fixture values, not live). */
export const OVERVIEW_META = {
  generatedDate: "2026-12-22",
  refreshedAt: "Dec 22, 11:53 AM",
  sheetSyncedAt: "Dec 22, 11:53 AM",
  estimatedAccounts: 111,
  campaignTypesLabel: FIXTURE_META.campaignTypesLabel,
} as const;
