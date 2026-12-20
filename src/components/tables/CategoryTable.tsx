"use client";

import { useMemo } from "react";
import { formatPercent0 } from "@/modules/pacing/formatters";
import type { PacingRow } from "@/modules/pacing/types";
import { DataTable, type Column } from "./DataTable";
import {
  budgetColumn,
  clicksColumn,
  conversionsColumn,
  countColumn,
  cpcColumn,
  ctrColumn,
  impressionsColumn,
  lastDayCpcColumn,
  lastDaySpendColumn,
  pacingBadgeColumn,
  perDayColumn,
  spendColumn,
  textColumn,
} from "./metricColumns";

interface CategoryTableProps {
  rows: PacingRow[];
  totalRow: PacingRow | null;
}

/** By Category tab: one row per campaign category plus a Total row. */
export function CategoryTable({ rows, totalRow }: CategoryTableProps) {
  const columns = useMemo<Column<PacingRow>[]>(
    () => [
      textColumn("category", "Category", 133, (r) => r.name, { wrap: true }),
      countColumn("campaigns", "Campaigns", 93, (r) => r.campaigns),
      budgetColumn(82),
      spendColumn(117),
      {
        id: "share",
        headerLabel: "% of Total",
        header: "% of Total",
        width: 82,
        align: "right",
        sortValue: (r) => r.shareOfTotal,
        cell: (r) => formatPercent0(r.shareOfTotal * 100),
      },
      pacingBadgeColumn(151),
      perDayColumn(116),
      lastDaySpendColumn(109),
      lastDayCpcColumn(93),
      clicksColumn(109),
      impressionsColumn(127, "Impressions"),
      cpcColumn(91),
      ctrColumn(83),
      conversionsColumn(120),
    ],
    [],
  );
  return (
    <DataTable
      label="Pacing by category"
      columns={columns}
      rows={rows}
      totalRow={totalRow}
      getRowKey={(r) => r.key}
      defaultSort={{ columnId: "spend", direction: "desc" }}
    />
  );
}
