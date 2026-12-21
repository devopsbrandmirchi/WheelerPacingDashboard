"use client";

import { ArrowLeft, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { MultiSelectFilter } from "@/components/filters/MultiSelectFilter";
import { DataTable, type Column } from "@/components/tables/DataTable";
import { formatCurrency, formatCurrency2, formatFraction, formatInt } from "@/modules/budgetSheet/formatters";
import { dealerAllocation, uniqueSorted } from "@/modules/budgetSheet/summaries";
import type { BreakdownRow, BudgetCampaign, BudgetDealer, CampaignFlag } from "@/modules/budgetSheet/types";
import { Dash, numberColumn, textColumn } from "./cells";

const FLAG_LABELS: Record<CampaignFlag, string> = {
  "blank-name": "Blank name",
  "blank-category": "Blank category",
  "unknown-category": "Unknown category",
  "blank-location": "Blank location",
  "no-amount": "No amount",
  "placeholder-row": "Placeholder",
};

const toOptions = (values: string[]) => values.map((v) => ({ value: v, label: v }));

type AccountTab = "campaigns" | "category" | "location";

const ACCOUNT_TABS: { id: AccountTab; label: string }[] = [
  { id: "campaigns", label: "Campaigns" },
  { id: "category", label: "By Category" },
  { id: "location", label: "By Location" },
];

interface AccountCampaignsProps {
  dealer: BudgetDealer;
  source: string;
}

/**
 * Inner page for one account (`/overview/[dealerId]`): the dealer sheet's campaign table with TOTAL row plus the
 * category / location breakdowns, in sub-tabs. Read-only; values are shown exactly as in the workbook.
 */
export function AccountCampaigns({ dealer, source }: AccountCampaignsProps) {
  const [tab, setTab] = useState<AccountTab>("campaigns");
  const [categories, setCategories] = useState<string[]>([]);
  const [locations, setLocations] = useState<string[]>([]);

  const allocation = useMemo(() => dealerAllocation(dealer), [dealer]);
  const categoryOptions = useMemo(() => toOptions(uniqueSorted(dealer.campaigns.map((c) => c.category))), [dealer]);
  const locationOptions = useMemo(() => toOptions(uniqueSorted(dealer.campaigns.map((c) => c.location))), [dealer]);

  const rows = useMemo(
    () =>
      dealer.campaigns.filter(
        (c) => (categories.length === 0 || categories.includes(c.category ?? "(none)")) && (locations.length === 0 || locations.includes(c.location ?? "(none)")),
      ),
    [dealer, categories, locations],
  );

  const filtered = categories.length > 0 || locations.length > 0;
  const totalRow = useMemo<BudgetCampaign>(() => {
    const sum = (pick: (c: BudgetCampaign) => number | null) => rows.reduce((s, c) => s + (pick(c) ?? 0), 0);
    const budget = dealer.sheetBudget ?? dealer.monthlyBudget ?? 0;
    const amount = sum((c) => c.amount);
    return {
      sheetRow: -1,
      name: filtered ? "TOTAL (filtered rows)" : "TOTAL",
      category: null,
      location: null,
      type: null,
      percentBudget: sum((c) => c.percentBudget),
      override: null,
      amount,
      effectivePercent: budget > 0 ? amount / budget : 0,
      warnings: [],
    };
  }, [rows, dealer, filtered]);

  const columns = useMemo<Column<BudgetCampaign>[]>(
    () => [
      numberColumn<BudgetCampaign>("row", "Row", "Sheet row", 52, (c) => (c.sheetRow > 0 ? c.sheetRow : null), (v) => String(v)),
      {
        id: "name",
        headerLabel: "Subcampaign",
        header: "Subcampaign",
        width: 330,
        align: "left",
        sortValue: (c) => c.name,
        cell: (c) => (c.name ? <span className={c.sheetRow < 0 ? "" : "wd-name wd-name--wrap"}>{c.name}</span> : <Dash />),
      },
      textColumn<BudgetCampaign>("category", "Category", 130, (c) => c.category, { wrap: true }),
      textColumn<BudgetCampaign>("location", "Location", 120, (c) => c.location, { wrap: true }),
      textColumn<BudgetCampaign>("type", "Campaign Type", 120, (c) => c.type),
      numberColumn<BudgetCampaign>("percent", "% Budget", "% Budget", 85, (c) => c.percentBudget, formatFraction),
      numberColumn<BudgetCampaign>("override", "$ Override", "$ Override", 95, (c) => c.override, formatCurrency2),
      numberColumn<BudgetCampaign>("amount", "Amount", "Amount", 95, (c) => c.amount, formatCurrency2),
      numberColumn<BudgetCampaign>("effective", "Effective %", "Effective %", 90, (c) => c.effectivePercent, formatFraction),
      {
        id: "notes",
        headerLabel: "Notes",
        header: "Notes",
        width: 150,
        align: "left",
        sortValue: (c) => c.warnings.length,
        cell: (c) =>
          c.warnings.length === 0 ? (
            <Dash />
          ) : (
            <span className="wd-badges">
              {c.warnings.map((f) => (
                <span key={f} className="wd-badge wd-badge--amber">
                  {FLAG_LABELS[f]}
                </span>
              ))}
            </span>
          ),
      },
    ],
    [],
  );

  const breakdownColumns = useMemo<Column<BreakdownRow>[]>(
    () => [
      textColumn<BreakdownRow>("name", "Name", 160, (r) => r.name, { wrap: true }),
      numberColumn<BreakdownRow>("campaigns", "Rows", "Rows", 55, (r) => r.campaigns, formatInt),
      numberColumn<BreakdownRow>("percent", "% of Budget", "% of Budget", 90, (r) => r.percent, formatFraction),
      numberColumn<BreakdownRow>("amount", "$ Amount", "$ Amount", 95, (r) => r.amount, formatCurrency2),
    ],
    [],
  );
  const breakdownTotal = useMemo<BreakdownRow>(
    () => ({ name: "TOTAL", campaigns: dealer.campaigns.length, percent: allocation.percent, amount: allocation.amount }),
    [dealer, allocation],
  );

  const notes = dealer.warnings;
  const budget = dealer.sheetBudget ?? dealer.monthlyBudget;

  return (
    <div className="wd-app">
      <DashboardHeader
        subtitle={`${dealer.name} \u00B7 Budget plan from ${source} \u00B7 ${formatInt(dealer.campaigns.length)} campaign rows \u00B7 Read-only`}
        activeNav="Overview"
      />

      <div className="wd-subnav" role="tablist" aria-label="Account views">
        <span className="wd-subnav__label">{dealer.name}</span>
        {ACCOUNT_TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={t.id === tab} className="wd-subnav__tab" onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
        <Link href="/overview" className="wd-subnav__tab wd-subnav__tab--link">
          <X size={12} strokeWidth={2.4} aria-hidden />
          Clear account filter
        </Link>
      </div>

      <main className="wd-main">
        <Link href="/overview" className="wd-btn-back">
          <ArrowLeft size={13} strokeWidth={2.4} aria-hidden />
          Back to account rollup
        </Link>

        <h2 className="wd-section__title wd-section__title--lg">{dealer.name} &mdash; campaigns</h2>
        <p className="wd-explain">
          {dealer.manager ?? "No manager"} &middot; {dealer.category ?? "No category"} &middot; {dealer.status ?? "No status"} &middot;
          Monthly Budget {budget === null ? "not on file" : formatCurrency(budget)} &middot; {formatInt(dealer.campaigns.length)}{" "}
          campaign row(s) from sheet &ldquo;{dealer.sheetName}&rdquo;. Amount = $ Override when present, otherwise % Budget &times; Monthly
          Budget. Rows are shown exactly as in the workbook.
          {dealer.remarks ? <> Remarks: {dealer.remarks}</> : null}
        </p>

        {notes.length > 0 && (
          <ul className="wd-notes" aria-label="Notes about this account">
            {notes.map((n, i) => (
              <li key={`${n.code}-${i}`} className={n.severity === "warning" ? "wd-notes__item wd-notes__item--warning" : "wd-notes__item"}>
                {n.message}
              </li>
            ))}
          </ul>
        )}

        {tab === "campaigns" && (
          <>
            <section className="wd-filters wd-filters--inline" aria-label="Campaign filters">
              <div className="wd-filters__row">
                <MultiSelectFilter label="Campaign Category" options={categoryOptions} selected={categories} onChange={setCategories} />
                <MultiSelectFilter label="Location" options={locationOptions} selected={locations} onChange={setLocations} />
                <span className="wd-count" aria-live="polite">
                  {rows.length} of {dealer.campaigns.length} campaigns
                </span>
              </div>
            </section>

            <DataTable
              label={`${dealer.name} campaigns`}
              columns={columns}
              rows={rows}
              totalRow={totalRow}
              getRowKey={(c) => String(c.sheetRow)}
              minWidth={1300}
              defaultSort={{ columnId: "row", direction: "asc" }}
              emptyMessage="No campaigns match the current filters."
            />
          </>
        )}

        {tab === "category" && (
          <section aria-labelledby="bs-bd-cat">
            <h3 className="wd-section__title" id="bs-bd-cat">
              Category breakdown
            </h3>
            <DataTable
              label="Category breakdown"
              columns={breakdownColumns}
              rows={allocation.byCategory}
              totalRow={breakdownTotal}
              getRowKey={(r) => r.name}
              minWidth={380}
              defaultSort={{ columnId: "name", direction: "asc" }}
            />
          </section>
        )}

        {tab === "location" && (
          <section aria-labelledby="bs-bd-loc">
            <h3 className="wd-section__title" id="bs-bd-loc">
              Location breakdown
            </h3>
            <DataTable
              label="Location breakdown"
              columns={breakdownColumns}
              rows={allocation.byLocation}
              totalRow={breakdownTotal}
              getRowKey={(r) => r.name}
              minWidth={380}
              defaultSort={{ columnId: "name", direction: "asc" }}
            />
          </section>
        )}
      </main>
    </div>
  );
}