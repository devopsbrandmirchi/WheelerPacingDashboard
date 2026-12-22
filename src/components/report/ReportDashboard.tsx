"use client";

import { useEffect, useState } from "react";
import { SharedFilterArea } from "@/components/filters/SharedFilterArea";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { formatRange } from "@/modules/pacing/dates";
import { usePacingDashboard } from "@/modules/pacing/usePacingDashboard";
import { REPORT_META, REPORT_PERIOD_OPTIONS, REPORT_TABS, type ReportTabId } from "@/modules/report/configuration";
import { NoBudgetReportTab } from "./NoBudgetReportTab";
import { ReportSubNavigation } from "./ReportSubNavigation";

/**
 * Report page: the Overview-style two-row header with "Report" selected, the Report sub-navigation, the filter area
 * shared with the Pacing and Overview pages (same components, same `usePacingDashboard` state logic) and the active
 * report. Only the No-Budget Report has a reference design so far; the other tabs are placeholders.
 */
export function ReportDashboard() {
  const [tab, setTab] = useState<ReportTabId>("no-budget");
  const [notice, setNotice] = useState<string | null>(null);
  const d = usePacingDashboard(undefined, REPORT_PERIOD_OPTIONS);
  const { current, compare } = d.context;
  const subtitle = `Current: ${formatRange(current)} vs Compare: ${formatRange(compare)} \u00B7 ${REPORT_META.campaignTypesLabel} \u00B7 Generated ${REPORT_META.generatedDate}`;

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(t);
  }, [notice]);

  return (
    <div className="wd-app">
      <DashboardHeader subtitle={subtitle} activeNav="Report" variant="report" />
      <ReportSubNavigation active={tab} onChange={setTab} />

      <SharedFilterArea dashboard={d} statusMeta={REPORT_META} />

      <main className="wd-main wd-main--report">
        {tab === "no-budget" ? (
          <NoBudgetReportTab onNotice={setNotice} />
        ) : (
          <p className="wd-explain">
            {REPORT_TABS.find((t) => t.id === tab)?.label} is not available in this phase (no reference design has been supplied yet).
          </p>
        )}
      </main>

      {notice && (
        <div className="wd-toast" role="status">
          {notice}
        </div>
      )}
    </div>
  );
}
