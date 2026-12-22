# Component Architecture

```
src/
  app/                       layout.tsx, globals.css, pacing/page.tsx   (`/` → `/pacing` redirect is in next.config.ts)
  styles/dashboard.css       the visual system (see DESIGN_SPECIFICATION.md)
  modules/pacing/            all business logic — no JSX
    types.ts                 domain types (Account, Campaign, PacingRow, DashboardFilters, ValueFilter, …)
    configuration.ts         presets, pacing/KPI bands, tab + nav lists, fixture metadata
    dates.ts                 period presets, month overlap (REFERENCE_TODAY = 2026-12-20 lives in configuration.ts)
    calculations.ts          period context, expected spend, pacing, per-day need, CPC/CTR, change %, KPI summary
    aggregation.ts           campaign → account / category / location / campaign rows (+ Total row)
    filtering.ts             shared filter pipeline (campaign filters, value filters, search, pacing %)
    formatters.ts            en-IN currency / integer / percent formatting
    usePacingDashboard.ts    the single hook holding all dashboard state
    fixtures/                accounts.json, campaigns.json (generated), index.ts (typed loader)
  components/
    layout/                  DashboardHeader, MainNavigation, PacingSubNavigation
    filters/                 DateRangeControls, MultiSelectFilter, PrimaryFilters, SearchPacingFilter, ValueFilters
    dashboard/               PacingDashboard (composition), DataStatusStrip, KpiCards, ExplanationText
    tables/                  DataTable (generic), ComparisonMetric, PacingIndicator, metricColumns (column factories),
                             PacingTable, CategoryTable, LocationTable, CampaignTable
scripts/generate-fixtures.mjs   deterministic fixture generator (seeded PRNG, fitting to the reference numbers)
tests/                          Playwright UI tests;  tools/compare.mjs  reference-vs-implementation capture helper
```

## Data flow

`fixtures` (base campaign metrics: budget, spend/clicks/impressions/conversions for current and compare, last-day spend
and clicks) → `usePacingDashboard` →

1. `buildPeriodContext(appliedPeriod)` — month-overlap shares, days remaining, scaling.
2. `filterCampaigns(campaigns, filters)` — Manager / Account / Account Category / Campaign Category / Location /
   Campaign multiselects, search text and value filters (campaign-level).
3. `buildRows(tab)` — one aggregation per tab (account, category, location, campaign) using `finalizeRow`
   (the only place expected spend, pacing, per-day need, CPC, CTR and change values are computed).
4. `filterByPacing` — PACING % operator/value on the built rows.
5. The tab component maps rows to columns; `DataTable` handles sorting and the Total row.

Everything is derived with `useMemo`; filter state is shared by all four tabs, so switching tabs keeps filters.
No business calculation lives in a component: columns only format values already on `PacingRow`.

## Component contracts

- `DataTable<Row>`: `columns: Column<Row>[]` (`id`, `headerLabel`, `header`, `width`, `align`, `sortValue`, `cell`),
  `rows`, optional `totalRow`, `getRowKey`, `defaultSort`, `label`, `minWidth`. Sortable headers expose `aria-sort`.
- `metricColumns.tsx`: factories (`textColumn`, `countColumn`, `budgetColumn`, `spendColumn`, `perDayColumn`,
  `lastDaySpendColumn`, `lastDayCpcColumn`, `clicksColumn`, `impressionsColumn`, `cpcColumn`, `ctrColumn`,
  `conversionsColumn`, `pacingBadgeColumn`, …) so each tab table is a short list of columns.
- `ComparisonMetric`: current value + compare value + change indicator with a `higherIsBetter | lowerIsBetter | neutral` tone.
- `PacingIndicator` / `PacingBadge`: bar and pill, colour from `pacingTone`, fill from `pacingBarFill`.
- `PacingDashboard`: composes header, sub-nav, filters, strip, KPI cards (Pacing tab only), explanation, active table;
  placeholder buttons (No-Budget Report, Export to Excel) show a toast.

## Shared filter area and the Overview page

`filters/SharedFilterArea` renders the date controls, the filter row, the value filters and the data status strip (plus
the No-Budget Report / Export placeholder toast) from a `usePacingDashboard` result. `PacingDashboard` and
`OverviewDashboard` both render it, so the two pages share markup, CSS and state logic. The hook takes optional
`DashboardPeriodOptions` (per-page "today" and baseline periods). Overview-specific components live in
`components/overview/` with their fixtures and calculations in `modules/overview/`; see [OVERVIEW_PAGE.md](OVERVIEW_PAGE.md).

The Report page (`/report`) renders the same `SharedFilterArea` with the same hook; its components live in
`components/report/` and its fixtures in `modules/report/`; see [REPORT_PAGE.md](REPORT_PAGE.md).

## Replacing the fixtures later

Only `modules/pacing/fixtures/index.ts` knows where campaigns come from. A real data source must return the same
`Campaign[]`/`Account[]` shape; nothing else in the UI changes.
