import {
  formatConversions,
  formatCurrency,
  formatCurrency2,
  formatInt,
  formatPercent0,
  pctChange,
} from "@/modules/pacing/formatters";
import type { MetricPair, PacingRow } from "@/modules/pacing/types";
import { ComparisonMetric, type ChangeTone } from "./ComparisonMetric";
import type { Column } from "./DataTable";
import { PacingBadge, PacingIndicator } from "./PacingIndicator";

/**
 * Column factories shared by the four tables, so formatting and behaviour stay identical everywhere.
 * `width` is the relative column width (see DESIGN_SPECIFICATION.md for the measured values).
 */

const Dash = () => <span className="wd-dash">&mdash;</span>;

export function textColumn(
  id: string,
  headerLabel: string,
  width: number,
  value: (row: PacingRow) => string | undefined,
  options: { wrap?: boolean } = {},
): Column<PacingRow> {
  return {
    id,
    headerLabel,
    header: headerLabel,
    width,
    align: "left",
    sortValue: (r) => value(r) ?? "",
    cell: (r) => <span className={options.wrap ? "wd-name wd-name--wrap" : "wd-name"}>{options.wrap ? value(r)?.replace(/\//g, "/\u200b") : value(r)}</span>,
  };
}

export function countColumn(id: string, headerLabel: string, width: number, value: (row: PacingRow) => number): Column<PacingRow> {
  return {
    id,
    headerLabel,
    header: headerLabel,
    width,
    align: "right",
    sortValue: value,
    // the reference shows plain counts (e.g. "1644" in the Total row): no digit grouping
    cell: (r) => String(Math.round(value(r))),
  };
}

export function budgetColumn(width: number, header: React.ReactNode = "Budget"): Column<PacingRow> {
  return {
    id: "budget",
    headerLabel: "Budget",
    header,
    width,
    align: "right",
    sortValue: (r) => r.budget,
    cell: (r) => (r.budget != null && r.budget > 0 ? formatCurrency(r.budget) : <Dash />),
  };
}

export function expectedColumn(width: number): Column<PacingRow> {
  return {
    id: "expected",
    headerLabel: "Expected",
    header: "Expected",
    width,
    align: "right",
    sortValue: (r) => r.expected,
    cell: (r) => (r.expected != null ? formatCurrency(r.expected) : <Dash />),
  };
}

function pairChange(pair: MetricPair): { change: number | null; isNew: boolean } {
  const change = pctChange(pair.current, pair.compare);
  return { change, isNew: change == null && pair.compare === 0 && pair.current > 0 };
}

function pairColumn(
  id: string,
  headerLabel: string,
  width: number,
  pick: (row: PacingRow) => MetricPair,
  format: (v: number) => string,
  tone: ChangeTone,
): Column<PacingRow> {
  return {
    id,
    headerLabel,
    header: headerLabel,
    width,
    align: "right",
    sortValue: (r) => pick(r).current,
    cell: (r) => {
      const pair = pick(r);
      const { change, isNew } = pairChange(pair);
      return (
        <ComparisonMetric current={format(pair.current)} compare={format(pair.compare)} change={change} isNew={isNew} tone={tone} />
      );
    },
  };
}

export const spendColumn = (width: number) => pairColumn("spend", "Spend", width, (r) => r.spend, formatCurrency, "neutral");
export const clicksColumn = (width: number) => pairColumn("clicks", "Clicks", width, (r) => r.clicks, formatInt, "higherIsBetter");
export const impressionsColumn = (width: number, header = "Impr.") =>
  pairColumn("impressions", header, width, (r) => r.impressions, formatInt, "higherIsBetter");
export const conversionsColumn = (width: number) =>
  pairColumn("conversions", "Conversions", width, (r) => r.conversions, formatConversions, "higherIsBetter");

function ratioColumn(
  id: string,
  headerLabel: string,
  width: number,
  pick: (row: PacingRow) => { current: number | null; compare: number | null },
  format: (v: number) => string,
  tone: ChangeTone,
): Column<PacingRow> {
  return {
    id,
    headerLabel,
    header: headerLabel,
    width,
    align: "right",
    sortValue: (r) => pick(r).current,
    cell: (r) => {
      const { current, compare } = pick(r);
      if (current == null) return <Dash />;
      const change = compare != null ? pctChange(current, compare) : null;
      return (
        <ComparisonMetric current={format(current)} compare={compare != null ? format(compare) : null} change={change} tone={tone} />
      );
    },
  };
}

export const ctrColumn = (width: number) => ratioColumn("ctr", "CTR", width, (r) => r.ctr, formatPercent0, "higherIsBetter");
export const cpcColumn = (width: number) => ratioColumn("cpc", "CPC", width, (r) => r.cpc, formatCurrency2, "lowerIsBetter");

export const perDayColumn = (width: number): Column<PacingRow> => ({
  id: "perDay",
  headerLabel: "Per-Day Spend Needed",
  header: "Per-Day Spend Needed",
  width,
  align: "right",
  sortValue: (r) => r.perDaySpendNeeded,
  cell: (r) => (r.perDaySpendNeeded != null ? formatCurrency(r.perDaySpendNeeded) : <Dash />),
});

export const lastDaySpendColumn = (width: number): Column<PacingRow> => ({
  id: "lastDaySpend",
  headerLabel: "Last-Day Spend",
  header: "Last-Day Spend",
  width,
  align: "right",
  sortValue: (r) => r.lastDaySpend,
  cell: (r) => formatCurrency(r.lastDaySpend),
});

export const lastDayCpcColumn = (width: number): Column<PacingRow> => ({
  id: "lastDayCpc",
  headerLabel: "Last-Day CPC",
  header: "Last-Day CPC",
  width,
  align: "right",
  sortValue: (r) => r.lastDayCpc,
  cell: (r) => (r.lastDayCpc != null ? formatCurrency2(r.lastDayCpc) : <Dash />),
});

/** Bar + pill + compare pacing (Pacing / Location / Campaign tables). */
export const pacingBarColumn = (width: number): Column<PacingRow> => ({
  id: "pacing",
  headerLabel: "Pacing",
  header: "Pacing",
  width,
  align: "left",
  sortValue: (r) => r.pacing,
  cell: (r) => <PacingIndicator pacing={r.pacing} comparePacing={r.comparePacing} />,
});

/** Pill only (By Category). */
export const pacingBadgeColumn = (width: number): Column<PacingRow> => ({
  id: "pacing",
  headerLabel: "Pacing %",
  header: "Pacing %",
  width,
  align: "left",
  sortValue: (r) => r.pacing,
  cell: (r) => <PacingBadge pacing={r.pacing} />,
});
