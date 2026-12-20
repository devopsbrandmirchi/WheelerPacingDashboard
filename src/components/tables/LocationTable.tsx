"use client";

import { useMemo } from "react";
import type { PacingRow } from "@/modules/pacing/types";
import { DataTable, type Column } from "./DataTable";
import {
  budgetColumn,
  clicksColumn,
  conversionsColumn,
  countColumn,
  cpcColumn,
  ctrColumn,
  expectedColumn,
  impressionsColumn,
  lastDaySpendColumn,
  pacingBarColumn,
  perDayColumn,
  spendColumn,
  textColumn,
} from "./metricColumns";

interface LocationTableProps {
  rows: PacingRow[];
  totalRow: PacingRow | null;
}

/** By Location tab: one row per location plus a Total row. */
export function LocationTable({ rows, totalRow }: LocationTableProps) {
  const columns = useMemo<Column<PacingRow>[]>(
    () => [
      textColumn("location", "Location", 135, (r) => r.name),
      countColumn("accounts", "Accounts", 76, (r) => r.accounts),
      countColumn("campaigns", "Campaigns", 88, (r) => r.campaigns),
      budgetColumn(88),
      spendColumn(105),
      expectedColumn(88),
      pacingBarColumn(138),
      perDayColumn(112),
      lastDaySpendColumn(100),
      clicksColumn(100),
      impressionsColumn(115, "Impressions"),
      cpcColumn(92),
      ctrColumn(85),
      conversionsColumn(115),
    ],
    [],
  );
  return (
    <DataTable
      label="Pacing by location"
      columns={columns}
      rows={rows}
      totalRow={totalRow}
      getRowKey={(r) => r.key}
      defaultSort={{ columnId: "spend", direction: "desc" }}
    />
  );
}
