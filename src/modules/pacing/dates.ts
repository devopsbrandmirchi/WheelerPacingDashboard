import type { ComparePreset, CurrentPreset, DateRange, PeriodState } from "./types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY_MS = 86_400_000;

/** All dates are handled as UTC midnight to avoid time-zone drift. */
export function parseISO(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function toISO(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDays(iso: string, days: number): string {
  return toISO(new Date(parseISO(iso).getTime() + days * DAY_MS));
}

export function isValidISO(iso: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(iso) && !Number.isNaN(parseISO(iso).getTime()) && toISO(parseISO(iso)) === iso;
}

/** Inclusive number of days in a range. */
export function daysInRange(range: DateRange): number {
  return Math.max(0, Math.round((parseISO(range.end).getTime() - parseISO(range.start).getTime()) / DAY_MS) + 1);
}

export function daysInMonth(year: number, monthIndex: number): number {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

/** "Dec 1, 2026" */
export function formatLongDate(iso: string): string {
  const d = parseISO(iso);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

/** "Dec 1, 2026 – Dec 19, 2026" */
export function formatRange(range: DateRange): string {
  return `${formatLongDate(range.start)} \u2013 ${formatLongDate(range.end)}`;
}

/**
 * Sum, over every calendar month touched by `range`, of (days in range inside month / days in month).
 * Used to pro-rate monthly budgets: expected = budget * monthShare(range).
 */
export function monthShare(range: DateRange): number {
  const start = parseISO(range.start);
  const end = parseISO(range.end);
  if (end < start) return 0;
  let share = 0;
  let cursor = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1));
  while (cursor <= end) {
    const y = cursor.getUTCFullYear();
    const m = cursor.getUTCMonth();
    const dim = daysInMonth(y, m);
    const monthStart = cursor;
    const monthEnd = new Date(Date.UTC(y, m, dim));
    const from = start > monthStart ? start : monthStart;
    const to = end < monthEnd ? end : monthEnd;
    const overlap = Math.round((to.getTime() - from.getTime()) / DAY_MS) + 1;
    if (overlap > 0) share += overlap / dim;
    cursor = new Date(Date.UTC(y, m + 1, 1));
  }
  return share;
}

export function firstOfMonth(iso: string): string {
  const d = parseISO(iso);
  return toISO(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)));
}

export function lastFullMonth(todayISO: string): DateRange {
  const t = parseISO(todayISO);
  const start = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() - 1, 1));
  const end = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), 0));
  return { start: toISO(start), end: toISO(end) };
}

export function currentPresetRange(preset: CurrentPreset, todayISO: string, fallback: DateRange): DateRange {
  const yesterday = addDays(todayISO, -1);
  switch (preset) {
    case "mtd":
      return { start: firstOfMonth(todayISO), end: yesterday };
    case "yesterday":
      return { start: yesterday, end: yesterday };
    case "last7":
      return { start: addDays(todayISO, -7), end: yesterday };
    case "last14":
      return { start: addDays(todayISO, -14), end: yesterday };
    case "last30":
      return { start: addDays(todayISO, -30), end: yesterday };
    case "lastMonth":
      return lastFullMonth(todayISO);
    default:
      return fallback;
  }
}

export function comparePresetRange(preset: ComparePreset, current: DateRange, todayISO: string, fallback: DateRange): DateRange {
  switch (preset) {
    case "lastMonth":
      return lastFullMonth(todayISO);
    case "previousPeriod": {
      const len = daysInRange(current);
      return { start: addDays(current.start, -len), end: addDays(current.start, -1) };
    }
    case "sameLastMonth": {
      const s = parseISO(current.start);
      const e = parseISO(current.end);
      const shift = (d: Date) => {
        const prev = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 1));
        const day = Math.min(d.getUTCDate(), daysInMonth(prev.getUTCFullYear(), prev.getUTCMonth()));
        return toISO(new Date(Date.UTC(prev.getUTCFullYear(), prev.getUTCMonth(), day)));
      };
      return { start: shift(s), end: shift(e) };
    }
    default:
      return fallback;
  }
}

export function periodsEqual(a: PeriodState, b: PeriodState): boolean {
  return (
    a.current.range.start === b.current.range.start &&
    a.current.range.end === b.current.range.end &&
    a.compare.range.start === b.compare.range.start &&
    a.compare.range.end === b.compare.range.end
  );
}
