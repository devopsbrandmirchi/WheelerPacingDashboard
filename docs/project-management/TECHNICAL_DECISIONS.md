# Technical Decisions Register

Chronological register of architectural decisions. Never silently change an approved decision: add a new entry that
supersedes it, with the owner's approval. Proposals are listed separately and are **not** approved decisions.

Statuses: `Approved` (confirmed by the project owner) · `Proposed` · `Superseded` · `Rejected`.

TD-001 to TD-007 were stated by the project owner in the governance brief of 2026-12-20 and are recorded as
**Approved**. The date column is the date they were recorded in this repository.

**2026-12-21:** TD-008 (Supabase PostgreSQL as the sole database) supersedes TD-003 (MongoDB Atlas) and amends TD-001,
TD-002, TD-004 and TD-006 where they referred to MongoDB or synchronization. TD-003 is kept below, marked Superseded,
for history only; it must not be followed.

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
- **Status:** Approved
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
- **Status:** **Accepted**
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

---

## Implementation-level choices already present in the code (recorded for transparency)

These were made during Phase 1. They are **not** among the owner-approved decisions above; revisit if they cause
problems. Source of truth: the referenced files.

| Choice | Where | Note |
| --- | --- | --- |
| Next.js 16.5.3 with `cacheComponents` and `partialPrefetching` | `next.config.ts` | Newer than common training data — see `AGENTS.md` |
| Custom CSS, no UI component library | `src/styles/dashboard.css` | Chosen to match the screenshots exactly |
| `lucide-react` for icons | `package.json` | Only runtime dependency besides Next/React |
| en-IN number grouping (`$3,97,810`) | `formatters.ts` | Matches the reference screenshots |
| Pacing colour bands differ from KPI buckets | `configuration.ts` | Inferred from the screenshots |
| Synthetic fixtures generated by script | `scripts/generate-fixtures.mjs` | Fitted to reference values; not real data |
| Playwright runs against `next start` on port 3100 | `playwright.config.ts` | Requires a prior build |

Zod (validation) and Vitest (unit/integration testing) are part of the intended stack (TD-008) but are **not yet
installed**; Playwright is installed.

## Proposed / open items (NOT decisions)

- Which Supabase key type each server-side data-access path uses (publishable key + RLS vs. service-role key).
- Where aggregation runs (SQL / database functions vs. server code) — depends on Phase 2 findings and performance.
- API shape and caching strategy.
- Whether Supabase-side indexes or views are needed (would require separate owner approval).
- Network-level protection of the deployed site.
