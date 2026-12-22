"use client";

import { useState } from "react";
import { SharedFilterArea } from "@/components/filters/SharedFilterArea";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { OVERVIEW_META, OVERVIEW_PERIOD_OPTIONS } from "@/modules/overview/configuration";
import type { BudgetSnapshot } from "@/modules/budgetSheet/types";
import { formatRange } from "@/modules/pacing/dates";
import { usePacingDashboard } from "@/modules/pacing/usePacingDashboard";
import { ManagerRollupTab } from "./ManagerRollupTab";
import { OverviewSubNavigation, type OverviewView } from "./OverviewSubNavigation";
import { OverviewSummaryTab } from "./OverviewSummaryTab";

interface OverviewDashboardProps {
  /** Master-workbook snapshot; only the Manager Rollup tab needs it (null when it has not been generated on this machine). */
  snapshot: BudgetSnapshot | null;
}

/**
 * Overview page: two-row header, Overview / Manager Rollup tabs, the filter area shared with the Pacing page (same
 * components and the same `usePacingDashboard` state logic) and the active tab's content.
 */
export function OverviewDashboard({ snapshot }: OverviewDashboardProps) {
  const [view, setView] = useState<OverviewView>("overview");
  const d = usePacingDashboard(undefined, OVERVIEW_PERIOD_OPTIONS);
  const { current, compare } = d.context;
  const subtitle = `Current: ${formatRange(current)} vs Compare: ${formatRange(compare)} \u00B7 ${OVERVIEW_META.campaignTypesLabel} \u00B7 Generated ${OVERVIEW_META.generatedDate}`;

  return (
    <div className="wd-app">
      <DashboardHeader subtitle={subtitle} activeNav="Overview" variant="overview" />
      <OverviewSubNavigation active={view} onChange={setView} />

      <SharedFilterArea dashboard={d} statusMeta={OVERVIEW_META} />

      <main className="wd-main wd-main--overview">
        {view === "overview" && <OverviewSummaryTab current={current} compare={compare} />}
        {view === "rollup" &&
          (snapshot ? (
            <ManagerRollupTab dealers={snapshot.dealers} />
          ) : (
            <p className="wd-explain">
              Manager Rollup reads the master-workbook snapshot, which has not been generated on this machine. Create it with{" "}
              <code>npm run import:budget -- &quot;C:\path\to\All Dealers Pacing Sheets - Master.xlsx&quot;</code> and rebuild.
            </p>
          ))}
      </main>
    </div>
  );
}
