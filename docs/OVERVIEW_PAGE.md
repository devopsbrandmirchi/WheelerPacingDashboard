# Overview Page (`/overview`) — implementation notes

**Status:** implemented 2026-12-22 from three owner-supplied reference screenshots (top, middle, lower part of the
page). Fixture-driven, read-only. No Supabase, no MongoDB, no Issues & Flags, no Report.
**Verdict:** close visual match, **not claimed to be pixel-identical** (see "Visual acceptance" and "Remaining differences").

## What the page shows (reference order)

1. Header (shared header component, `overview` variant) with the *Budget Sheet* and *Keyword Audit Dashboard* link buttons
   (visual placeholders, no navigation), main navigation with **Overview** selected.
2. Sub-navigation: **Overview** (selected) and **Manager Rollup** (existing implementation, unchanged).
3. The **shared filter area** (period/compare dates + Apply, Manager / Account / Account Category / Campaign Category /
   Location / Campaign, search, pacing %, Clear all + count, value filters, Add & apply filter, No-Budget Report,
   Export to Excel) and the data status strip.
4. Seven KPI cards, then the "Estimated data" note.
5. *Pacing snapshot (current period) — Active accounts*: On pace (85–115%) / Watch (over/under pacing) / Off pace.
6. *Account categories (Active accounts)*: 7 cards.
7. *Active accounts by manager*: 8 cards.
8. *Budget by manager × category (Active accounts)*: 9 rows (8 managers + Total), dash for empty cells, bold totals.

## Components

| Reused unchanged | Reused with a small additive change | New |
| --- | --- | --- |
| `DateRangeControls`, `PrimaryFilters`, `MultiSelectFilter`, `SearchPacingFilter`, `ValueFilters`, `MainNavigation` markup, `ManagerRollupTab` | `usePacingDashboard(accountId?, options?)` – optional `DashboardPeriodOptions` (per-page "today" and baseline periods; Pacing keeps its defaults); `DataStatusStrip` – optional `meta` prop (defaults to the Pacing fixture meta); `DashboardHeader` – `variant="overview"` (default variant untouched); `MainNavigation` – `showSheetButton` prop (default `true`); `PacingDashboard` – now renders the shared filter area | `filters/SharedFilterArea` (the filter area + strip + placeholder toast, extracted from `PacingDashboard`, used by **both** pages), `overview/OverviewSubNavigation`, `OverviewKpiCards`, `EstimatedDataNote`, `PacingSnapshot`, `AccountCategoryCards`, `ManagerSummaryCards`, `ManagerCategoryBudgetTable`, `OverviewSummaryTab` |

`SharedFilterArea` is the single implementation of the filter area: Pacing and Overview render byte-identical markup
(asserted by `tests/overview-page.spec.ts`). Both pages use the same state hook, so Apply / Clear all / value filters
behave identically. The state is per page (it is not persisted across route navigation).

## Fixtures

`src/modules/overview/fixtures/referenceOverview.ts` holds the figures transcribed from the screenshots, kept apart
from components: 8 inactive accounts, 0 access errors, 104 active accounts with a budget, current spend $2,35,668,
compare spend $3,80,945, pacing snapshot 57 / 40 / 7, 7 account categories and 25 manager × category cells.
`calculations.ts` derives everything else (category cards, manager cards, matrix, totals) so the numbers reconcile by
construction: 104 active accounts, $3,97,810 total budget, 112 accounts in total.
`configuration.ts` defines the Overview "today" (2026-12-22) and baseline periods (Dec 1–21 vs Nov 1–30).
The "Estimated data" note lists synthetic Pacing-fixture account names, **not** the real dealer names visible in the
screenshot (public repository).

## Tests

- `tests/overview-page.spec.ts` (new, 10 tests): fixture reconciliation, header/nav/sub-nav selected state, shared
  filter area identical to Pacing, section order and contents, matrix columns/rows/dashes/bold Total, date change +
  Apply updates the displayed period, Clear all, Overview ↔ Pacing navigation, Pacing header unchanged, no console
  errors and no page-level horizontal overflow at 1840×956, 1849×977, 1861×964, 1720×900, 1536×766, 1440×900, 1366×768.
- `tests/overview.spec.ts` / `tests/sorting.spec.ts`: the budget-snapshot tests (git-ignored snapshot, skipped when it
  is absent) were adapted to the new page (no Accounts tab / Status filter, Budget Sheet no longer in the main
  navigation). Those adapted tests **could not be executed on the machine used for this change** (no snapshot).

## Visual acceptance (2026-12-22)

Tool: `node tools/compare-overview.mjs <r1|r2|r3> [--anchor "#id" --at <y>] [--crop x,y,w,h --zoom n]` renders `/overview`
in Chromium at the reference geometry (viewport 1533 CSS px wide, device scale factor 1.2, `en-GB`), downsamples to the
reference width (1024 px), searches for the best small alignment offset and reports the mean absolute luminance
difference (0–255) per 40 px band. The reference images are read from a local Cursor assets folder (not committed:
they show real dealer names). Comparison images are written to the git-ignored `tools/out/`.

| Reference | Region | Mean abs. luminance diff (after calibration) | Alignment offset (crop) |
| --- | --- | --- | --- |
| r1 (1840×956 px) | header → KPI cards → estimated-data note | 8.4 (first pass 10.0) | 0, 0 |
| r2 (1849×977 px) | pacing snapshot, account categories | 8.0 (first pass 11.0) | 4, 4 |
| r3 (1861×964 px) | manager cards, matrix | 8.4 (first pass 12.5) | 5, 0 |

Calibration changes made from the comparison: lighter main-content background (`#f4f2ef`, header and filters stay on
the beige body), label size/colour, manager-card value size and text width (line wraps now match the reference),
snapshot card height, estimated-note spacing, table card extends into the right padding like the Pacing table card.
Layout checks (Chromium, DSF 1) at all seven required viewports plus 1533×797: no page horizontal overflow, 7 / 7 / 8
cards each stay on one row, no console errors, the matrix card never needs to scroll at ≥1366 px (any scroll would be
confined to the table container: `min-width: 900px`, `overflow: auto`).

## Remaining differences (honest list)

1. **Font rendering**: references were captured with Windows ClearType in a headed browser; the headless capture uses
   grayscale anti-aliasing, so text looks slightly lighter. This dominates the residual luminance difference.
2. **Date separators**: native date inputs show `01 – 12 – 2026` in headless Chromium vs `01 / 12 / 2026` in the reference
   (existing Pacing behaviour, not changed).
3. **Filter button widths**: the shared multi-select buttons are wider for long labels ("Account Category: All") than in
   the reference. This is the existing Pacing implementation (shared on purpose); it was **not** changed so that Pacing
   does not regress. Tightening it would change both pages.
4. **Pacing main background**: the Pacing page uses the beige body colour for its main area, whereas the Pacing and
   Overview references show the lighter `#f4f2ef` there. Only the Overview was changed (`.wd-main--overview`).
5. **Logo**: the existing logo asset (shared) differs slightly from the screenshot's rendering.
6. **Estimated-data note**: different (synthetic) account names, so its text wraps differently.
7. **Reference widths**: the three screenshots come from windows of slightly different widths/crops; r3 is cropped at
   the right edge, so the right edge of the matrix card could not be verified exactly.
8. The header link buttons ("Budget Sheet", "Keyword Audit Dashboard") are inert placeholders.

## Assumptions

- Overview data is static fixture data. The shared filters change the filter state/count and the displayed period, but
  the pacing snapshot, category cards, manager cards and matrix are not re-filtered (the fixture managers and categories
  differ from the Pacing fixtures). Spend for periods other than the reference range is scaled by the number of days
  (placeholder, replaced by real daily data in Phase 4).
- "Today" for the Overview is 2026-12-22 (the screenshot date); Pacing keeps 2026-12-20.
- Manager Rollup keeps its existing implementation; it needs the git-ignored budget snapshot and otherwise shows an
  explanatory message. The old Accounts tab is no longer in the sub-navigation (its component file is left in place).
- The matrix is not sortable (the reference shows no sort controls).
