"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DateRangeControls } from "@/components/filters/DateRangeControls";
import { PrimaryFilters } from "@/components/filters/PrimaryFilters";
import { SearchPacingFilter } from "@/components/filters/SearchPacingFilter";
import { ValueFilters } from "@/components/filters/ValueFilters";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { PacingSubNavigation } from "@/components/layout/PacingSubNavigation";
import { CampaignTable } from "@/components/tables/CampaignTable";
import { CategoryTable } from "@/components/tables/CategoryTable";
import { LocationTable } from "@/components/tables/LocationTable";
import { PacingTable } from "@/components/tables/PacingTable";
import { FIXTURE_META } from "@/modules/pacing/configuration";
import { formatRange } from "@/modules/pacing/dates";
import { ACCOUNTS_BY_ID } from "@/modules/pacing/fixtures";
import type { PacingSubTab } from "@/modules/pacing/types";
import { usePacingDashboard } from "@/modules/pacing/usePacingDashboard";
import { DataStatusStrip } from "./DataStatusStrip";
import { ExplanationText } from "./ExplanationText";
import { KpiCards } from "./KpiCards";

const ACCOUNT_VIEW_LABEL: Record<PacingSubTab, string> = {
  pacing: "pacing",
  category: "by category",
  location: "by location",
  campaign: "campaigns",
};

/** Pacing module page: header, sub navigation, shared filters, KPI cards, explanation and the active table. */
export function PacingDashboard({ accountId }: { accountId?: string } = {}) {
  const d = usePacingDashboard(accountId);
  const accountName = accountId ? ACCOUNTS_BY_ID.get(accountId)?.name : undefined;
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(t);
  }, [notice]);

  const { current, compare } = d.context;
  const subtitle = `Current: ${formatRange(current)} vs Compare: ${formatRange(compare)} \u00B7 ${FIXTURE_META.campaignTypesLabel} \u00B7 Generated ${FIXTURE_META.generatedDate}`;

  return (
    <div className="wd-app">
      <DashboardHeader subtitle={subtitle} />
      <PacingSubNavigation active={d.activeTab} onChange={d.setActiveTab} accountName={accountName} />

      <DateRangeControls
        draft={d.draftPeriod}
        hasPendingChanges={d.hasPendingPeriodChanges}
        onCurrentPreset={d.setCurrentPreset}
        onCurrentDate={d.setCurrentDate}
        onComparePreset={d.setComparePreset}
        onCompareDate={d.setCompareDate}
        onApply={d.applyPeriod}
      />

      <section className="wd-filters" aria-label="Filters">
        <PrimaryFilters filters={d.filters} onChange={d.updateFilters} />
        <SearchPacingFilter
          filters={d.filters}
          onChange={d.updateFilters}
          onClear={d.clearAllFilters}
          accountCount={d.accountCount}
          totalAccountCount={d.totalAccountCount}
        />
        <ValueFilters
          valueFilters={d.filters.valueFilters}
          onAdd={d.addValueFilter}
          onRemove={d.removeValueFilter}
          onNoBudgetReport={() => setNotice("No-Budget Report is a placeholder in Phase 1 (no report backend yet).")}
          onExportExcel={() => setNotice("Export to Excel is a placeholder in Phase 1 (no file is generated yet).")}
        />
      </section>

      <DataStatusStrip current={current} compare={compare} />

      <main className="wd-main">
        {accountName && (
          <>
            <Link href="/pacing" className="wd-btn-back">
              <ArrowLeft size={13} strokeWidth={2.4} aria-hidden />
              Back to account rollup
            </Link>
            <h2 className="wd-section__title wd-section__title--lg">
              {accountName} &mdash; {ACCOUNT_VIEW_LABEL[d.activeTab]}
            </h2>
          </>
        )}
        {d.activeTab === "pacing" && <KpiCards kpis={d.kpis} />}
        <ExplanationText
          tab={d.activeTab}
          current={current}
          compare={compare}
          lastDayDate={d.context.lastDayDate}
          rowCount={d.rows.length}
        />
        {d.activeTab === "pacing" && <PacingTable rows={d.rows} />}
        {d.activeTab === "category" && <CategoryTable rows={d.rows} totalRow={d.totalRow} />}
        {d.activeTab === "location" && <LocationTable rows={d.rows} totalRow={d.totalRow} />}
        {d.activeTab === "campaign" && <CampaignTable rows={d.rows} />}
      </main>

      {notice && (
        <div className="wd-toast" role="status">
          {notice}
        </div>
      )}
    </div>
  );
}
