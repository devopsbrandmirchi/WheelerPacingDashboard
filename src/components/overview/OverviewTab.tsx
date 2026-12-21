"use client";

import { useMemo } from "react";
import { DataTable, type Column } from "@/components/tables/DataTable";
import { formatCurrency, formatInt } from "@/modules/budgetSheet/formatters";
import { categoryCards, managerCards, managerCategoryCrossTab, overviewKpis } from "@/modules/budgetSheet/summaries";
import type { BudgetDealer, CrossTab } from "@/modules/budgetSheet/types";
import { Dash, ManagerLink } from "./cells";

type CrossRow = CrossTab["rows"][number];

/** Overview sub-tab: KPI row, account-category cards, per-manager cards and the manager x category budget table. */
export function OverviewTab({ dealers }: { dealers: BudgetDealer[] }) {
  const kpis = useMemo(() => overviewKpis(dealers), [dealers]);
  const categories = useMemo(() => categoryCards(dealers), [dealers]);
  const managers = useMemo(() => managerCards(dealers), [dealers]);
  const crossTab = useMemo(() => managerCategoryCrossTab(dealers), [dealers]);

  const columns = useMemo<Column<CrossRow>[]>(() => {
    const cols: Column<CrossRow>[] = [
      {
        id: "manager",
        headerLabel: "Manager",
        header: "Manager",
        width: 120,
        align: "left",
        sortValue: (r) => r.manager,
        cell: (r) => <ManagerLink name={r.manager} />,
      },
    ];
    for (const c of crossTab.categories) {
      cols.push({
        id: `cat-${c}`,
        headerLabel: c,
        header: c,
        width: 100,
        align: "right",
        sortValue: (r) => r.byCategory[c] ?? 0,
        cell: (r) => (r.byCategory[c] ? formatCurrency(r.byCategory[c]) : <Dash />),
      });
    }
    cols.push({
      id: "total",
      headerLabel: "Total",
      header: "Total",
      width: 110,
      align: "right",
      sortValue: (r) => r.total,
      cell: (r) => <strong>{formatCurrency(r.total)}</strong>,
    });
    return cols;
  }, [crossTab.categories]);

  const totalRow = useMemo<CrossRow>(
    () => ({ manager: "Total", byCategory: crossTab.totals.byCategory, total: crossTab.totals.total }),
    [crossTab.totals],
  );

  return (
    <>
      <div className="wd-kpis" role="group" aria-label="Budget summary">
        <Kpi label="Total accounts" value={formatInt(kpis.totalAccounts)} />
        <Kpi label="Active accounts" value={formatInt(kpis.activeAccounts)} tone="green" />
        <Kpi label="Inactive accounts" value={formatInt(kpis.inactiveAccounts)} />
        <Kpi label="Total budget (active)" value={formatCurrency(kpis.totalBudget)} />
        <Kpi label="Active with a budget" value={formatInt(kpis.activeWithBudget)} />
        <Kpi label="Accounts with warnings" value={formatInt(kpis.dealersWithWarnings)} tone={kpis.dealersWithWarnings > 0 ? "amber" : undefined} />
      </div>
      <p className="wd-explain">
        Figures come straight from the master workbook (&ldquo;Account Status&rdquo; and &ldquo;Total Budget&rdquo; columns of the roster
        sheet). Total budget and the cards below count Active accounts only. Warnings flag irregularities found in the dealer sheets
        (open the Accounts tab); nothing in the sheet is corrected.
      </p>

      <section className="wd-section" aria-labelledby="bs-cat-title">
        <h2 className="wd-section__title" id="bs-cat-title">
          Account categories (Active accounts)
        </h2>
        <div className="wd-cards">
          {categories.map((c) => (
            <div key={c.name} className="wd-card">
              <div className="wd-card__label">{c.name}</div>
              <div className="wd-card__value">{formatInt(c.accounts)}</div>
              <div className="wd-card__sub">{formatCurrency(c.budget)} total budget</div>
            </div>
          ))}
        </div>
      </section>

      <section className="wd-section" aria-labelledby="bs-mgr-title">
        <h2 className="wd-section__title" id="bs-mgr-title">
          Active accounts by manager
        </h2>
        <p className="wd-explain">
          Each manager&rsquo;s active-account count and total Monthly Budget, broken down by account category (accounts and $ budget per
          category).
        </p>
        <div className="wd-cards wd-cards--managers">
          {managers.map((m) => (
            <div key={m.name} className="wd-card">
              <div className="wd-card__label">
                <ManagerLink name={m.name} />
              </div>
              <div className="wd-card__value">{formatCurrency(m.budget)}</div>
              <div className="wd-card__sub">
                {formatInt(m.accounts)} {m.accounts === 1 ? "account" : "accounts"}
                {m.byCategory.map((c) => ` \u00B7 ${c.name} ${formatInt(c.accounts)} (${formatCurrency(c.budget)})`).join("")}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="wd-section" aria-labelledby="bs-cross-title">
        <h2 className="wd-section__title" id="bs-cross-title">
          Budget by manager &times; category (Active accounts)
        </h2>
        <p className="wd-explain">
          Full cross-tab of Monthly Budget: rows are managers, columns are account categories, each cell is that manager&rsquo;s total
          budget in that category.
        </p>
        <DataTable
          label="Budget by manager and category"
          columns={columns}
          rows={crossTab.rows}
          totalRow={totalRow}
          getRowKey={(r) => r.manager}
          minWidth={900}
          defaultSort={{ columnId: "total", direction: "desc" }}
          emptyMessage="No active accounts match the current filters."
        />
      </section>
    </>
  );
}

function Kpi({ label, value, tone }: { label: string; value: string; tone?: "green" | "amber" | "red" }) {
  return (
    <div className="wd-kpi">
      <div className="wd-kpi__label">{label}</div>
      <div className={`wd-kpi__value${tone ? ` wd-kpi__value--${tone}` : ""}`}>{value}</div>
    </div>
  );
}
