"use client";

import { X } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { MultiSelectFilter } from "@/components/filters/MultiSelectFilter";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { formatInt } from "@/modules/budgetSheet/formatters";
import { filterDealers, uniqueSorted } from "@/modules/budgetSheet/summaries";
import type { BudgetFilters, BudgetSnapshot } from "@/modules/budgetSheet/types";
import { AccountsTab } from "./AccountsTab";
import { ManagerRollupTab } from "./ManagerRollupTab";
import { OverviewTab } from "./OverviewTab";

type BudgetTab = "overview" | "rollup" | "accounts";

const TABS: { id: BudgetTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "rollup", label: "Manager Rollup" },
  { id: "accounts", label: "Accounts" },
];

const EMPTY_FILTERS: BudgetFilters = { managers: [], categories: [], statuses: [], search: "" };
const toOptions = (values: string[]) => values.map((v) => ({ value: v, label: v }));

/** Overview page: read-only view of the master workbook (Overview, Manager Rollup, Accounts; each account name opens its own page). */
export function OverviewDashboard({ snapshot }: { snapshot: BudgetSnapshot }) {
  const [tab, setTab] = useState<BudgetTab>("overview");
  const [filters, setFilters] = useState<BudgetFilters>(EMPTY_FILTERS);


  const { dealers } = snapshot;
  const visible = useMemo(() => filterDealers(dealers, filters), [dealers, filters]);


  const options = useMemo(
    () => ({
      managers: toOptions(uniqueSorted(dealers.map((d) => d.manager))),
      categories: toOptions(uniqueSorted(dealers.map((d) => d.category))),
      statuses: toOptions(uniqueSorted(dealers.map((d) => d.status))),
    }),
    [dealers],
  );

  const patch = useCallback((p: Partial<BudgetFilters>) => setFilters((f) => ({ ...f, ...p })), []);
  const subtitle = `Budget plan from ${snapshot.meta.source} \u00B7 ${formatInt(snapshot.meta.dealerCount)} dealers \u00B7 ${formatInt(snapshot.meta.campaignCount)} campaign rows \u00B7 Read-only`;

  return (
    <div className="wd-app">
      <DashboardHeader subtitle={subtitle} activeNav="Overview" />

      <div className="wd-subnav" role="tablist" aria-label="Overview views">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={t.id === tab} className="wd-subnav__tab" onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      <section className="wd-filters" aria-label="Filters">
        <div className="wd-filters__row">
          <MultiSelectFilter label="Manager" options={options.managers} selected={filters.managers} onChange={(managers) => patch({ managers })} />
          <MultiSelectFilter
            label="Account Category"
            options={options.categories}
            selected={filters.categories}
            onChange={(categories) => patch({ categories })}
          />
          <MultiSelectFilter label="Status" options={options.statuses} selected={filters.statuses} onChange={(statuses) => patch({ statuses })} />
          <label className="wd-search">
            <span className="wd-filter__label">Search</span>
            <input
              className="wd-search__input"
              type="search"
              placeholder="dealer name..."
              value={filters.search}
              onChange={(e) => patch({ search: e.target.value })}
            />
          </label>
          <button type="button" className="wd-btn-clear" onClick={() => setFilters(EMPTY_FILTERS)}>
            <X size={13} strokeWidth={2.4} aria-hidden />
            Clear all filters
          </button>
          <span className="wd-count" aria-live="polite">
            {visible.length} of {dealers.length} accounts
          </span>
        </div>
      </section>

      <main className="wd-main">
        {tab === "overview" && <OverviewTab dealers={visible} />}
        {tab === "rollup" && <ManagerRollupTab dealers={visible} />}
        {tab === "accounts" && <AccountsTab dealers={visible} />}
      </main>
    </div>
  );
}
