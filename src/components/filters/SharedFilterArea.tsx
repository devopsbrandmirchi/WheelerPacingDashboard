"use client";

import { useEffect, useState } from "react";
import { DataStatusStrip, type DataStatusMeta } from "@/components/dashboard/DataStatusStrip";
import type { PacingDashboard as DashboardState } from "@/modules/pacing/usePacingDashboard";
import { DateRangeControls } from "./DateRangeControls";
import { PrimaryFilters } from "./PrimaryFilters";
import { SearchPacingFilter } from "./SearchPacingFilter";
import { ValueFilters } from "./ValueFilters";

interface SharedFilterAreaProps {
  /** State returned by `usePacingDashboard` (the same hook drives the Pacing and Overview pages). */
  dashboard: DashboardState;
  /** Data-freshness values for the grey status strip; defaults to the Pacing fixture values. */
  statusMeta?: DataStatusMeta;
}

/**
 * The complete filter area shared by the Pacing and Overview pages: CURRENT PERIOD / COMPARE TO + Apply, the primary
 * multiselect filters, search + pacing %, value filters (with the No-Budget Report / Export buttons) and the grey data
 * status strip. Extracted from PacingDashboard unchanged so both pages render exactly the same controls.
 */
export function SharedFilterArea({ dashboard: d, statusMeta }: SharedFilterAreaProps) {
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(t);
  }, [notice]);

  return (
    <>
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

      <DataStatusStrip current={d.context.current} compare={d.context.compare} meta={statusMeta} />

      {notice && (
        <div className="wd-toast" role="status">
          {notice}
        </div>
      )}
    </>
  );
}
