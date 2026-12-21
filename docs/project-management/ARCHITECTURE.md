# Architecture

Last updated: 2026-12-21. Every section is labelled **IMPLEMENTED** (verified in the repository) or **PROPOSED**
(target design, not built, not yet approved in detail). Related: [PROJECT_MASTER_PLAN.md](PROJECT_MASTER_PLAN.md),
[TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md), front-end detail in [`../COMPONENT_ARCHITECTURE.md`](../COMPONENT_ARCHITECTURE.md).

> **Architecture decision of 2026-12-21 (TD-008):** the existing **Supabase PostgreSQL** database is the **only**
> database. The dashboard reads it directly through a server-side data-access layer. There is no intermediate,
> reporting or replica database and no data-synchronization job. Nothing below labelled PROPOSED has been built.

## 1. Overview

```
        (PROPOSED — not built)                                              (IMPLEMENTED today)
Supabase PostgreSQL  ──►  Next.js server-side data-access layer  ──►  Next.js Route Handlers /   ──►  Browser (React UI)
(only database,            (service modules, Zod validation,          server components            ◄──  currently reads local
 source of truth)           server-only credentials)                  (JSON / rendered output)          JSON fixtures instead
```

Today only the browser UI exists. It reads two JSON fixture files bundled into the app; there is no server-side data
access of any kind.

Target stack (PROPOSED unless stated): Next.js App Router (IMPLEMENTED) · React and TypeScript (IMPLEMENTED) ·
Tailwind CSS plus the existing custom styling (IMPLEMENTED) · Vercel hosting · Supabase PostgreSQL via the Supabase
JavaScript client · Zod validation · Vitest and Playwright testing (Playwright IMPLEMENTED; Zod, Vitest and the
Supabase client are **not installed**).

## 2. Application architecture — IMPLEMENTED

Next.js 16.5.3 App Router (`cacheComponents` and `partialPrefetching` enabled, Turbopack), React 19.3.1, TypeScript 5,
Tailwind CSS 4 (reset only) plus a hand-written stylesheet. A **modular monolith** (TD-001): one deployable app.
`/` redirects to `/pacing`; `/pacing` renders `PacingDashboard`; both are statically prerendered.

> `AGENTS.md` warns that this Next.js version has breaking changes. Read the relevant guide under
> `node_modules/next/dist/docs/` before writing framework-level code (especially Route Handlers and caching).

## 3. Browser / frontend layer — IMPLEMENTED

```
src/app/                     layout, globals.css, pacing/page.tsx   (`/` redirect is in next.config.ts)
src/components/{layout,filters,dashboard,tables}/   presentational + composition components
src/modules/pacing/          framework-free domain logic (types, calculations, aggregation, filtering, dates, formatters)
src/modules/pacing/usePacingDashboard.ts   the single state hook used by the dashboard
src/modules/pacing/fixtures/ accounts.json, campaigns.json, index.ts (typed loader)
src/styles/dashboard.css     approved visual system (frozen design)
```

Module boundaries (rules the code currently follows):

- `modules/pacing/*` contains **all business calculations** and has no JSX. Components only format values already on
  `PacingRow`.
- Only `fixtures/index.ts` knows where data comes from. Swapping it (Phase 4) must not change any component.
- `DataTable` is generic; per-tab tables are lists of columns built with `metricColumns.tsx` factories.
- Filtering pipeline order: `filterCampaigns` (campaign-level, including value filters) → `buildRows` per tab →
  `filterByPacing`.
- Filter state is shared by all four tabs.

Currently all filtering, aggregation, date arithmetic and metric calculation run **in the browser** over the complete
fixture dataset (1,644 campaigns). This will not scale to real data volumes and is expected to move server-side
(Phases 3–4).

Target rule (PROPOSED, TD-008): the browser never receives privileged credentials. It receives only the data the
dashboard needs, via Next.js APIs / server components.

## 4. Next.js server-side layer — PROPOSED (nothing implemented)

- Route Handlers under `src/app/api/...` and/or server components return the data the dashboard needs. No handlers
  exist today. The exact split between Route Handlers and server components is a Phase 3 design decision.
- Request parameters (period, compare period, filters, sort, pagination) are validated with Zod and bounded before they
  reach the data-access layer.
- Shared domain types (`modules/pacing/types.ts`) are the candidate API contract; the API shape is **not yet designed**.
- The pure functions in `modules/pacing/calculations.ts` are the candidate starting point for the centralized
  calculations and must stay the single definition of each metric. Where each calculation runs (SQL vs. server code)
  is a Phase 3 decision based on Phase 2 findings and query performance.

## 5. Supabase data-access layer — PROPOSED (nothing implemented)

- Server-side modules (for example under `src/server/...`; location not yet decided) own all Supabase queries, query
  construction, mapping of rows to domain types, and error translation.
- Reusable query/service modules per concern (accounts, campaigns, daily metrics, budgets), each returning typed,
  validated results. Components and Route Handlers never build raw queries.
- Uses the Supabase JavaScript client, **server-side wherever possible**.
- Avoids unnecessary queries and repeated calculations (batching, selective columns, server-side filtering and
  pagination, caching where safe). Strategy is a Phase 3 deliverable.
- The table and column names it will query are **UNKNOWN** until Phase 2 (see [DATA_DICTIONARY.md](DATA_DICTIONARY.md)).
- This layer is read-only unless the owner explicitly approves otherwise (writing back to Supabase is out of scope).

## 6. Supabase PostgreSQL — the only database (existing; integration PROPOSED)

| System | Role | Notes |
| --- | --- | --- |
| Supabase PostgreSQL | Only database; source of truth for Google Ads data and (if stored there) budget master data (TD-002, TD-008) | Existing database owned outside this project. Schema unknown until Phase 2. No client, credentials or code exist in this repository. |

No other database, cache-as-database, replica, warehouse or synchronization job is part of the architecture, **with one
scoped exception (TD-011, IMPLEMENTED):** a MongoDB Atlas database (`wheeler_pacing`) that holds only the `dealers` collection
(112 dealers, 9 roster fields) plus the `managers` (9) and `categories` (7 account categories) lookup collections, seeded from the Budget Sheet snapshot by `scripts/seed-mongodb.mjs` and read through the
server-only `getDealers()` in `src/server/mongo/`. It holds no Google Ads metrics and is not wired into the UI.

Consequence to manage (TD-008): dashboard queries, filtering and aggregation run against the live database, so query
efficiency, indexing and database load must be evaluated before production (Phases 3 and 6). Any index, view, function
or policy change in Supabase requires a separate, explicit owner approval; none is made or assumed by these documents.

## 7. Authentication, authorization and RLS — PROPOSED

- No frontend login or registration in the initial release (TD-005). Read APIs therefore have no per-user
  authorization; exposure of the deployed site is an **open question for the owner** (see §11).
- **Row Level Security (RLS):** the publishable/anon key may be used only where appropriate and only against tables
  whose RLS policies are correctly configured. Which tables have RLS enabled, and what the policies allow, is
  **UNKNOWN** until Phase 2 inspects them (read-only); Phase 3 reviews them and proposes any changes to the owner.
- The service-role/secret key bypasses RLS. It is used **only on the server**, only when genuinely required, and only
  behind code paths that are appropriately authorized and that limit what they return.
- Which key each data-access path uses is a Phase 3 decision, recorded as a new TD entry.

## 8. Environment variables and secret management — none exist today

`MONGODB_URI` (required) and `MONGODB_DB` (optional, default `wheeler_pacing`) are used by the MongoDB seed script and
`src/server/mongo/` (TD-011): server only, git-ignored `.env.local`, never `NEXT_PUBLIC_`. Otherwise no `process.env`
usage exists. Proposed **names only** (final names to be
confirmed when the code is written; values must never be written in documentation or committed):

| Proposed name | Purpose | Exposure |
| --- | --- | --- |
| `MONGODB_URI` / `MONGODB_DB` | MongoDB Atlas connection (TD-011, `dealers`, `managers`, `categories` only) | **Server only. Never `NEXT_PUBLIC_`, never logged** |
| `SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | URL is not secret; the `NEXT_PUBLIC_` form is needed only if browser code uses it |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or anon key) | Publishable key, only if the browser ever queries Supabase | Public by design; safe **only** with correct RLS |
| `SUPABASE_SERVICE_ROLE_KEY` (secret key) | Privileged server-side access, only if genuinely required | **Server only. Never `NEXT_PUBLIC_`, never sent to the client, never logged** |

Boundaries:

1. No variable may be prefixed `NEXT_PUBLIC_` unless it is safe to expose to every visitor.
2. Privileged keys exist only in server-side environment variables (local `.env.local`, not committed; Vercel project
   settings in production).
3. Server-only modules must not be importable from client components (use a server-only guard when implemented).
4. No secrets in the repository, logs, tests, screenshots or documentation.

## 9. Error handling and logging — PROPOSED

To be defined in Phase 3 before implementation: a consistent error response format; mapping Supabase/PostgREST errors
to safe messages (no internals, SQL or credentials leaked to the client); validation errors (Zod) as client errors;
distinct loading, empty, error and missing-data states in the UI (Phase 4); structured server-side logging that never
includes secrets or full query payloads containing sensitive data.

## 10. API conventions — PROPOSED

To be defined in Phase 3 before implementation: URL layout, request parameters (period, compare period, filters,
sort, pagination), response envelope, error format, caching headers. Not yet decided.

## 11. Deployment and security boundaries

**Deployment — PROPOSED:** Vercel hosts the Next.js app (static UI + serverless Route Handlers / server components).
Supabase is an external service. There is currently no Vercel project configuration, no CI and no production
deployment.

**Security — IMPLEMENTED:** none needed yet (static UI, no secrets, no backend, no auth; TD-005).

**Security — PROPOSED rules (TD-006, TD-008):**

1. All privileged database credentials live in server-side environment variables only.
2. Any write or maintenance endpoint (none is planned) requires protection and is never callable anonymously.
3. Read APIs expose only the data the dashboard needs; validate and bound all query parameters.
4. No secrets in the repository, logs, tests or documentation.
5. Because there is no frontend login in the initial release, the read APIs are reachable by anyone who can reach the
   site. Whether the deployment needs network-level protection (e.g. Vercel password/IP protection) is an **open
   question for the owner**, not a decision.
