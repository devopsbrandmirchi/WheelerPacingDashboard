# Technical Decisions Register

Chronological register of architectural decisions. Never silently change an approved decision: add a new entry that
supersedes it, with the owner's approval. Proposals are listed separately and are **not** approved decisions.

Statuses: `Approved` (confirmed by the project owner) · `Proposed` · `Superseded` · `Rejected`.

TD-001 to TD-007 were stated by the project owner in the governance brief of 2026-12-20 and are recorded as
**Approved**. The date column is the date they were recorded in this repository.

**2026-12-21:** TD-008 (Supabase PostgreSQL as the sole database) supersedes TD-003 (MongoDB Atlas) and amends TD-001,
TD-002, TD-004 and TD-006 where they referred to MongoDB or synchronization. TD-003 is kept below, marked Superseded,
for history only; it must not be followed.

**2026-12-24:** TD-012 (Serpulix file feed) supersedes TD-008 as the Google Ads data source. TD-013 supersedes TD-005
(named-user login). TD-014 records the approved fixture-content change. TD-011 (MongoDB roster only) remains in force
for roster data. TD-015 adds MongoDB `users` and `roles` for login. TD-016 adds a signed-in Profile page. TD-017 lets a
signed-in user update their own password. TD-018 lets an admin add emp manager logins from Profile. TD-019 records the
owner-requested Profile layout refresh. TD-008 is kept below, marked Superseded, for history only.

---

## TD-001: Next.js modular monolith

- **Date:** 2026-12-20
- **Status:** Approved
- **Context:** A single team builds the UI and the API/data-access layer; hosting target is Vercel.
- **Decision:** One Next.js (App Router, React, TypeScript) application, organised into modules, deployed as one unit.
- **Reason:** Simplest deployment and the shortest path from UI to API on Vercel; domain logic is already separated in
  `src/modules/pacing`.
- **Consequences:** Backend code lives in the same repository (Route Handlers and a server-side service layer). Module
  boundaries must be kept by convention (no framework imports in `modules/*`). Query-heavy requests may strain
  serverless limits (to be assessed in Phases 3 and 6).

## TD-002: Supabase remains the original source of truth

- **Date:** 2026-12-20
- **Status:** Approved (amended 2026-12-21 by TD-008: Supabase is now also the only database)
- **Context:** Google Ads data already exists in a Supabase account.
- **Decision:** Supabase stays the authoritative source; this project reads from it and does not own or alter it.
- **Reason:** Avoid duplicating ingestion and keep one authoritative record.
- **Consequences:** Phase 2 must be read-only. No derived copy of the data exists elsewhere (see TD-008).

## TD-003: MongoDB Atlas is the reporting database

- **Date:** 2026-12-20
- **Status:** **Superseded by TD-008 on 2026-12-21. Do not implement. Retained for history only.**
- **Context:** Dashboard queries were thought to need a reporting-optimised store separate from the source.
- **Decision (original, cancelled):** Use MongoDB Atlas as the reporting database, populated by scheduled
  synchronization from Supabase.
- **Reason (original):** Reporting workloads and schema decoupled from the source system.
- **Consequences (original):** Would have needed a synchronization pipeline, idempotent upserts, indexes and
  reconciliation. None of this was ever built; no MongoDB resource was ever created.

## TD-004: Frontend reads data through backend APIs

- **Date:** 2026-12-20
- **Status:** Approved (amended 2026-12-21 by TD-008: the data source is Supabase; direct browser access with the
  publishable key is permitted only where appropriate and protected by correct RLS)
- **Context:** Today the UI reads bundled fixtures in the browser.
- **Decision:** The browser reads data through Next.js server-side code (Route Handlers / server components). It must
  never hold privileged credentials; direct browser-to-Supabase access, if ever used, is limited to the publishable key
  behind correctly configured RLS (TD-008).
- **Reason:** Keeps credentials server-side and lets calculations/filtering move to the server.
- **Consequences:** An API contract must be designed in Phase 3; client-side aggregation in `modules/pacing` will be
  superseded by server-side equivalents while keeping one definition of each calculation.

## TD-005: No frontend login or registration in the initial release

- **Date:** 2026-12-20
- **Status:** **Superseded by TD-013 on 2026-12-24.**
- **Context:** Initial version targets internal use without user accounts.
- **Decision:** No login, registration or user-management UI in the initial release.
- **Reason:** Owner scope decision.
- **Consequences:** Read APIs have no per-user authorization. Exposure of the deployed site is an open question
  (see ARCHITECTURE.md §12) and must be raised with the owner before production.

## TD-006: Backend credentials and maintenance endpoints must be protected

- **Date:** 2026-12-20
- **Status:** Approved (amended 2026-12-21 by TD-008: synchronization endpoints no longer exist; the rule applies to
  credentials and to any maintenance/write endpoint that might ever be added)
- **Context:** Database credentials are sensitive even without user login.
- **Decision:** Privileged credentials exist only in server-side environment variables; any maintenance endpoint must
  be protected; no secrets in the repository or documentation.
- **Reason:** Prevent unauthorized data access, abuse and cost.
- **Consequences:** The exact protection mechanism, if any is needed, is **not yet chosen** and must be recorded as a
  new decision when designed (Phase 3/6).

## TD-007: The approved Pacing UI must be preserved during backend integration

- **Date:** 2026-12-20
- **Status:** Approved
- **Context:** Phase 1 reproduces the owner's reference screenshots (conditionally accepted).
- **Decision:** The Pacing interface is frozen. Backend/data integration must not change its appearance or behaviour
  without explicit owner approval.
- **Reason:** The screenshots and `docs/DESIGN_SPECIFICATION.md` are the design authority.
- **Consequences:** Replace the data source behind the existing components; any visual change needs approval and a
  record in this file and in the CHANGELOG.

## TD-008: Supabase PostgreSQL is the sole database (no MongoDB, no synchronization)

- **Date:** 2026-12-21
- **Status:** **Superseded by TD-012 on 2026-12-24. Do not implement. Retained for history only.**
- **Supersedes:** TD-003 (previous proposal to use MongoDB Atlas as an intermediate reporting database, populated by
  scheduled synchronization from Supabase).
- **Context:** The data already lives in an existing Supabase PostgreSQL database. The earlier plan copied it into
  MongoDB Atlas for reporting.
- **Decision:** Use the existing Supabase PostgreSQL database directly as the **sole** database for the Wheeler Search
  Pacing Dashboard. Data flow: Supabase PostgreSQL → Next.js server-side data-access layer → Next.js APIs / server
  components → dashboard frontend. Data access uses the Supabase JavaScript client, server-side wherever possible.
  The publishable/anon key may be used only where appropriate and protected by correctly configured RLS; the
  service-role/secret key stays exclusively on the server and is used only when genuinely required and appropriately
  authorized. No database credentials, service-role keys or sensitive configuration are exposed to the client.
  Supporting stack: Next.js Route Handlers and server-side service modules, Zod for validation, Vitest and
  Playwright for testing.
- **Explicitly removed:** MongoDB Atlas; MongoDB collections and document schemas; Supabase-to-MongoDB transfer;
  scheduled database synchronization; historical import and incremental upserts into MongoDB; MongoDB indexes and
  aggregation pipelines; MongoDB reconciliation and retention strategies. **No other intermediate database replaces
  it.** Supabase remains the source of truth.
- **Reason:** Avoid unnecessary infrastructure, duplicated data, synchronization complexity, operational overhead and
  potential data inconsistencies.
- **Consequences:** Dashboard queries, filtering and aggregation must be designed efficiently against Supabase.
  Query performance and database load must be evaluated before production deployment (Phases 3 and 6). RLS posture
  and access permissions must be reviewed (Phase 2 inspection, Phase 3 design). Any Supabase-side change (indexes,
  views, policies) needs separate explicit owner approval. The roadmap shrinks from seven to six phases.
- **Implementation status:** none. This is a documented decision only; no Supabase client, route handler or
  environment variable exists in the repository.

## TD-009: Overview page: read-only view of the master Excel workbook (snapshot)

- **Date:** 2026-12-21
- **Status:** **Approved by the owner** (plan "Budget Sheet viewer", owner answers: read-only page, one-time snapshot
  conversion, budget-only content, current theme unchanged; **amended 2026-12-21: the page lives under the main "Overview"
  button, not under "Budget Sheet"**)
- **Context:** The owner holds `All Dealers Pacing Sheets - Master.xlsx` (roster of 112 dealers, 17 campaign categories and
  one budget-allocation sheet per dealer). It contains budgets only (no spend, clicks or impressions).
- **Decision:** Add a separate `/overview` route, opened from the existing "Overview" main-navigation button, that
  displays the workbook read-only in three sub-tabs (Overview, Manager Rollup, Accounts); each account name opens an inner page `/overview/[dealerId]` and each manager name opens `/overview/managers/[manager]` (that manager's accounts), both prerendered from the snapshot). The
  workbook is converted by `npm run import:budget` into a JSON snapshot that the page reads at build time. All logic is
  in `src/modules/budgetSheet` (no framework imports). Irregularities in the workbook are flagged, never corrected.
- **Relationship to TD-007 (frozen Pacing UI):** the Pacing page, its fixtures, styles and behaviour are unchanged. Only
  additive CSS (`.wd-section`, `.wd-card*`, `.wd-badges`, `.wd-notes*`, `.wd-btn-back`, `.wd-breakdowns`, `.wd-filters--inline`
  in `dashboard.css`, using existing theme tokens) and the main navigation wiring (`MainNavigation` now routes between
  Pacing and Overview) were added. The "Budget Sheet" button is unchanged (still an inert placeholder; no `/budget-sheet` route). The screenshots used as layout reference are dark; the page deliberately keeps the
  current light navy/beige theme.
- **Data handling:** the snapshot (`src/modules/budgetSheet/data/budget-sheet.json`) and the import report
  (`docs/project-management/BUDGET_SHEET_IMPORT_REPORT.md`) contain real dealer names and Google Ads / GA4 IDs and the
  GitHub repository is **public**, so both are **git-ignored**. Consequence: a fresh clone shows a "no snapshot" message on
  the page until `npm run import:budget` is run, the data tests skip, and a Vercel deployment would need the snapshot
  produced at build time (open item for Phase 6, or replaced by Supabase data in Phase 4).
- **Does not change:** TD-008. Supabase remains the only database for live data; this page is a static view of a file.
- **Implementation status:** implemented 2026-12-21 (see CHANGELOG).


## TD-010: Pacing account inner page (`/pacing/[accountId]`) — narrow exception to TD-007

- **Date:** 2026-12-21
- **Status:** **Approved by the owner** (request: clicking an account name on the Pacing tab must open an inner page,
  following the reference screenshot of the account drill-down)
- **Decision:** The account names in the Pacing table are now real links to `/pacing/[accountId]` (previously inert
  `href="#"`). That route renders the existing Pacing dashboard scoped to one account: it starts on the By Campaign tab
  with the Account filter preselected, shows the account name before the sub-tabs, a "Clear account filter" link, a
  "Back to account rollup" link and an "<Account> — campaigns" heading. All four sub-tabs, the date controls, filters and
  calculations are reused unchanged. One page per fixture account is prerendered (`generateStaticParams`).
- **Relationship to TD-007:** no restyling or re-layout of the Pacing page. Only behaviour of the account link and the
  optional account header on the sub-nav were added (reusing the additive `.wd-subnav__label` / `.wd-btn-back` CSS).
- **Not included:** filters and dates are not carried between pages (the inner page starts with the default period).
- **Implementation status:** implemented 2026-12-21 (see CHANGELOG).

## TD-011: MongoDB Atlas holds only `dealers`, `managers` and `categories` (scoped partial reversal of TD-008)

> **Amendment 2026-12-21 (owner request "need a table Manager and Categories"):** two lookup collections were added next
> to `dealers`: `managers` (9 distinct managers) and `categories` (7 distinct **account** categories: RV, Boats,
> Powersports, Service, Motorcycle, Auto, Apartment), each `{ _id: slug, name }` with a unique index on `name`, derived
> from the roster. They are standalone lookups; `dealers` is unchanged (no `managerId` / `categoryId` links). Where the
> text below says "exactly one collection", read "exactly these three".
>
> **Amendment 2026-12-24 (TD-015):** MongoDB may also hold login `users` and `roles` (`admin`, `emp`). Google Ads
> metrics still stay out of MongoDB.

- **Date:** 2026-12-21 (revised the same day: first three collections from fixtures, then one `dealers` collection)
- **Status:** **Approved by the owner** (requests: "in db add manager, accounts, accounts budget, not other things";
  then: the nine roster fields below, "remove the old data from db", "create those tables in DB"; owner chose one
  `dealers` collection and dropping the `sample_mflix` sample database)
- **Amends:** TD-008 (only for the one collection below). **Does not revive** TD-003 (no reporting database, no
  Supabase-to-MongoDB synchronization).
- **Decision:** An existing MongoDB Atlas cluster stores exactly one collection, `dealers` (database `wheeler_pacing`).
  Nothing else (campaigns, daily metrics, spend, clicks, impressions, conversions) is stored there. Supabase PostgreSQL
  remains the source for Google Ads data. The collection is seeded idempotently from the roster of the Budget Sheet
  snapshot (`src/modules/budgetSheet/data/budget-sheet.json`, 112 dealers) by `scripts/seed-mongodb.mjs`. The earlier
  fixture-based `managers` / `accounts` / `accountBudgets` design is superseded and removed.
- **Data model:** `dealers { _id (dealer id), dealerName, manager, category, googleAdsId, accountPresentIn,
  ga4PropertyId, homePageLink, budget, accountStatus }` with a `$jsonSchema` validator and indexes on `manager`,
  `accountStatus`, `googleAdsId`. Empty cells are `null`. The snapshot is git-ignored (real dealer data, public
  repository); the data lives only in the database.
- **Old data removed (2026-12-21):** the Atlas sample database `sample_mflix` was dropped.
- **Access and secrets:** the connection string is read from the server-side environment variable `MONGODB_URI`
  (git-ignored `.env.local`; Vercel project settings in production). It is never committed, logged or written in docs
  (TD-006). The data-access helpers in `src/server/mongo/` are server-only.
- **Relationship to TD-007:** no UI change. The UI still reads the fixtures; switching it to MongoDB reads would be a
  separate task needing owner approval.
- **Open items:** database name (default `wheeler_pacing`, override with `MONGODB_DB`); Atlas IP allow-list for Vercel;
  the credential first shared in chat must be rotated.
- **Implementation status:** implemented and run 2026-12-21: 112 documents in `wheeler_pacing.dealers`; the Atlas
  credential must still be rotated (it was shared in chat).

## TD-012: Serpulix file feed is the only Google Ads source

- **Date:** 2026-12-24
- **Status:** **Approved by the owner**
- **Supersedes:** TD-008 as the Google Ads data-source plan. TD-002 is amended: this project no longer reads an
  external Supabase database. TD-011 remains: MongoDB Atlas holds only the Master Sheet roster (`dealers`,
  `managers`, `categories`). TD-015 later adds MongoDB `users` and `roles` for login.
- **Context:** The earlier plan assumed Google Ads data already lived in a Supabase project "owned outside this
  project". That database was never connected, and no Supabase client exists in this repository. The Serpulix
  agreement of 23 Dec 2026 is that the dashboard reads no Serpulix database. Serpulix delivers Wheeler Google Ads
  data as daily files (`accounts`, `campaigns`, `campaign_day`) plus `manifest.json` in a private folder, downloaded
  with a read-only access key. Version 1 is a file feed, not an API.
- **Decision:** The Serpulix file feed is the only Google Ads source. The dashboard never connects to a Serpulix
  database (prod or staging) and does not use Supabase. Budgets, managers, categories and locations stay on the
  Master Sheet / Mongo roster. Pacing is computed in the dashboard. The imported feed copy is stored on the server
  outside the repository (git-ignored files in this round). Feed rows are not stored in MongoDB.
- **Reason:** Matches the Serpulix/Wheeler data agreement and keeps privileged feed credentials on the server.
- **Consequences:** Real feed data must not move until login is on every page, the repository is private, real rows
  are gone from the tree, data is read on the server, and Wheeler agrees in writing. The sample folder (made-up data)
  may be imported now. Join to the Master Sheet later uses `customer_id` and `campaign_id`.
- **Implementation status:** sample import on the server is in this round; the Pacing/Overview/Report UI still reads
  made-up fixtures. Real S3 download waits for Luke's export job and access key.

## TD-013: Named-user login on every page and data route

- **Date:** 2026-12-24
- **Status:** **Approved by the owner**
- **Supersedes:** TD-005
- **Context:** Real client spend cannot be shown on a public site. The Serpulix security requirements (S1, S7) need
  a login on every page and a way to add or remove a user. Public registration stays out of scope.
- **Decision:** Every page and every data route requires a named-user login. Sessions use an `httpOnly` cookie.
  Passwords are stored hashed. Storage location is amended by TD-015: MongoDB `users`, not a git-ignored user file.
  There is no public registration. Proxy performs an optimistic cookie check; the server Data Access Layer verifies
  the session on every page and Route Handler.
- **Relationship to TD-007:** the Pacing layout stays frozen. A separate `/login` page and a small Sign out control
  are the only chrome additions.
- **Implementation status:** implemented in this round.

## TD-014: Fixture names and amounts replaced with made-up values

- **Date:** 2026-12-24
- **Status:** **Approved by the owner**
- **Context:** The public repository and fixture UI contained real-looking dealer names and screenshot amounts.
- **Decision:** Tracked fixtures, tests, docs and screenshots use made-up names and amounts. Account/campaign counts
  and the Pacing layout stay the same. This is a data-content change, not a restyle (TD-007).
- **Implementation status:** implemented in this round. Git history still holds the old rows, so the repository must
  be made private.

## TD-015: Named users and roles live in MongoDB

- **Date:** 2026-12-24
- **Status:** **Approved by the owner** (request: save users in MongoDB; two user types, `admin` and `emp`; create a
  role collection)
- **Amends:** TD-011 (MongoDB may also hold login users and roles; Google Ads metrics still stay out). TD-013
  (passwords are hashed in MongoDB `users`, not a git-ignored JSON file).
- **Decision:** Database `wheeler_pacing` gains `roles` (`admin`, `emp`) and `users`. Each user has a username, a
  hashed password and a `roleId` of `admin` or `emp`. Login reads MongoDB. There is still no public registration.
  Feed rows stay out of MongoDB.
- **Implementation status:** implemented in this round.

## TD-016: Signed-in Profile page

- **Date:** 2026-12-24
- **Status:** **Approved by the owner** (request: “i need a profile page”)
- **Amends:** TD-007 / TD-013 chrome: a Profile link sits next to Sign out. Pacing tables, filters and KPI cards stay
  frozen.
- **Decision:** `/profile` requires login and shows the signed-in username and role (`admin` or `emp`). Passwords and
  hashes are not shown. There is still no public registration. Password change is added by TD-017.
- **Implementation status:** implemented in this round.

## TD-017: Signed-in users can update their own password

- **Date:** 2026-12-24
- **Status:** **Approved by the owner** (request: “update password”)
- **Amends:** TD-016 (Profile is no longer display-only).
- **Decision:** On `/profile`, the signed-in user enters the current password and a new password twice. The new
  password is stored hashed in MongoDB `users`. The current password must match. Users cannot change another
  account’s password from this page.
- **Implementation status:** implemented in this round.

## TD-018: Admin can add emp manager logins from Profile

- **Date:** 2026-12-24
- **Status:** **Approved by the owner** (request: “Admin can add the emp manegar in this page”)
- **Amends:** TD-016 / TD-017 (Profile also has an admin-only add-employee form).
- **Decision:** On `/profile`, a signed-in admin can add an emp user by entering a manager username and a password
  twice. The password is stored hashed in MongoDB `users` with `roleId` `emp`. An existing username is rejected.
  Emp users do not see this form and cannot add users. There is still no public registration. The `managers` roster
  collection is unchanged.
- **Implementation status:** implemented in this round.

## TD-019: Profile page layout refresh

- **Date:** 2026-12-24
- **Status:** **Approved by the owner** (request: “make the design good”, with the Profile screenshot)
- **Amends:** TD-007 only for `/profile`. Pacing tables, filters and KPI cards stay frozen.
- **Decision:** `/profile` uses the dashboard card style in a wider layout. Account details and password sit in one
  card. Admin Add employee sits in a second card, with current emp usernames shown as chips. Emp users still see only
  their own account card.
- **Implementation status:** implemented in this round.

---

---

## Implementation-level choices already present in the code (recorded for transparency)

These were made during Phase 1. They are **not** among the owner-approved decisions above; revisit if they cause
problems. Source of truth: the referenced files.

| Choice | Where | Note |
| --- | --- | --- |
| Next.js 16.5.3 with `cacheComponents` and `partialPrefetching` | `next.config.ts` | Newer than common training data — see `AGENTS.md` |
| Custom CSS, no UI component library | `src/styles/dashboard.css` | Chosen to match the screenshots exactly |
| `lucide-react` for icons | `package.json` | Only runtime dependency besides Next/React |
| en-IN number grouping (`$4,12,500`) | `formatters.ts` | Matches the reference screenshots |
| Pacing colour bands differ from KPI buckets | `configuration.ts` | Inferred from the screenshots |
| Synthetic fixtures generated by script | `scripts/generate-fixtures.mjs` | Made-up names and amounts (TD-014) |
| Playwright runs against `next start` on port 3100 | `playwright.config.ts` | Requires a prior build |
| `exceljs` (dev dependency) reads the workbook | `scripts/import-budget-sheet.mjs` | Only used by the import script (TD-009) |

Zod (validation) and Vitest (unit/integration testing) were part of the superseded TD-008 stack and are **not
installed**; Playwright is installed.

## Proposed / open items (NOT decisions)

- When to switch Pacing / Overview / Report from fixtures to the imported feed copy.
- Production persistence of the feed store on Vercel (the current git-ignored files are for local/sample use).
- Wheeler's named-user list for production.
- Master Sheet `campaign_id` column ownership, required before a later join by ID.
