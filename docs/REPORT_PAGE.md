# Report Page (`/report`) — implementation notes

Scope: the **No-Budget Report** tab only (the only tab with a reference design). The other five sub-tabs
(Budget Mismatch, Access Issues, Uncategorized, Zero Last-Day Spend, Daily Snapshots) render a "not available in this
phase" message. Nothing is read from Supabase or MongoDB: the page is fixture-driven (Phase 1).

## What the page shows (reference order)

1. Overview-style two-row header with **Report** selected, then the Report sub-navigation (six tabs).
2. The shared filter area (dates, primary filters, search, pacing %, value filters, action buttons, data-status strip).
3. **No-Budget Report (69)** heading, the explanation paragraph (with **Insert into sheet** in bold) and the
   *Export No-Budget Report (.xlsx)* button.
4. One block per account (21 groups, ordered by account name): `Account (N campaigns, Manager)`, then either
   *▶ Insert N row(s) into sheet* (campaigns not yet linked to a sheet row) or *All already linked to a sheet row — needs a
   value filled in by hand*, then a table: Campaign / Category / Spend / Sheet link. Campaigns are sorted by spend,
   largest first; a missing category shows a dash; the sheet link is a *not in sheet* pill or a *row N* pill.

## Components

| Reused unchanged | Reused with a small additive change | New |
| --- | --- | --- |
| `SharedFilterArea`, `DataStatusStrip`, all filter components, `usePacingDashboard`, `wd-tablecard` / `wd-table` / `wd-badge` styles | `DashboardHeader` – `activeNav` accepts `"Report"` and `variant="report"` (same markup as `overview`, adds the class `wd-header--report` with slightly tighter spacing); `MainNavigation` – the **Report** button now navigates to `/report` (Issues & Flags stays a placeholder) | `report/ReportDashboard`, `ReportSubNavigation`, `NoBudgetReportTab`, `app/report/page.tsx`, `modules/report/*` |

The Pacing and Overview pages were **not** altered to make this page easier: their markup, CSS rules and behaviour are
unchanged (their existing tests pass unchanged). The only shared-component edits are the two additive ones above, plus
new `.wd-nb*` / `.wd-header--report` / `.wd-main--report` CSS rules appended to `dashboard.css`.

## Fixtures

`src/modules/report/fixtures/referenceNoBudget.ts` – 21 account groups / 69 campaigns. The groups visible in the four
screenshots (Bama RV, Beaver Coach Sales, Broadway Greenville, Chesaco RV, FIFE RV CENTER, Honda HFX, SB- McKibben
Powersports Sebring, The RV Store, Tipton Motorsports, Youngblood RV and the 11-campaign Knoxville group) are
transcribed. The screenshots only show part of the page, so Topper's RV and the other named groups are **synthetic
placeholders** chosen to reach the header total (69). `calculations.ts` (`buildNoBudgetReport`) sorts and derives the
insertable counts and the total. `configuration.ts` holds the period baseline (shared with the Overview: Dec 1–21 vs
Nov 1–30, "today" 2026-12-22), the data-status values and the tab list.

## Tests

`tests/report-page.spec.ts` (13 tests): model (69 campaigns / 21 groups, ordering, insertable counts); header, main
navigation and sub-navigation selected state; filter area markup identical to Pacing and Overview; heading, explanation
and export button; group headings, Insert buttons vs the "linked" note, table columns, pills, dash for a missing
category; placeholder notices; date change + Apply; Clear all; other tabs are placeholders; Overview ↔ Pacing ↔ Report
navigation; Pacing/Overview keep their own header; no console errors and no page-level horizontal overflow at 1840×956,
1849×977, 1861×964, 1720×900, 1536×766, 1440×900, 1366×768.

## Visual acceptance (2026-12-22)

Tool: `node tools/compare-report.mjs <p1|p2|p3|p4> [--anchor "#nb-group-<slug>" --at <y>] [--crop x,y,w,h --zoom n]`.
It renders `/report` in Chromium at 1540 CSS px wide, device scale factor 1.2, `en-GB`, downsamples to the reference
width (1024 px), aligns, and reports the mean absolute luminance difference (0–255) per 40 px band. References are read
from a local Cursor assets folder (not committed: they show real dealer names); output goes to the git-ignored
`tools/out/`.

| Reference | Region | Mean abs. luminance diff after calibration (first pass) |
| --- | --- | --- |
| p1 | header, filters, heading, Bama RV | 9.2 (9.7; the first pass had a 12 px gap error) |
| p2 | Beaver Coach Sales … Honda HFX | 7.4 (16.0) |
| p3 | SB- McKibben … Topper's RV | 7.1 |
| p4 | Knoxville group, Youngblood RV | 7.4 (8.6) |

Calibration from the comparison: header spacing (`wd-header--report`), explanation/export/group spacing, row and header
heights, table column paddings (the table uses automatic column layout like the reference; the widths then fall where the
reference columns fall within ~1–3 px), the table card extending to 14 px from the right edge, button and pill font
sizes. Residual differences are text anti-aliasing and the items below, so **the page is close to, but not identical
with, the reference**.

## Remaining differences (honest list)

1. **Font rendering**: ClearType in the references vs grayscale in the headless capture; dominates the residual diff.
2. **Date separators and long-label multi-select widths** in the shared filter area come from the shared Pacing
   components, which were intentionally not changed.
3. **Synthetic rows**: groups not visible in the screenshots are placeholders, so everything below Topper's RV
   cannot be compared.
4. **Reference widths**: the screenshots come from browser windows of ~1536–1544 CSS px; sizes were fitted at 1540. Other
   widths use the same CSS and were checked for overflow only.
5. The first screenshot has a few pixels of extra white at the top; that strip is not reproduced.
6. Export, *Insert into sheet*, *Budget Sheet*, *Keyword Audit Dashboard* are inert placeholders (a toast only); the
   Insert confirmation dialog described in the text is not designed yet.
7. Tables use `white-space: nowrap`; at narrow widths a long campaign name scrolls inside its own table card.

## Assumptions

- The Report uses the same fixture "today" and baseline periods as the Overview, and its filters are shared UI only:
  they do not filter the fixture rows yet.
- "Insert N rows" counts campaigns without a sheet row; groups where all campaigns are linked show the note instead.
