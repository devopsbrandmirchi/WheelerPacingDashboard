import { formatCurrency } from "@/modules/pacing/formatters";
import type { CrossTab } from "@/modules/overview/types";

/** Manager x account-category cross-tab of Monthly Budget (Active accounts), with a bold Total row and Total column. */
export function ManagerCategoryBudgetTable({ crossTab }: { crossTab: CrossTab }) {
  const money = (v: number | undefined) => (v ? formatCurrency(v) : <span className="wd-dash">&mdash;</span>);
  return (
    <section className="wd-section" aria-labelledby="ov-cross-title">
      <h2 className="wd-section__title" id="ov-cross-title">
        Budget by manager &times; category (Active accounts)
      </h2>
      <p className="wd-explain">
        Full cross-tab of Monthly Budget: rows are managers, columns are account categories, each cell is that manager&rsquo;s total
        budget in that category. Use the Pacing tab&rsquo;s Manager/Account Category filters to drill into any one cell&rsquo;s accounts.
      </p>
      <div className="wd-tablecard wd-xtab-card">
        <table className="wd-table wd-xtab" aria-label="Budget by manager and category">
          <thead>
            <tr>
              <th className="is-left">Manager</th>
              {crossTab.categories.map((c) => (
                <th key={c} className="is-right">
                  {c}
                </th>
              ))}
              <th className="is-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {crossTab.rows.map((r) => (
              <tr key={r.manager}>
                <td className="is-left">{r.manager}</td>
                {crossTab.categories.map((c) => (
                  <td key={c} className="is-right">
                    {money(r.byCategory[c])}
                  </td>
                ))}
                <td className="is-right wd-xtab__total">{formatCurrency(r.total)}</td>
              </tr>
            ))}
            <tr className="is-total">
              <td className="is-left">Total</td>
              {crossTab.categories.map((c) => (
                <td key={c} className="is-right">
                  {money(crossTab.totals.byCategory[c])}
                </td>
              ))}
              <td className="is-right">{formatCurrency(crossTab.totals.total)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
