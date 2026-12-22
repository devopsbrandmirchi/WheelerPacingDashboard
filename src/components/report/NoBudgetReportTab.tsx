"use client";

import { useMemo } from "react";
import { formatCurrency } from "@/modules/pacing/formatters";
import { buildNoBudgetReport } from "@/modules/report/calculations";
import { REFERENCE_NO_BUDGET } from "@/modules/report/fixtures/referenceNoBudget";

interface NoBudgetReportTabProps {
  /** Called with a notice text when a (placeholder) action is used. */
  onNotice: (message: string) => void;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/**
 * "No-Budget Report" tab: campaigns with current-period spend but no usable budget figure, grouped by account. The
 * export and the per-account "Insert into sheet" action are visual placeholders in this phase (no sheet backend yet).
 */
export function NoBudgetReportTab({ onNotice }: NoBudgetReportTabProps) {
  const report = useMemo(() => buildNoBudgetReport(REFERENCE_NO_BUDGET), []);

  return (
    <section className="wd-nb" aria-labelledby="nb-title">
      <h2 className="wd-section__title wd-nb__title" id="nb-title">
        No-Budget Report ({report.totalCampaigns})
      </h2>
      <p className="wd-explain wd-nb__explain">
        Campaigns with current-period spend but no usable budget figure on file. Use &quot;Export view to Excel&quot; above, or the
        dedicated No-Budget export. Each account group below has an <strong>Insert into sheet</strong> action for any campaign that
        isn&rsquo;t linked to a budget-sheet row yet &mdash; it writes a new row directly into the Master Sheet (Category/Location/Campaign
        filled in. Amount left blank for a human to fill in with the real figure), behind a confirmation that shows exactly what will be
        written before anything is saved.
      </p>
      <button
        type="button"
        className="wd-btn-primary wd-nb__export"
        onClick={() => onNotice("Export No-Budget Report is a placeholder in Phase 1 (no file is generated yet).")}
      >
        Export No-Budget Report (.xlsx)
      </button>

      {report.groups.map((group) => (
        <div
          key={group.id}
          className={group.insertable > 0 ? "wd-nb__group" : "wd-nb__group wd-nb__group--linked"}
          data-testid="nb-group"
        >
          <div className="wd-nb__head">
            <h3 className="wd-nb__name" id={`nb-group-${group.id}`}>
              {group.account}{" "}
              <span className="wd-nb__meta">
                ({plural(group.campaigns.length, "campaign")}, {group.manager})
              </span>
            </h3>
            {group.insertable > 0 ? (
              <button
                type="button"
                className="wd-nb__insert"
                onClick={() =>
                  onNotice(`Insert into sheet is a placeholder in Phase 1 (nothing was written for ${group.account}).`)
                }
              >
                <span className="wd-nb__play" aria-hidden>
                  &#9654;
                </span>{" "}
                Insert {plural(group.insertable, "row")} into sheet
              </button>
            ) : (
              <span className="wd-nb__linked">All already linked to a sheet row &mdash; needs a value filled in by hand</span>
            )}
          </div>
          <div className="wd-tablecard wd-nb__card">
            <table className="wd-table wd-nb__table" aria-label={`${group.account} campaigns`}>
              <thead>
                <tr>
                  <th className="is-left">Campaign</th>
                  <th className="is-left">Category</th>
                  <th className="is-right">Spend</th>
                  <th className="is-left">Sheet link</th>
                </tr>
              </thead>
              <tbody>
                {group.campaigns.map((c) => (
                  <tr key={c.name}>
                    <td className="is-left">{c.name}</td>
                    <td className="is-left">{c.category ?? <span className="wd-dash">&mdash;</span>}</td>
                    <td className="is-right">{formatCurrency(c.spend)}</td>
                    <td className="is-left">
                      {c.sheetRow === null ? (
                        <span className="wd-badge wd-badge--amber wd-nb__pill">not in sheet</span>
                      ) : (
                        <span className="wd-badge wd-nb__pill wd-nb__pill--row">row {c.sheetRow}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </section>
  );
}
