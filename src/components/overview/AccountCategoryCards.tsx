import { formatCurrency, formatInt } from "@/modules/pacing/formatters";
import type { CategoryCard } from "@/modules/overview/types";

/** One card per account category: Active account count and total Monthly Budget. */
export function AccountCategoryCards({ categories }: { categories: CategoryCard[] }) {
  return (
    <section className="wd-section" aria-labelledby="ov-categories-title">
      <h2 className="wd-section__title" id="ov-categories-title">
        Account categories (Active accounts)
      </h2>
      <div className="wd-ov-grid wd-ov-grid--7">
        {categories.map((c) => (
          <div key={c.name} className="wd-kpi wd-kpi--tall" data-testid="category-card">
            <div className="wd-kpi__label">{c.name}</div>
            <div className="wd-kpi__value">{formatInt(c.accounts)}</div>
            <div className="wd-kpi__sub">{formatCurrency(c.budget)} total budget</div>
          </div>
        ))}
      </div>
    </section>
  );
}
