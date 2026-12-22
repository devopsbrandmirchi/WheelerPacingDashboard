import { formatCurrency, formatInt } from "@/modules/pacing/formatters";
import type { ManagerCard } from "@/modules/overview/types";

/** One card per manager: total Monthly Budget, active-account count and the per-category breakdown. */
export function ManagerSummaryCards({ managers }: { managers: ManagerCard[] }) {
  return (
    <section className="wd-section" aria-labelledby="ov-managers-title">
      <h2 className="wd-section__title" id="ov-managers-title">
        Active accounts by manager
      </h2>
      <p className="wd-explain">
        Each manager&rsquo;s active-account count and the total Monthly Budget they&rsquo;re responsible for, broken down by account
        category (accounts and $ budget per category).
      </p>
      <div className="wd-ov-grid wd-ov-grid--8">
        {managers.map((m) => (
          <div key={m.name} className="wd-kpi wd-kpi--tall wd-kpi--mgr" data-testid="manager-card">
            <div className="wd-kpi__label">{m.name}</div>
            <div className="wd-kpi__value wd-kpi__value--lg wd-kpi__value--mgr">{formatCurrency(m.budget)}</div>
            <div className="wd-kpi__sub">
              {formatInt(m.accounts)} {m.accounts === 1 ? "account" : "accounts"}
              {m.byCategory.map((c) => ` \u00B7 ${c.name} ${formatInt(c.accounts)} (${formatCurrency(c.budget)})`).join("")}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
