export { formatCurrency, formatCurrency2, formatInt } from "@/modules/pacing/formatters";

const pct = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 });

/** Sheet fractions (0.065 = 6.5%) shown as percentages with up to two decimals. */
export const formatFraction = (v: number) => `${pct.format(v * 100)}%`;
