"use client";

import Link from "next/link";
import { useMemo } from "react";
import type { PacingRow } from "@/modules/pacing/types";
import { DataTable, type Column } from "./DataTable";
import {
  budgetColumn,
  clicksColumn,
  conversionsColumn,
  cpcColumn,
  ctrColumn,
  expectedColumn,
  impressionsColumn,
  lastDayCpcColumn,
  lastDaySpendColumn,
  pacingBarColumn,
  perDayColumn,
  spendColumn,
  textColumn,
} from "./metricColumns";

/** Pacing tab: one row per account. */
export function PacingTable({ rows }: { rows: PacingRow[] }) {
  const columns = useMemo<Column<PacingRow>[]>(
    () => [
      {
        id: "account",
        headerLabel: "Account",
        header: "Account",
        width: 205,
        align: "left",
        sortValue: (r) => r.name,
        cell: (r) => (
          <Link className="wd-link wd-name" href={`/pacing/${r.key}`}>
            {r.name}
          </Link>
        ),
      },
      textColumn("manager", "Manager", 81, (r) => r.manager),
      budgetColumn(108, "Monthly Budget"),
      spendColumn(105),
      expectedColumn(83),
      pacingBarColumn(138),
      perDayColumn(116),
      lastDaySpendColumn(97),
      lastDayCpcColumn(81),
      clicksColumn(97),
      impressionsColumn(111),
      ctrColumn(88),
      conversionsColumn(110),
      cpcColumn(89),
    ],
    [],
  );
  return (
    <DataTable
      label="Pacing by account"
      columns={columns}
      rows={rows}
      getRowKey={(r) => r.key}
      defaultSort={{ columnId: "pacing", direction: "desc" }}
    />
  );
}
