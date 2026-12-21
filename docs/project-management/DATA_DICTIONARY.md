# Data Dictionary

Last updated: 2026-12-21. **Status: template + known requirements only.** The only database is the existing Supabase
PostgreSQL database (TD-008). No Supabase table or column names are recorded here because none have been investigated
yet; they are filled in during Phase 2 (read-only discovery). **Do not invent names, fields or relationships; mark
anything not yet verified as `UNKNOWN` / `UNRESOLVED` until Phase 2 verifies it.**

Never record credentials, tokens or connection strings here. Use only safe, non-sensitive example values.

---

## 1. How to document a Supabase table

Copy this block once per Supabase table during Phase 2.

```
### Supabase: <schema.table name>

- Purpose:
- Primary / unique key:
- Relationships (FK → table.column):
- RLS enabled / policies summary (inspection only):
- Row count / date coverage / last refreshed (as of <date>):
- Dashboard usage (which tab / metric):

| Column | Data type | Nullable | Key | Example (safe) | Dashboard field it feeds | Transformation / derivation rules | Status (verified / UNRESOLVED) |
| ------ | --------- | -------- | --- | -------------- | -------------------------------- | --------------------------------- | ------------------------------ |
```

Supabase tables inventoried so far: **none**.

---

## 2. Known requirements (what the dashboard needs)

Derived from the implemented front-end domain model (`src/modules/pacing/types.ts`, `calculations.ts`). The "Source"
column is `UNKNOWN` (unresolved) until Phase 2 identifies it. **Phase 2 acceptance requires each row to have a
Supabase source or a documented gap.**

### 2.1 Entities and dimensions

| Dashboard field | Meaning | Type in current fixtures | Used by | Source (Supabase) |
| --- | --- | --- | --- | --- |
| Account id / name | Google Ads account (dealer) | string | all tabs; account links | UNKNOWN |
| Manager | Person managing the account | string (5 distinct in fixtures) | filter, Pacing table | UNKNOWN |
| Account category | Grouping of accounts | string (5 distinct) | filter | UNKNOWN |
| Account status | active / paused / removed | enum | KPI "Accounts (Active + Paused)" excludes removed | UNKNOWN |
| Location | Geographic grouping (state-like value) | string (12 distinct) | filter, By Location | UNKNOWN — account-level and/or campaign-level? |
| Campaign id / name | Google Ads campaign | string | By Campaign, campaign filter | UNKNOWN |
| Campaign category | e.g. Make/Manufacturer, Dealer/Generic, Type New, Shopping, PMax… | string (18 distinct) | filter, By Category | UNKNOWN — derived from campaign name or stored? |
| Campaign type | Search / PMax / Shopping / Local-Smart / Demand Gen (shown in header subtitle) | — | informational | UNKNOWN |

### 2.2 Budget data

| Dashboard field | Meaning | Notes | Source |
| --- | --- | --- | --- |
| Account monthly budget | Monthly budget per account from the "master sheet" | `null` = no budget on file ("No budget on file" badge) | UNKNOWN (budget master data source is an open Phase 2 question) |
| Campaign budget ("Amount") | Monthly budget per campaign from the sheet | `null` = none on file | UNKNOWN |

### 2.3 Daily metrics (per campaign per day, needed for any date range and for the compare period)

| Dashboard field | Meaning | Source |
| --- | --- | --- |
| Spend | Cost; the UI displays it with a `$` prefix, the source currency is UNKNOWN | UNKNOWN |
| Clicks | | UNKNOWN |
| Impressions | | UNKNOWN |
| Conversions | May be fractional (e.g. `3,001.7`) | UNKNOWN |
| Last-day spend / clicks | Values for "yesterday" (the last finalized day) | UNKNOWN (derivable from daily rows) |

Phase 1 fixtures hold only **aggregated** per-campaign totals for two fixed periods (Dec 1–19 2026 and Nov 1–30 2026).
Real data must be daily so any range can be computed; Phase 2 must confirm daily grain, history depth, currency,
timezone and finalization lag.

### 2.4 Derived metrics (current definitions, implemented in `src/modules/pacing/calculations.ts`)

These are the dashboard's business definitions today. Phases 3–4 must reproduce them server-side with one shared
definition. Confirm with the owner that they are correct for real data.

| Metric | Definition as implemented |
| --- | --- |
| Expected spend | `budget × Σ(days of the range inside each calendar month ÷ days in that month)`; `null` without a budget |
| Pacing % | `spend ÷ expected × 100` |
| Compare pacing % | `compare-period spend ÷ (budget × compare-period month share) × 100` |
| Per-day spend needed | `(budget − spend) ÷ days remaining in the month`; shown only when the current range is month-to-date (starts on the 1st, ends yesterday or earlier) and budget remains; otherwise "—" |
| CPC | `spend ÷ clicks` |
| CTR | `clicks × 100 ÷ impressions` |
| Last-day CPC | `last-day spend ÷ last-day clicks` |
| Share of total (`% of Total`) | `row spend ÷ total spend of all rows` |
| Change indicator | percent change current vs compare; colour rules: spend and pacing neutral, clicks/impressions/CTR/conversions higher-is-better, CPC lower-is-better |
| Pacing colour band | green 85–115, amber 60–85 and 115–140, red <60 or >140 (on the rounded value) |
| KPI buckets | "<85%", "85–110%", ">110%" pacing (account rows, excluding removed accounts) |
| Account budget under campaign filters | When a campaign-level filter is active, the account budget shown is scoped to the matching campaigns' budget share |

Placeholder (fixture-only, to be removed in Phase 4): metrics for custom ranges are scaled by `days/19` (current) and
`days/30` (compare).

### 2.5 Reference "today"

`REFERENCE_TODAY = "2026-12-20"` in `src/modules/pacing/configuration.ts` fixes "today" for the fixtures. Real data
integration must replace it with the real current date in the agreed timezone (UNKNOWN — Phase 2).

---

## 3. Source tables (Supabase) — to be populated in Phase 2

_None documented yet._

## 4. Dashboard field → Supabase source mapping — to be populated in Phase 2

_Not started. Every row of §2 must end up mapped to a verified Supabase table/column (or a documented gap). Requires
owner approval before Phase 3 design is finalized. This is a mapping to existing Supabase data only; there is no
secondary database._

## 5. RLS and access permissions of the relevant tables — to be populated in Phase 2

_Not inspected yet. UNRESOLVED._

## 6. Open data questions (to answer in Phase 2)

1. Which tables hold daily Google Ads metrics, and at what grain (account / campaign / ad group / day)?
2. How are accounts, managers, account categories and locations stored, and are they historical or current-only?
3. How are campaign categories assigned (stored column, rule on campaign name, sheet mapping)?
4. Where does budget master data live (Supabase table, Google Sheet, other) and how often does it change?
5. Date types, timezone and currency conventions; when is a day "final"?
6. History depth, gaps, duplicates and late-arriving corrections.
7. Do removed/paused accounts keep history?
8. Is there an existing definition of "No-Budget" accounts and of "Issues & Flags" (needed for Phase 5)?
9. Which relevant tables have RLS enabled, and what do the policies allow for the publishable and service-role keys?
10. Are there existing indexes supporting date-range and account/campaign filtering, and how large are the tables?

---

## 7. Budget workbook snapshot (Excel, used by the Overview page, TD-009)

Source file: `All Dealers Pacing Sheets - Master.xlsx` (a Google Sheets export, 114 sheets). Not a Supabase table. Converted
by `scripts/import-budget-sheet.mjs` into `src/modules/budgetSheet/data/budget-sheet.json` (git-ignored). Cached cell values
are read; the sheet's formulas are not recalculated. Types: `src/modules/budgetSheet/types.ts`.

| Sheet | Content |
| --- | --- |
| `Sheet1` | Roster, 112 dealers + TOTAL row. Columns: Dealer Name, Manager, Categories (account category), Google Ads ID, Account Present in which Account, GA4 Property ID, Home Page Link, Account Status (Active/Inactive), Account Status Reason, Remarks, Total Budget (= each dealer sheet's `B2`, sum $397,810). |
| `Category List` | The 17 allowed campaign categories. |
| 112 dealer sheets | `A1` dealer name, `B2` Monthly Budget, table from row 4: Subcampaign, Category, Location, Campaign Type, % Budget, $ Override (optional), Amount (= override if present, else % × B2), Effective % (= Amount / B2), then a TOTAL row and Category/Location Breakdown blocks (ignored by the importer; recomputed). Sheet names are cut at 31 characters, so dealers are matched through the `Total Budget` formula of `Sheet1`. |

Snapshot totals (2026-12-21): 112 dealers (104 Active, 8 Inactive with $0), 1,599 imported campaign rows (2 empty table
rows skipped), campaign Amounts sum to $397,430.94 vs. $397,810 of monthly budgets (difference comes from sheets whose
allocation does not add up, flagged per dealer).

Irregularities are kept as-is and flagged on the dealer (`warnings`) or the row (`warnings` flags): unknown category
("Generic" ×9), blank name/location/amount rows, empty table rows, duplicate subcampaign names, % ≠ 100%, amount sum ≠
budget, missing GA4 IDs, shared Google Ads / GA4 IDs (Kokomo ×2, Maddies ×6, Pierce ×3), placeholder budgets. Full list:
`docs/project-management/BUDGET_SHEET_IMPORT_REPORT.md` (generated, git-ignored).

Note for Phase 2 open question 4 ("where does budget master data live?"): this workbook is at least one current budget
source (`Monthly Budget` per dealer and per-campaign allocation); whether Supabase holds the same data is still unverified.
