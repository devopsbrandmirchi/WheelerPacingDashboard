"use client";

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

/** By Campaign tab: one row per campaign (wide table, scrolls horizontally). */
export function CampaignTable({ rows }: { rows: PacingRow[] }) {
  const columns = useMemo<Column<PacingRow>[]>(
    () => [
      textColumn("campaign", "Campaign", 250, (r) => r.name, { wrap: true }),
      textColumn("account", "Account", 160, (r) => r.accountName, { wrap: true }),
      textColumn("manager", "Manager", 78, (r) => r.manager),
      textColumn("category", "Campaign Category", 120, (r) => r.campaignCategory, { wrap: true }),
      textColumn("location", "Location", 95, (r) => r.location),
      budgetColumn(80),
      spendColumn(105),
      expectedColumn(82),
      pacingBarColumn(138),
      perDayColumn(100),
      lastDaySpendColumn(90),
      lastDayCpcColumn(82),
      clicksColumn(97),
      impressionsColumn(111),
      ctrColumn(83),
      conversionsColumn(110),
      cpcColumn(89),
    ],
    [],
  );
  return (
    <DataTable
      label="Pacing by campaign"
      columns={columns}
      rows={rows}
      getRowKey={(r) => r.key}
      minWidth={2000}
      defaultSort={{ columnId: "spend", direction: "desc" }}
    />
  );
}
