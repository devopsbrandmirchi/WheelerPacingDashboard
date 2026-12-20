import type { KpiSummary } from "@/modules/pacing/calculations";
import { formatCurrency, formatInt } from "@/modules/pacing/formatters";

interface KpiCardsProps {
  kpis: KpiSummary;
}

type Tone = "green" | "amber" | "red" | undefined;

/** Six KPI cards in a single row. */
export function KpiCards({ kpis }: KpiCardsProps) {
  const cards: { label: string; value: string; tone?: Tone }[] = [
    { label: "Accounts (Active + Paused)", value: formatInt(kpis.accounts) },
    { label: "Sum of Monthly Budgets", value: formatCurrency(kpis.budgetSum) },
    { label: "Spend Month-to-Date", value: formatCurrency(kpis.spendToDate) },
    { label: "85\u2013110% Pacing", value: formatInt(kpis.mid), tone: "green" },
    { label: "<85% Pacing", value: formatInt(kpis.low), tone: "amber" },
    { label: ">110% Pacing", value: formatInt(kpis.high), tone: "red" },
  ];
  return (
    <div className="wd-kpis">
      {cards.map((card) => (
        <div key={card.label} className="wd-kpi">
          <div className="wd-kpi__label">{card.label}</div>
          <div className={`wd-kpi__value${card.tone ? ` wd-kpi__value--${card.tone}` : ""}`}>{card.value}</div>
        </div>
      ))}
    </div>
  );
}
