"use client";

import { ArrowLeft, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { MultiSelectFilter } from "@/components/filters/MultiSelectFilter";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { formatCurrency, formatInt } from "@/modules/budgetSheet/formatters";
import { filterDealers, isActive, budgetOf, uniqueSorted } from "@/modules/budgetSheet/summaries";
import type { BudgetDealer, BudgetFilters } from "@/modules/budgetSheet/types";
import { AccountsTab } from "./AccountsTab";
import { OverviewTab } from "./OverviewTab";

type ManagerTab = "overview" | "accounts";

const TABS: { id: ManagerTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "accounts", label: "Accounts" },
];

const EMPTY_FILTERS: BudgetFilters = { managers: [], categories: [], statuses: [], search: "" };
const toOptions = (values: string[]) => values.map((v) => ({ value: v, label: v }));

interface ManagerPageProps {
  manager: string;
  /** Only this manager's dealers. */
  dealers: BudgetDealer[];
  source: string;
}

/**
 * Inner page for one manager (`/overview/managers/[manager]`): the Overview and Accounts views scoped to that manager's
 * accounts. Read-only; values are shown exactly as in the workbook.
 */
export function ManagerPage({ manager, dealers, source }: ManagerPageProps) {
  const [tab, setTab] = useState<ManagerTab>("overview");
  const [filters, setFilters] = useState<BudgetFilters>(EMPTY_FILTERS);

  const visible = useMemo(() => filterDealers(dealers, filters), [dealers, filters]);
  const options = useMemo(
    () => ({
      categories: toOptions(uniqueSorted(dealers.map((d) => d.category))),
      statuses: toOptions(uniqueSorted(dealers.map((d) => d.status))),
    }),
    [dealers],
  );
  const patch = useCallback((p: Partial<BudgetFilters>) => setFilters((f) => ({ ...f, ...p })), []);

  const activeBudget = useMemo(() => dealers.filter(isActive).reduce((s, d) => s + budgetOf(d), 0), [dealers]);
  const subtitle = `${manager} \u00B7 Budget plan from ${source} \u00B7 ${formatInt(dealers.length)} accounts \u00B7 Read-only`;

  return (
    <div className="wd-app">
      <DashboardHeader subtitle={subtitle} activeNav="Overview" />

      <div className="wd-subnav" role="tablist" aria-label="Manager views">
        <span className="wd-subnav__label">{manager}</span>
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={t.id === tab} className="wd-subnav__tab" onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
        <Link href="/overview" className="wd-subnav__tab wd-subnav__tab--link">
          <X size={12} strokeWidth={2.4} aria-hidden />
          Clear manager filter
        </Link>
      </div>

      <section className="wd-filters" aria-label="Filters">
        <div className="wd-filters__row">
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
        <Link href="/overview" className="wd-btn-back">
          <ArrowLeft size={13} strokeWidth={2.4} aria-hidden />
          Back to manager rollup
        </Link>
        <h2 className="wd-section__title wd-section__title--lg">
          {manager} &mdash; {tab === "overview" ? "overview" : "accounts"}
        </h2>
        <p className="wd-explain">
          {formatInt(dealers.length)} account(s) managed by {manager} &middot; total Monthly Budget of Active accounts{" "}
          {formatCurrency(activeBudget)}. Click an account name to open its page.
        </p>
        {tab === "overview" && <OverviewTab dealers={visible} />}
        {tab === "accounts" && <AccountsTab dealers={visible} />}
      </main>
    </div>
  );
}
