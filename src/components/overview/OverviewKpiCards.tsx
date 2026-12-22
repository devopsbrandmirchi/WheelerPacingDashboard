import { formatRange } from "@/modules/pacing/dates";
import { formatCurrency, formatInt } from "@/modules/pacing/formatters";
import type { DateRange } from "@/modules/pacing/types";
import type { OverviewKpis } from "@/modules/overview/types";

interface OverviewKpiCardsProps {
  kpis: OverviewKpis;
  current: DateRange;
  compare: DateRange;
}

type Tone = "green" | "red" | "slate";

interface Card {
  label: string;
  value: string;
  sub?: string;
  tone?: Tone;
}

/** Seven KPI cards in one row (same card look as the Pacing KPI cards, but taller because of the supporting text). */
export function OverviewKpiCards({ kpis, current, compare }: OverviewKpiCardsProps) {
  const cards: Card[] = [
    { label: "Total accounts", value: formatInt(kpis.totalAccounts) },
    { label: "Active accounts", value: formatInt(kpis.activeAccounts), tone: "green" },
    { label: "Inactive accounts", value: formatInt(kpis.inactiveAccounts), tone: "slate" },
    { label: "Active accounts with access error", value: formatInt(kpis.accessErrorAccounts), tone: "red" },
    {
      label: "Total budget (Active accounts)",
      value: formatCurrency(kpis.totalBudget),
      sub: `${formatInt(kpis.activeWithBudget)} active accounts with a budget`,
    },
    { label: "Current period spend", value: formatCurrency(kpis.currentSpend), sub: `${formatRange(current)} \u00B7 Active accounts` },
    { label: "Compare period spend", value: formatCurrency(kpis.compareSpend), sub: `${formatRange(compare)} \u00B7 Active accounts` },
  ];
  return (
    <div className="wd-kpis wd-kpis--seven" role="group" aria-label="Overview summary">
      {cards.map((card) => (
        <div key={card.label} className="wd-kpi wd-kpi--tall">
          <div className="wd-kpi__label">{card.label}</div>
          <div className={`wd-kpi__value${card.tone ? ` wd-kpi__value--${card.tone}` : ""}`}>{card.value}</div>
          {card.sub && <div className="wd-kpi__sub">{card.sub}</div>}
        </div>
      ))}
    </div>
  );
}
