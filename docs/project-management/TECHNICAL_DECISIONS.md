# Technical Decisions Register

Chronological register of architectural decisions. Never silently change an approved decision: add a new entry that
supersedes it, with the owner's approval. Proposals are listed separately and are **not** approved decisions.

Statuses: `Approved` (confirmed by the project owner) · `Proposed` · `Superseded` · `Rejected`.

TD-001 to TD-007 were stated by the project owner in the governance brief of 2026-12-20 and are recorded as
**Approved**. The date column is the date they were recorded in this repository.

---

## TD-001: Next.js modular monolith

- **Date:** 2026-12-20
- **Status:** Approved
- **Context:** A single team builds the UI, API layer and sync logic; hosting target is Vercel.
- **Decision:** One Next.js (App Router, React, TypeScript) application, organised into modules, deployed as one unit.
- **Reason:** Simplest deployment and the shortest path from UI to API on Vercel; domain logic is already separated in
  `src/modules/pacing`.
- **Consequences:** Backend code lives in the same repository (Route Handlers and a server-side service layer). Module
  boundaries must be kept by convention (no framework imports in `modules/*`). Heavy sync jobs may later strain
  serverless limits (to be assessed in Phase 4).

## TD-002: Supabase remains the original source of truth

- **Date:** 2026-12-20
- **Status:** Approved
- **Context:** Google Ads data already exists in a Supabase account.
- **Decision:** Supabase stays the authoritative source; this project reads from it and does not own or alter it.
- **Reason:** Avoid duplicating ingestion and keep one authoritative record.
- **Consequences:** Phase 2 must be read-only; reporting data in MongoDB is derived and must be reconcilable to Supabase.

## TD-003: MongoDB Atlas is the reporting database

- **Date:** 2026-12-20
- **Status:** Approved
- **Context:** Dashboard queries need a reporting-optimised store separate from the source.
- **Decision:** Use MongoDB Atlas as the reporting database, populated by scheduled synchronization from Supabase.
- **Reason:** Reporting workloads and schema are decoupled from the source system.
- **Consequences:** Needs a synchronization pipeline, idempotent upserts, indexes and reconciliation (Phases 3–4).
  Collection design is **not** decided.

## TD-004: Frontend reads reporting data through backend APIs

- **Date:** 2026-12-20
- **Status:** Approved
- **Context:** Today the UI reads bundled fixtures in the browser.
- **Decision:** The browser reads data only through Next.js backend APIs, never directly from Supabase or MongoDB.
- **Reason:** Keeps credentials server-side and lets calculations/filtering move to the server.
- **Consequences:** An API contract must be designed in Phase 5; client-side aggregation in `modules/pacing` will be
  superseded by server-side equivalents while keeping one definition of each calculation.

## TD-005: No frontend login or registration in the initial release

- **Date:** 2026-12-20
- **Status:** Approved
- **Context:** Initial version targets internal use without user accounts.
- **Decision:** No login, registration or user-management UI in the initial release.
- **Reason:** Owner scope decision.
- **Consequences:** Read APIs have no per-user authorization. Exposure of the deployed site is an open question
  (see ARCHITECTURE.md §12) and must be raised with the owner before production.

## TD-006: Backend credentials and synchronization endpoints must be protected

- **Date:** 2026-12-20
- **Status:** Approved
- **Context:** Synchronization endpoints and database credentials are sensitive even without user login.
- **Decision:** Credentials exist only in server-side environment variables; synchronization (and any maintenance)
  endpoints must be protected; no secrets in the repository or documentation.
- **Reason:** Prevent unauthorized data access, abuse and cost.
- **Consequences:** The exact protection mechanism is **not yet chosen** and must be recorded as a new decision when
  designed (Phase 4/7).

## TD-007: The approved Pacing UI must be preserved during backend integration

- **Date:** 2026-12-20
- **Status:** Approved
- **Context:** Phase 1 reproduces the owner's reference screenshots (conditionally accepted).
- **Decision:** The Pacing interface is frozen. Backend/data integration must not change its appearance or behaviour
  without explicit owner approval.
- **Reason:** The screenshots and `docs/DESIGN_SPECIFICATION.md` are the design authority.
- **Consequences:** Replace the data source behind the existing components; any visual change needs approval and a
  record in this file and in the CHANGELOG.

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

## Proposed / open items (NOT decisions)

- Scheduler technology for sync (Vercel Cron vs. other).
- Which Supabase credential type the sync uses (read-only vs. service role).
- MongoDB collection layout (raw daily facts vs. pre-aggregated collections).
- API shape and caching strategy.
- Network-level protection of the deployed site.
