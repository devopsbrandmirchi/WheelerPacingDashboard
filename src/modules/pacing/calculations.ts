import { FIXTURE_BASELINE, KPI_BUCKETS, PACING_BANDS, PACING_BAR_FULL_SCALE } from "./configuration";
import { daysInMonth, daysInRange, firstOfMonth, monthShare, parseISO, addDays } from "./dates";
import type { DateRange, MetricPair, PacingRow, PeriodState } from "./types";

/**
 * Everything that depends on the applied date ranges, computed once.
 * All business calculations live in this module (not in UI components).
 */
export interface PeriodContext {
  current: DateRange;
  compare: DateRange;
  /** Multiplier applied to fixture "current" metrics (placeholder until real period data exists). */
  currentFactor: number;
  compareFactor: number;
  /** Σ (days in range inside a month / days in that month) -> expected = budget * share. */
  currentMonthShare: number;
  compareMonthShare: number;
  /** Current range starts on the 1st of its month and ends yesterday or earlier. */
  isMonthToDate: boolean;
  daysRemaining: number;
  /** Date the "Last-Day" metrics refer to (yesterday). */
  lastDayDate: string;
}

export function buildPeriodContext(period: PeriodState, todayISO: string): PeriodContext {
  const { current, compare } = period;
  const end = parseISO(current.range.end);
  const yesterday = addDays(todayISO, -1);
  const sameMonth = current.range.start.slice(0, 7) === current.range.end.slice(0, 7);
  const isMonthToDate =
    current.range.start === firstOfMonth(current.range.end) && sameMonth && current.range.end <= yesterday;
  const dim = daysInMonth(end.getUTCFullYear(), end.getUTCMonth());
  return {
    current: current.range,
    compare: compare.range,
    currentFactor: daysInRange(current.range) / daysInRange(FIXTURE_BASELINE.current),
    compareFactor: daysInRange(compare.range) / daysInRange(FIXTURE_BASELINE.compare),
    currentMonthShare: monthShare(current.range),
    compareMonthShare: monthShare(compare.range),
    isMonthToDate,
    daysRemaining: isMonthToDate ? dim - end.getUTCDate() : 0,
    lastDayDate: yesterday,
  };
}

export const safeDivide = (a: number, b: number): number | null => (b > 0 ? a / b : null);

/** Raw (unscaled-by-row) sums used to build a row. */
export interface RowInputs {
  key: string;
  name: string;
  manager?: string;
  accountName?: string;
  campaignCategory?: string;
  location?: string;
  accounts: number;
  campaigns: number;
  budget: number | null;
  spend: MetricPair;
  clicks: MetricPair;
  impressions: MetricPair;
  conversions: MetricPair;
  lastDaySpend: number;
  lastDayClicks: number;
  status?: PacingRow["status"];
}

/** Turn summed base facts into a full row with all derived metrics. */
export function finalizeRow(input: RowInputs, ctx: PeriodContext, totalSpend: number): PacingRow {
  const { budget, spend } = input;
  const hasBudget = budget != null && budget > 0;
  const expected = hasBudget ? budget * ctx.currentMonthShare : null;
  const expectedCompare = hasBudget ? budget * ctx.compareMonthShare : null;

  let perDay: number | null = null;
  if (hasBudget && ctx.isMonthToDate && ctx.daysRemaining > 0) {
    const remaining = budget - spend.current;
    perDay = remaining > 0 ? remaining / ctx.daysRemaining : null;
  }

  return {
    ...input,
    expected,
    pacing: expected && expected > 0 ? (spend.current / expected) * 100 : null,
    comparePacing: expectedCompare && expectedCompare > 0 ? (spend.compare / expectedCompare) * 100 : null,
    perDaySpendNeeded: perDay,
    lastDayCpc: safeDivide(input.lastDaySpend, input.lastDayClicks),
    cpc: {
      current: safeDivide(spend.current, input.clicks.current),
      compare: safeDivide(spend.compare, input.clicks.compare),
    },
    ctr: {
      current: safeDivide(input.clicks.current * 100, input.impressions.current),
      compare: safeDivide(input.clicks.compare * 100, input.impressions.compare),
    },
    shareOfTotal: totalSpend > 0 ? spend.current / totalSpend : 0,
  };
}

export type PacingTone = "red" | "amber" | "green";

/** Indicator colour for a pacing value (see PACING_BANDS for why this differs from the KPI buckets). */
export function pacingTone(pacing: number): PacingTone {
  const rounded = Math.round(pacing);
  if (rounded >= PACING_BANDS.greenMin && rounded <= PACING_BANDS.greenMax) return "green";
  if (rounded < PACING_BANDS.redMin || rounded > PACING_BANDS.redMax) return "red";
  return "amber";
}

export function pacingBarFill(pacing: number): number {
  return Math.max(0, Math.min(1, pacing / PACING_BAR_FULL_SCALE));
}

export type KpiBucket = "low" | "mid" | "high";

export function kpiBucket(pacing: number): KpiBucket {
  const rounded = Math.round(pacing);
  if (rounded < KPI_BUCKETS.low) return "low";
  if (rounded > KPI_BUCKETS.high) return "high";
  return "mid";
}

export interface KpiSummary {
  accounts: number;
  budgetSum: number;
  spendToDate: number;
  mid: number;
  low: number;
  high: number;
}

/** KPI cards are derived from the filtered account rows. */
export function summarizeKpis(accountRows: PacingRow[]): KpiSummary {
  const summary: KpiSummary = { accounts: 0, budgetSum: 0, spendToDate: 0, mid: 0, low: 0, high: 0 };
  for (const row of accountRows) {
    summary.spendToDate += row.spend.current;
    if (row.status === "removed") continue;
    summary.accounts += 1;
    summary.budgetSum += row.budget ?? 0;
    if (row.pacing != null) summary[kpiBucket(row.pacing)] += 1;
  }
  return summary;
}
