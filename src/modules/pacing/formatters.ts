/**
 * Number formatting used across the dashboard.
 * The reference uses Indian digit grouping (e.g. $4,12,500 / 3,10,000), so `en-IN` is used on purpose.
 */
const INR_GROUPING = "en-IN";

const int = new Intl.NumberFormat(INR_GROUPING, { maximumFractionDigits: 0 });
const oneDecimal = new Intl.NumberFormat(INR_GROUPING, { minimumFractionDigits: 0, maximumFractionDigits: 1 });
const twoDecimals = new Intl.NumberFormat(INR_GROUPING, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const formatInt = (v: number) => int.format(Math.round(v));
export const formatCurrency = (v: number) => `$${int.format(Math.round(v))}`;
export const formatCurrency2 = (v: number) => `$${twoDecimals.format(v)}`;
/** Conversions: up to one decimal, trailing ".0" dropped (3,676 / 3,001.7 / 0.3). */
export const formatConversions = (v: number) => oneDecimal.format(Math.round(v * 10) / 10);
/** CTR / share values are displayed without decimals in the reference (2%, 31%). */
export const formatPercent0 = (v: number) => `${Math.round(v)}%`;

/** Period-over-period change in percent, or `null` when there is no compare value (shown as "new"). */
export function pctChange(current: number, compare: number): number | null {
  if (!Number.isFinite(compare) || compare === 0) return null;
  return ((current - compare) / Math.abs(compare)) * 100;
}

export const formatChange = (pct: number) => `${Math.abs(pct).toFixed(1)}%`;
