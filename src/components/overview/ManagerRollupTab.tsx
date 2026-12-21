"use client";

import { useMemo } from "react";
import { DataTable, type Column } from "@/components/tables/DataTable";
import { formatCurrency, formatInt } from "@/modules/budgetSheet/formatters";
import { managerRollup } from "@/modules/budgetSheet/summaries";
import type { BudgetDealer, ManagerRollupRow } from "@/modules/budgetSheet/types";
import { ManagerLink, numberColumn, textColumn } from "./cells";

/** Manager Rollup sub-tab: one row per manager plus a TOTAL row. */
export function ManagerRollupTab({ dealers }: { dealers: BudgetDealer[] }) {
  const { rows, total } = useMemo(() => managerRollup(dealers), [dealers]);

  const columns = useMemo<Column<ManagerRollupRow>[]>(
    () => [
      {
        ...textColumn<ManagerRollupRow>("manager", "Manager", 110, (r) => r.manager),
        cell: (r) => <ManagerLink name={r.manager} strong />,
      },
      numberColumn<ManagerRollupRow>("accounts", "Accounts", "Accounts", 80, (r) => r.accounts, formatInt),
      numberColumn<ManagerRollupRow>("active", "Active", "Active", 70, (r) => r.active, formatInt, { zeroAsDash: true }),
      numberColumn<ManagerRollupRow>("paused", "Paused", "Paused", 70, (r) => r.paused, formatInt, { zeroAsDash: true }),
      numberColumn<ManagerRollupRow>("inactive", "Inactive", "Inactive", 75, (r) => r.inactive, formatInt, { zeroAsDash: true }),
      numberColumn<ManagerRollupRow>("budget", "Sum Monthly Budget", "Sum Monthly Budget", 120, (r) => r.budget, formatCurrency),
      numberColumn<ManagerRollupRow>(
        "noBudgetActive",
        "No budget (Active/Paused)",
        "No budget (Active/Paused)",
        120,
        (r) => r.noBudgetActive,
        formatInt,
        { zeroAsDash: true },
      ),
      numberColumn<ManagerRollupRow>(
        "noBudgetInactive",
        "No budget (Inactive)",
        "No budget (Inactive)",
        110,
        (r) => r.noBudgetInactive,
        formatInt,
        { zeroAsDash: true },
      ),
      textColumn<ManagerRollupRow>("byCategory", "Active by Category", 260, (r) => r.activeByCategory, { wrap: true }),
    ],
    [],
  );

  return (
    <>
      <p className="wd-explain">
        One row per manager from the roster sheet. &ldquo;Sum Monthly Budget&rdquo; adds the Total Budget of every account of that
        manager. &ldquo;No budget (Active/Paused)&rdquo; is what needs a human to chase down; &ldquo;No budget (Inactive)&rdquo; is
        just dormant accounts and isn&rsquo;t flagged as an issue.
      </p>
      <DataTable
        label="Manager rollup"
        columns={columns}
        rows={rows}
        totalRow={total}
        getRowKey={(r) => r.manager}
        minWidth={1000}
        defaultSort={{ columnId: "budget", direction: "desc" }}
        emptyMessage="No accounts match the current filters."
      />
    </>
  );
}
