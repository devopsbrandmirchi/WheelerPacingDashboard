import type {
  ComparePreset,
  CurrentPreset,
  FilterOperator,
  PacingSubTab,
  ValueFilterDimension,
  ValueFilterMetric,
} from "./types";

/**
 * Reference "today" for the fixture data set. The reference screenshots were captured on
 * 2026-12-20 (Sunday) with data finalized through 2026-12-19 (yesterday).
 * Replaced by the real current date once live data exists (later phase).
 */
export const REFERENCE_TODAY = "2026-12-20";

/** Period the fixture campaign metrics describe (used to scale metrics for other ranges). */
export const FIXTURE_BASELINE = {
  current: { start: "2026-12-01", end: "2026-12-19" },
  compare: { start: "2026-11-01", end: "2026-11-30" },
} as const;

export const FIXTURE_META = {
  generatedDate: "2026-12-20",
  refreshedAt: "Dec 20, 3:28 PM",
  sheetSyncedAt: "Dec 20, 3:28 PM",
  estimatedAccounts: 111,
  campaignTypesLabel: "Search, PMax, Shopping, Local/Smart & Demand Gen only",
} as const;

export const SUB_TABS: { id: PacingSubTab; label: string }[] = [
  { id: "pacing", label: "Pacing" },
  { id: "category", label: "By Category" },
  { id: "location", label: "By Location" },
  { id: "campaign", label: "By Campaign" },
];

export const MAIN_NAV_ITEMS = ["Overview", "Pacing", "Issues & Flags", "Report"] as const;

export const CURRENT_PRESETS: { id: CurrentPreset; label: string }[] = [
  { id: "mtd", label: "This month to date (through yesterday)" },
  { id: "yesterday", label: "Yesterday" },
  { id: "last7", label: "Last 7 days" },
  { id: "last14", label: "Last 14 days" },
  { id: "last30", label: "Last 30 days" },
  { id: "lastMonth", label: "Last full month" },
  { id: "custom", label: "Custom date range" },
];

export const COMPARE_PRESETS: { id: ComparePreset; label: string }[] = [
  { id: "lastMonth", label: "Last full month" },
  { id: "previousPeriod", label: "Previous period" },
  { id: "sameLastMonth", label: "Same period last month" },
  { id: "custom", label: "Custom date range" },
];

export const FILTER_OPERATORS: FilterOperator[] = [">", "<", ">=", "<=", "="];

export const VALUE_FILTER_DIMENSIONS: { id: ValueFilterDimension; label: string }[] = [
  { id: "campaignCategory", label: "Campaign Category" },
  { id: "accountCategory", label: "Account Category" },
  { id: "manager", label: "Manager" },
  { id: "account", label: "Account" },
  { id: "location", label: "Location" },
  { id: "campaign", label: "Campaign" },
];

export const VALUE_FILTER_METRICS: { id: ValueFilterMetric; label: string }[] = [
  { id: "spend", label: "Spend ($)" },
  { id: "budget", label: "Budget ($)" },
  { id: "pacing", label: "Pacing (%)" },
  { id: "clicks", label: "Clicks" },
  { id: "impressions", label: "Impressions" },
  { id: "conversions", label: "Conversions" },
  { id: "cpc", label: "CPC ($)" },
  { id: "ctr", label: "CTR (%)" },
];

/**
 * Pacing indicator colour bands. The reference screenshots show that the indicator colour is NOT the
 * same as the KPI buckets (85-110%): 112% / 114% / 110% render green, while 117%+ renders amber and
 * 143% renders red; 74% / 62% render amber and 46% renders red. The bands below reproduce that.
 */
export const PACING_BANDS = {
  /** Inclusive green band, applied to the rounded whole-percent value shown in the badge. */
  greenMin: 85,
  greenMax: 115,
  /** Below this = red, above `redMax` = red; amber in between. */
  redMin: 60,
  redMax: 140,
} as const;

/** KPI bucket boundaries ("85-110% PACING", "<85% PACING", ">110% PACING"). */
export const KPI_BUCKETS = { low: 85, high: 110 } as const;

/** Bar fill is `pct / BAR_FULL_SCALE` of the track (143% fills ~95% of the track in the reference). */
export const PACING_BAR_FULL_SCALE = 150;

export const DASHBOARD_TITLE = "Wheeler Search Pacing Dashboard";
