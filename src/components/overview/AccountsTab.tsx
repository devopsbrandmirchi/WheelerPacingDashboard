"use client";

import Link from "next/link";
import { useMemo } from "react";
import { DataTable, type Column } from "@/components/tables/DataTable";
import { formatCurrency, formatInt } from "@/modules/budgetSheet/formatters";
import { WARNING_LABELS, budgetOf, isActive } from "@/modules/budgetSheet/summaries";
import type { BudgetDealer } from "@/modules/budgetSheet/types";
import { Dash, ManagerLink, numberColumn, safeHttpUrl, textColumn } from "./cells";

interface AccountsTabProps {
  dealers: BudgetDealer[];
}

/** Warning-level entries grouped by code, so a dealer with 5 identical issues shows one badge with a count. */
function warningGroups(dealer: BudgetDealer) {
  const groups = new Map<string, string[]>();
  for (const w of dealer.warnings) {
    if (w.severity !== "warning") continue;
    groups.set(w.code, [...(groups.get(w.code) ?? []), w.message]);
  }
  return [...groups.entries()].map(([code, messages]) => ({ code, messages }));
}

/** Accounts sub-tab: the roster (Sheet1) as a table; the account name opens that account's campaign allocation. */
export function AccountsTab({ dealers }: AccountsTabProps) {
  const columns = useMemo<Column<BudgetDealer>[]>(
    () => [
      {
        id: "account",
        headerLabel: "Account",
        header: "Account",
        width: 230,
        align: "left",
        sortValue: (d) => d.name,
        cell: (d) => (
          <Link className="wd-link wd-name wd-name--wrap" href={`/overview/${d.id}`}>
            {d.name}
          </Link>
        ),
      },
      {
        ...textColumn<BudgetDealer>("manager", "Manager", 85, (d) => d.manager),
        cell: (d) => (d.manager ? <ManagerLink name={d.manager} /> : <Dash />),
      },
      textColumn<BudgetDealer>("category", "Category", 100, (d) => d.category),
      {
        id: "status",
        headerLabel: "Status",
        header: "Status",
        width: 85,
        align: "left",
        sortValue: (d) => d.status ?? "",
        cell: (d) => (d.status ? <span className={`wd-badge ${isActive(d) ? "wd-badge--green" : "wd-badge--none"}`}>{d.status}</span> : <Dash />),
      },
      textColumn<BudgetDealer>("reason", "Status Reason", 150, (d) => d.statusReason, { wrap: true }),
      numberColumn<BudgetDealer>("budget", "Monthly Budget", "Monthly Budget", 105, budgetOf, formatCurrency),
      numberColumn<BudgetDealer>("campaigns", "Campaigns", "Campaigns", 85, (d) => d.campaigns.length, formatInt),
      {
        id: "warnings",
        headerLabel: "Warnings",
        header: "Warnings",
        width: 190,
        align: "left",
        sortValue: (d) => warningGroups(d).length,
        cell: (d) => {
          const groups = warningGroups(d);
          if (groups.length === 0) return <Dash />;
          return (
            <span className="wd-badges">
              {groups.map((g) => (
                <span key={g.code} className="wd-badge wd-badge--amber" title={g.messages.join("\n")}>
                  {WARNING_LABELS[g.code] ?? g.code}
                  {g.messages.length > 1 ? ` \u00D7${g.messages.length}` : ""}
                </span>
              ))}
            </span>
          );
        },
      },
      textColumn<BudgetDealer>("adsId", "Google Ads ID", 115, (d) => d.googleAdsId),
      textColumn<BudgetDealer>("ga4", "GA4 Property ID", 115, (d) => d.ga4PropertyId),
      textColumn<BudgetDealer>("presentIn", "Present in", 150, (d) => d.accountPresentIn, { wrap: true }),
      {
        id: "website",
        headerLabel: "Home Page",
        header: "Home Page",
        width: 210,
        align: "left",
        sortValue: (d) => d.homePage ?? "",
        cell: (d) => {
          const href = safeHttpUrl(d.homePage);
          if (!href) return d.homePage ? <span className="wd-name wd-name--wrap">{d.homePage}</span> : <Dash />;
          return (
            <a className="wd-link wd-name wd-name--wrap" href={href} target="_blank" rel="noopener noreferrer">
              {href.replace(/^https?:\/\//, "").replace(/\/$/, "")}
            </a>
          );
        },
      },
      textColumn<BudgetDealer>("remarks", "Remarks", 280, (d) => d.remarks, { wrap: true }),
    ],
    [],
  );

  return (
    <>
      <p className="wd-explain">
        {formatInt(dealers.length)} account(s) from the roster sheet. Click an account name to open its page with the campaign budget allocation
        (subcampaigns, % of budget, overrides and amounts). Amber badges mark irregularities found in that dealer&rsquo;s sheet
        (hover for details); values are shown exactly as in the workbook. Click a column header to sort.
      </p>
      <DataTable
        label="Accounts"
        columns={columns}
        rows={dealers}
        getRowKey={(d) => d.id}
        minWidth={1900}
        defaultSort={{ columnId: "account", direction: "asc" }}
        emptyMessage="No accounts match the current filters."
      />
    </>
  );
}
