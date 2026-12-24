# Changelog

Chronological record of completed phases, significant features, architectural changes, database changes, security
improvements, bug fixes and test/acceptance milestones. Newest first. Do not record every minor code edit.
Format: `YYYY-MM-DD — [category] description (evidence)`.

Categories: `phase` · `feature` · `architecture` · `database` · `security` · `fix` · `test` · `docs`.

## 2026-12-24

- **database** — TD-015: MongoDB `roles` (`admin`, `emp`) and `users` (hashed password + `roleId`). Login reads MongoDB. `npm run seed:auth` creates the collections; `npm run auth:user` adds or removes a user.
- **architecture** — Serpulix file feed is the Google Ads source (TD-012). Supabase discovery is dropped. MongoDB holds the roster (TD-011) and, after TD-015, login users and roles.
- **security** — Named-user login on every page and `/api/*` (TD-013, TD-015): `/login`, hashed passwords in MongoDB `users`, `httpOnly` session cookie, `src/proxy.ts`, `verifySession()`. Unauthenticated pages redirect to `/login`; unauthenticated API calls return 401. Responses use `Cache-Control: private, no-store`.
- **security** — Fixture dealer names and screenshot-facing fixture names replaced with made-up values (TD-014). Committed screenshots that showed the old rows were removed from the working tree. Git history still holds the old names.
- **feature** — Sample feed import (`npm run import:feed`) with checksum and row-count checks, atomic store swap, git-ignored `.data/feed/`. UI still reads fixtures.
- **feature** — Signed-in Profile page at `/profile` (TD-016): username and role, Profile link in the header. Passwords are not shown.
- **feature** — Profile password update (TD-017): current password required; new password stored hashed.
- **feature** — Admin can add an emp manager login from `/profile` (TD-018). Emp users cannot.
- **feature** — Profile page layout refresh (TD-019): wider card layout, role badge, emp usernames as chips. Pacing UI unchanged.
- **test** — Playwright logs in first against MongoDB. Unauthenticated route, 401, sample import and S1–S4 checks added. Profile route, password update and admin add-employee covered.

## 2026-12-22


- **feature** — **Report page (No-Budget Report tab) built to the reference screenshots (fixture-driven).** New route
  `/report`: Overview-style header with Report selected (additive `report` header variant), six-tab Report
  sub-navigation, the shared filter area, and the No-Budget Report (heading, explanation, export button, one block per
  account with an Insert button or the "already linked" note and a Campaign / Category / Spend / Sheet link table).
  The main-navigation Report button now navigates; Pacing and Overview markup, CSS and behaviour are unchanged. Other
  tabs are placeholders. Fixtures in `src/modules/report` (groups not visible in the screenshots are synthetic). See
  `docs/REPORT_PAGE.md`. Not claimed pixel-identical.
- **test** — `tests/report-page.spec.ts` (13 tests). Full suite 54 passed / 19 skipped (snapshot absent) / 0 failed;
  tsc / ESLint / build pass.
- **docs** — `tools/compare-report.mjs` (reference-vs-implementation comparison helper for the Report page).
- **feature** — **Overview page rebuilt to the reference screenshots (fixture-driven).** New sections in reference order:
  7 KPI cards, "Estimated data" note, pacing snapshot, 7 account-category cards, 8 manager cards, manager × category
  matrix; header `overview` variant with two placeholder link buttons; Overview / Manager Rollup sub-navigation.
  The filter area was extracted from `PacingDashboard` into `SharedFilterArea` and is rendered by both pages (identical
  markup, same state hook). `usePacingDashboard`, `DataStatusStrip`, `DashboardHeader` and `MainNavigation` gained
  optional props with unchanged defaults, so Pacing behaviour is unchanged. Fixtures in `src/modules/overview`; CSS is
  additive. See `docs/OVERVIEW_PAGE.md` (components, fixtures, tests, visual results, remaining differences,
  assumptions). Not claimed pixel-identical.
- **test** — `tests/overview-page.spec.ts` (10 tests); budget-snapshot tests in `overview.spec.ts` / `sorting.spec.ts`
  adapted and gated on the snapshot. 41 passed, 19 skipped (snapshot absent), tsc / ESLint / build pass.
- **docs** — `tools/compare-overview.mjs` (reference-vs-implementation comparison helper for the Overview page).

## 2026-12-21

- **database** — **MongoDB `managers` and `categories` tables (TD-011 amendment).** Added to `wheeler_pacing` next to `dealers`: `managers` (9 documents) and `categories` (7 account categories), each `{ _id, name }` with validator and unique name index, derived from the roster by `scripts/seed-mongodb.mjs`. Server-only `getManagers()` / `getCategories()` added; 1 new mapping test. `dealers` unchanged.
- **database** — **MongoDB Atlas `dealers` collection (TD-011, scoped partial reversal of TD-008).** Dropped the Atlas sample database `sample_mflix`; created `wheeler_pacing.dealers` (validator + indexes) with 112 dealers and 9 fields (dealerName, manager, category, googleAdsId, accountPresentIn, ga4PropertyId, homePageLink, budget, accountStatus) from the Budget Sheet roster. `scripts/seed-mongodb.mjs` (`npm run seed:mongodb`), pure mapping `src/server/mongo/mapping.mjs`, server-only `getDealers()` in `src/server/mongo/`. Replaces the earlier managers/accounts/accountBudgets design. No campaigns/metrics in MongoDB; UI unchanged (still reads fixtures). Connection string only via `MONGODB_URI` (git-ignored `.env.local`).
- **fix** — Dev-only hydration-mismatch warning on /pacing: a browser extension (QuillBot, data-qb-installed) adds attributes to <html> before React hydrates. suppressHydrationWarning added to <html>/<body> in src/app/layout.tsx; no app data or rendering code was at fault.
- **feature** — **Visible ascending / descending sort on every table.** Every sortable header now shows an arrow (faint up/down when idle, solid for the active direction, drawn with CSS), the active sort is always shown (also the default order), headers can be sorted from the keyboard, and the Pacing, Overview, Manager Rollup, Accounts and account campaign tables are covered by 	ests/sorting.spec.ts (4 tests: every column toggles ascending/descending and the rows really are in order). Playwright expect timeout raised to 10 s. 47 tests pass.
- **feature** — **Search box in every filter dropdown.** All multi-select filters (Pacing and Overview pages, account campaign filters) now show a search box, and the Value-filter "value" dropdown (up to 1,644 entries) is a searchable single-select (SearchableSelect, additive CSS, same look and width). Short fixed lists (operators, metric, dimension, date presets) stay native selects. 2 new tests; 43 Playwright tests pass.
- **test** — Filter audit 	ests/filters.spec.ts (15 tests): every Pacing filter (Manager, Account, Account Category, Campaign Category, Location, Campaign, Search, Pacing %, Value filters, Clear all, date presets/custom/Apply) checked against counts computed directly from the fixture JSON. All pass; no application bug found. 41 Playwright tests pass.
- **feature** — **Manager inner page (TD-009).** Manager names on the Overview page (Manager Rollup, manager x category table, manager cards, Accounts tab) are links to /overview/managers/[manager]: Overview and Accounts views scoped to that manager's accounts, with Back / Clear manager filter. One new Playwright test; 26 tests pass.
- **feature** — **Pacing account inner page (TD-010).** Account names in the Pacing table now open `/pacing/[accountId]`:
  the existing Pacing views scoped to that account (By Campaign first), with the account name and "Clear account filter"
  in the sub-nav and a "Back to account rollup" link. Owner-approved narrow exception to TD-007; no restyling. One new
  Playwright test; 25 tests pass.

- **feature** — **Overview page (TD-009).** New read-only `/overview` route opened from the existing main "Overview"
  button (the "Budget Sheet" button is unchanged and inert; first built under `/budget-sheet`, moved the same day at the owner's request), with Overview, Manager Rollup and Accounts sub-tabs (each account name opens its own inner page `/overview/[dealerId]` with Campaigns / By Category / By Location sub-tabs) built from
  `All Dealers Pacing Sheets - Master.xlsx` (112 dealers, 1,599 campaign rows, active budget $397,810; figures match the
  owner's reference screenshots). `npm run import:budget` converts the workbook into a JSON snapshot and an import
  report; irregularities (e.g. 9 rows with category "Generic", 4 dealers whose % does not add up to 100%, shared Google
  Ads IDs) are flagged, not corrected. Logic in `src/modules/budgetSheet`. Visual change approved by the owner; current
  light theme kept (additive CSS only); Pacing page and fixtures unchanged. Snapshot and report are git-ignored
  (public repository, real dealer data).
- **test** — Added `tests/overview.spec.ts` (6 data/summary tests, 7 page tests). Full run: `tsc --noEmit`,
  `npm run lint`, `npm run build` pass; 24 Playwright tests pass (11 existing Pacing tests unchanged + 13 new).
- **docs** — Added TD-009, data dictionary §7 (workbook structure and irregularities) and status/handover updates.

- **architecture** — **Decision TD-008: Supabase PostgreSQL is the sole database; MongoDB Atlas removed.** The
  dashboard will read directly from the existing Supabase database through a server-side Next.js data-access layer
  (Supabase JS client, Route Handlers/server components, Zod validation; Vitest + Playwright testing). Service-role key
  server-side only; publishable key only where protected by RLS. **Supersedes TD-003** (MongoDB Atlas as intermediate
  reporting database) — the previous Supabase-to-MongoDB transfer, scheduled synchronization, MongoDB collections,
  indexes, aggregation, reconciliation and retention plans are **superseded and cancelled** (none was ever
  implemented). TD-001, TD-002, TD-004 and TD-006 were amended accordingly.
- **docs** — Roadmap impact: reduced from seven to six phases. Former Phase 3 (MongoDB architecture) and Phase 4
  (Supabase → MongoDB synchronization) removed. New numbering: 1 Pacing UI (completed, conditionally accepted,
  unchanged) · 2 Supabase Database Discovery and Data Audit (**next, not started**) · 3 Supabase Data Access and
  Application Architecture · 4 Real Data Integration · 5 Additional Dashboard Modules · 6 Testing, Security and
  Production Deployment. All project-management documents were updated for consistency. Documentation only: no
  application code, UI, database, environment or deployment configuration was changed.

## 2026-12-20

- **docs** — Created the project-management documentation set (`docs/project-management/`): master plan, status,
  roadmap, architecture, technical decisions (TD-001–TD-007), data dictionary template, developer handover, this
  changelog. (This initial set described a Supabase → MongoDB architecture and a seven-phase roadmap; that part was
  **superseded on 2026-12-21** — see TD-008.) Status claims were verified by re-running the quality gates. No application code was changed.
- **phase** — Phase 1 (Pacing Dashboard UI) **completed, conditionally accepted**. Conditions: manual visual
  verification only, documented visual differences, owner sign-off not recorded. Evidence: `docs/VISUAL_ACCEPTANCE_REPORT.md`.
- **test** — Acceptance gates passing: `tsc --noEmit`, `npm run lint`, `npm run build`, 11 Playwright tests
  (`tests/pacing-dashboard.spec.ts`).
- **feature** — Four Pacing sub-tabs (Pacing, By Category, By Location, By Campaign) with shared filters, date
  comparison controls, KPI cards (Pacing tab), sortable tables with Total row, value filters, fixture data
  (112 accounts / 1,644 campaigns) generated by `scripts/generate-fixtures.mjs`.
- **feature** — Responsive desktop behaviour verified at 1720×900, 1600×900, 1440×900, 1366×768 (screenshots in
  `docs/screenshots/`; no page-level horizontal overflow at 1720×900 and 1440×900).
- **architecture** — Initial front-end architecture: framework-free domain module `src/modules/pacing`, generic
  `DataTable`, single state hook, custom CSS design system (see `docs/COMPONENT_ARCHITECTURE.md`).
- **docs** — Phase 1 design documentation: `DESIGN_SPECIFICATION.md`, `COMPONENT_ARCHITECTURE.md`,
  `VISUAL_ACCEPTANCE_REPORT.md`.

_No database, security or backend changes have been made to date._
