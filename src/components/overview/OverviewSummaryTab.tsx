"use client";

import { useMemo } from "react";
import { buildOverviewModel } from "@/modules/overview/calculations";
import { ESTIMATED_DATA_ACCOUNT_NAMES } from "@/modules/overview/fixtures";
import { REFERENCE_OVERVIEW } from "@/modules/overview/fixtures/referenceOverview";
import type { DateRange } from "@/modules/pacing/types";
import { AccountCategoryCards } from "./AccountCategoryCards";
import { EstimatedDataNote } from "./EstimatedDataNote";
import { ManagerCategoryBudgetTable } from "./ManagerCategoryBudgetTable";
import { ManagerSummaryCards } from "./ManagerSummaryCards";
import { OverviewKpiCards } from "./OverviewKpiCards";
import { PacingSnapshot } from "./PacingSnapshot";

interface OverviewSummaryTabProps {
  /** Applied periods from the shared filter state. */
  current: DateRange;
  compare: DateRange;
}

/**
 * Content of the Overview page's "Overview" tab: KPI row, estimated-data note, pacing snapshot, account-category cards,
 * manager cards and the manager x category budget table. All figures come from the local reference fixture
 * (`modules/overview/fixtures`), not from live data.
 *
 * (`OverviewTab.tsx` is the earlier budget-snapshot view that the manager inner page still uses.)
 */
export function OverviewSummaryTab({ current, compare }: OverviewSummaryTabProps) {
  const model = useMemo(() => buildOverviewModel(REFERENCE_OVERVIEW, current, compare), [current, compare]);
  return (
    <>
      <OverviewKpiCards kpis={model.kpis} current={current} compare={compare} />
      <EstimatedDataNote accountNames={ESTIMATED_DATA_ACCOUNT_NAMES} />
      <PacingSnapshot snapshot={model.snapshot} current={current} />
      <AccountCategoryCards categories={model.categories} />
      <ManagerSummaryCards managers={model.managers} />
      <ManagerCategoryBudgetTable crossTab={model.crossTab} />
    </>
  );
}
