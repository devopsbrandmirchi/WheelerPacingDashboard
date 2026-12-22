"use client";

import { useCallback, useMemo, useState } from "react";
import { buildRows, buildTotalRow } from "./aggregation";
import { buildPeriodContext, summarizeKpis, type KpiSummary, type PeriodContext } from "./calculations";
import { FIXTURE_BASELINE, REFERENCE_TODAY } from "./configuration";
import { comparePresetRange, currentPresetRange, isValidISO, periodsEqual } from "./dates";
import { EMPTY_FILTERS, filterByPacing, filterCampaigns, hasActiveFilters, isCampaignScoped } from "./filtering";
import { ACCOUNTS, ACCOUNTS_BY_ID, CAMPAIGNS } from "./fixtures";
import type {
  Campaign,
  ComparePreset,
  CurrentPreset,
  DashboardFilters,
  DateRange,
  PacingRow,
  PacingSubTab,
  PeriodState,
  ValueFilter,
} from "./types";

/** Reference "today" and the applied period a page starts with. Pacing uses the fixture defaults; Overview passes its own. */
export interface DashboardPeriodOptions {
  today: string;
  baseline: { current: DateRange; compare: DateRange };
}

const DEFAULT_PERIOD_OPTIONS: DashboardPeriodOptions = { today: REFERENCE_TODAY, baseline: FIXTURE_BASELINE };

const initialPeriod = (baseline: DashboardPeriodOptions["baseline"]): PeriodState => ({
  current: { preset: "mtd", range: { ...baseline.current } },
  compare: { preset: "lastMonth", range: { ...baseline.compare } },
});

const CAMPAIGNS_BY_ACCOUNT: ReadonlyMap<string, Campaign[]> = (() => {
  const m = new Map<string, Campaign[]>();
  for (const c of CAMPAIGNS) {
    const list = m.get(c.accountId);
    if (list) list.push(c);
    else m.set(c.accountId, [c]);
  }
  return m;
})();

/** Re-derive preset-driven ranges after any draft edit. */
function normalize(draft: PeriodState, today: string): PeriodState {
  const currentRange =
    draft.current.preset === "custom"
      ? draft.current.range
      : currentPresetRange(draft.current.preset, today, draft.current.range);
  const compareRange =
    draft.compare.preset === "custom"
      ? draft.compare.range
      : comparePresetRange(draft.compare.preset, currentRange, today, draft.compare.range);
  return {
    current: { preset: draft.current.preset, range: currentRange },
    compare: { preset: draft.compare.preset, range: compareRange },
  };
}

function orderRange(range: DateRange): DateRange {
  return range.start <= range.end ? range : { start: range.end, end: range.start };
}

export interface PacingDashboard {
  activeTab: PacingSubTab;
  setActiveTab: (tab: PacingSubTab) => void;

  draftPeriod: PeriodState;
  appliedPeriod: PeriodState;
  hasPendingPeriodChanges: boolean;
  setCurrentPreset: (preset: CurrentPreset) => void;
  setCurrentDate: (edge: keyof DateRange, iso: string) => void;
  setComparePreset: (preset: ComparePreset) => void;
  setCompareDate: (edge: keyof DateRange, iso: string) => void;
  applyPeriod: () => void;

  filters: DashboardFilters;
  updateFilters: (patch: Partial<DashboardFilters>) => void;
  clearAllFilters: () => void;
  filtersActive: boolean;
  addValueFilter: (filter: Omit<ValueFilter, "id">) => void;
  removeValueFilter: (id: string) => void;

  context: PeriodContext;
  rows: PacingRow[];
  totalRow: PacingRow | null;
  kpis: KpiSummary;
  accountCount: number;
  totalAccountCount: number;
}

/**
 * @param accountId when set (account inner page `/pacing/[accountId]`), the dashboard starts scoped to that single account
 * on the By Campaign tab; otherwise it is the normal all-accounts Pacing page.
 * @param options reference "today" and starting period; defaults to the Pacing fixture baseline (Dec 1-19, 2026).
 */
export function usePacingDashboard(accountId?: string, options: DashboardPeriodOptions = DEFAULT_PERIOD_OPTIONS): PacingDashboard {
  const { today, baseline } = options;
  const initialFilters = useMemo<DashboardFilters>(
    () => (accountId ? { ...EMPTY_FILTERS, account: [accountId] } : EMPTY_FILTERS),
    [accountId],
  );
  const [activeTab, setActiveTab] = useState<PacingSubTab>(accountId ? "campaign" : "pacing");
  const [draftPeriod, setDraftPeriod] = useState<PeriodState>(() => initialPeriod(baseline));
  const [appliedPeriod, setAppliedPeriod] = useState<PeriodState>(() => initialPeriod(baseline));
  const [filters, setFilters] = useState<DashboardFilters>(initialFilters);

  const editDraft = useCallback((fn: (d: PeriodState) => PeriodState) => setDraftPeriod((d) => normalize(fn(d), today)), [today]);

  const setCurrentPreset = useCallback(
    (preset: CurrentPreset) => editDraft((d) => ({ ...d, current: { ...d.current, preset } })),
    [editDraft],
  );
  const setCurrentDate = useCallback(
    (edge: keyof DateRange, iso: string) => {
      if (!isValidISO(iso)) return;
      editDraft((d) => ({ ...d, current: { preset: "custom", range: { ...d.current.range, [edge]: iso } } }));
    },
    [editDraft],
  );
  const setComparePreset = useCallback(
    (preset: ComparePreset) => editDraft((d) => ({ ...d, compare: { ...d.compare, preset } })),
    [editDraft],
  );
  const setCompareDate = useCallback(
    (edge: keyof DateRange, iso: string) => {
      if (!isValidISO(iso)) return;
      editDraft((d) => ({ ...d, compare: { preset: "custom", range: { ...d.compare.range, [edge]: iso } } }));
    },
    [editDraft],
  );
  const applyPeriod = useCallback(() => {
    const next: PeriodState = {
      current: { ...draftPeriod.current, range: orderRange(draftPeriod.current.range) },
      compare: { ...draftPeriod.compare, range: orderRange(draftPeriod.compare.range) },
    };
    setDraftPeriod(next);
    setAppliedPeriod(next);
  }, [draftPeriod]);

  const updateFilters = useCallback((patch: Partial<DashboardFilters>) => setFilters((f) => ({ ...f, ...patch })), []);
  const clearAllFilters = useCallback(() => setFilters(initialFilters), [initialFilters]);
  const addValueFilter = useCallback(
    (filter: Omit<ValueFilter, "id">) =>
      setFilters((f) => ({
        ...f,
        valueFilters: [...f.valueFilters, { ...filter, id: `vf-${Date.now()}-${f.valueFilters.length}` }],
      })),
    [],
  );
  const removeValueFilter = useCallback(
    (id: string) => setFilters((f) => ({ ...f, valueFilters: f.valueFilters.filter((v) => v.id !== id) })),
    [],
  );

  const context = useMemo(() => buildPeriodContext(appliedPeriod, today), [appliedPeriod, today]);

  const filteredCampaigns = useMemo(
    () => filterCampaigns(CAMPAIGNS, ACCOUNTS_BY_ID, filters, context),
    [filters, context],
  );

  const scoped = isCampaignScoped(filters);
  const buildOptions = useMemo(
    () => ({ allCampaignsByAccount: CAMPAIGNS_BY_ACCOUNT, scopeAccountBudget: scoped }),
    [scoped],
  );

  // account-level rows always drive the KPI cards and the "N of M accounts" counter
  const accountRows = useMemo(
    () => filterByPacing(buildRows("pacing", filteredCampaigns, ACCOUNTS_BY_ID, context, buildOptions), filters),
    [filteredCampaigns, context, buildOptions, filters],
  );
  const kpis = useMemo(() => summarizeKpis(accountRows), [accountRows]);

  const { rows, totalRow } = useMemo(() => {
    if (activeTab === "pacing") return { rows: accountRows, totalRow: null };
    const built = filterByPacing(buildRows(activeTab, filteredCampaigns, ACCOUNTS_BY_ID, context, buildOptions), filters);
    if (activeTab === "campaign") return { rows: built, totalRow: null };
    const included = new Set(built.map((r) => r.key));
    const subset = filteredCampaigns.filter((c) => included.has(activeTab === "category" ? c.category : c.location));
    return {
      rows: built,
      totalRow: built.length ? buildTotalRow("Total", subset, context, built.length) : null,
    };
  }, [activeTab, accountRows, filteredCampaigns, context, buildOptions, filters]);

  return {
    activeTab,
    setActiveTab,
    draftPeriod,
    appliedPeriod,
    hasPendingPeriodChanges: !periodsEqual(draftPeriod, appliedPeriod),
    setCurrentPreset,
    setCurrentDate,
    setComparePreset,
    setCompareDate,
    applyPeriod,
    filters,
    updateFilters,
    clearAllFilters,
    filtersActive: hasActiveFilters(filters),
    addValueFilter,
    removeValueFilter,
    context,
    rows,
    totalRow,
    kpis,
    accountCount: accountRows.length,
    totalAccountCount: ACCOUNTS.length,
  };
}
