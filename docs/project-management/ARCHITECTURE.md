# Architecture

Last updated: 2026-12-20. Every section is labelled **IMPLEMENTED** (verified in the repository) or **PROPOSED**
(target design, not built, not yet approved in detail). Related: [PROJECT_MASTER_PLAN.md](PROJECT_MASTER_PLAN.md),
[TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md), front-end detail in [`../COMPONENT_ARCHITECTURE.md`](../COMPONENT_ARCHITECTURE.md).

## 1. Overview

```
                     (PROPOSED)                                   (IMPLEMENTED today)
Google Ads data ──► Supabase (source of truth) ──scheduled sync──► MongoDB Atlas (reporting)
                                                                       │
                                                       Next.js server (Route Handlers + services)
                                                                       │  JSON over HTTPS
                                                                  Browser (React UI)  ◄── currently reads local JSON fixtures
```

Today only the browser UI exists. It reads two JSON fixture files bundled into the app; there is no server-side data
access of any kind.

## 2. Application architecture — IMPLEMENTED

Next.js 16.5.3 App Router (`cacheComponents` and `partialPrefetching` enabled, Turbopack), React 19.3.1, TypeScript 5,
Tailwind CSS 4 (reset only) plus a hand-written stylesheet. A **modular monolith** (TD-001): one deployable app.
`/` redirects to `/pacing`; `/pacing` renders `PacingDashboard`; both are statically prerendered.

> `AGENTS.md` warns that this Next.js version has breaking changes. Read the relevant guide under
> `node_modules/next/dist/docs/` before writing framework-level code (especially Route Handlers and caching).

## 3. Frontend structure — IMPLEMENTED

```
src/app/                     layout, globals.css, page.tsx (redirect), pacing/page.tsx
src/components/{layout,filters,dashboard,tables}/   presentational + composition components
src/modules/pacing/          framework-free domain logic (types, calculations, aggregation, filtering, dates, formatters)
src/modules/pacing/usePacingDashboard.ts   the single state hook used by the dashboard
src/modules/pacing/fixtures/ accounts.json, campaigns.json, index.ts (typed loader)
src/styles/dashboard.css     approved visual system (frozen design)
```

Module boundaries (rules the code currently follows):

- `modules/pacing/*` contains **all business calculations** and has no JSX. Components only format values already on
  `PacingRow`.
- Only `fixtures/index.ts` knows where data comes from. Swapping it (Phase 5) must not change any component.
- `DataTable` is generic; per-tab tables are lists of columns built with `metricColumns.tsx` factories.
- Filtering pipeline order: `filterCampaigns` (campaign-level, including value filters) → `buildRows` per tab →
  `filterByPacing`.
- Filter state is shared by all four tabs.

Currently all filtering, aggregation, date arithmetic and metric calculation run **in the browser** over the complete
fixture dataset (1,644 campaigns). This will not scale to real data volumes and is expected to move server-side
(Phase 5).

## 4. Backend structure — PROPOSED (nothing implemented)

- Next.js Route Handlers under `src/app/api/...` return reporting data as JSON (TD-004). No handlers exist today.
- A server-side service layer (e.g. `src/server/...`) owns MongoDB access, query construction and the centralized
  calculations. The pure functions in `modules/pacing/calculations.ts` are the candidate starting point and must stay
  the single definition of each metric.
- Shared domain types (`modules/pacing/types.ts`) are the candidate API contract; the API shape is **not yet designed**.
- Naming and error conventions are not yet defined (see §10).

## 5. Database responsibilities — PROPOSED

| System | Role | Notes |
| --- | --- | --- |
| Supabase | Original source of truth for Google Ads data (TD-002) | Read-only from this project's perspective. Schema unknown until Phase 2. |
| MongoDB Atlas | Reporting database that the dashboard APIs read (TD-003) | Collection design is Phase 3. Nothing exists. |

The dashboard never reads Supabase directly and the browser never reads MongoDB directly (TD-004).

## 6. Supabase integration — PROPOSED

- Phase 2 investigates it **read-only**. No client library, schema, migrations or credentials exist in the repo.
- When code is eventually needed, it runs only on the server and reads credentials from environment variables.

## 7. MongoDB integration — PROPOSED

- Not started. Design (collections, keys, indexes, retention) is Phase 3, after Phase 2 acceptance.
- Daily records must be uniquely keyed so re-synchronization cannot create duplicates (Phase 4 constraint).

## 8. Synchronization architecture — PROPOSED

A scheduled job reads Supabase and upserts into MongoDB: initial historical import, incremental runs, rolling
re-sync of recent days, idempotent upserts, retries, sync logs, validation and reconciliation reports. Trigger
technology (e.g. Vercel Cron calling a protected endpoint, or an external scheduler) is **TO INVESTIGATE**.
Sync endpoints must be protected (TD-006).

## 9. Environment variables — none exist today

Verified: no `process.env` usage and no `.env*` files in the repository. Proposed **names only** (final names to be
confirmed when the code is written; values must never be written in documentation or committed):

| Proposed name | Purpose |
| --- | --- |
| `SUPABASE_URL` | Supabase project URL (server only) |
| `SUPABASE_SERVICE_ROLE_KEY` or a read-only key | Supabase access for sync (server only) — which key type is a Phase 2/3 decision |
| `MONGODB_URI` | MongoDB Atlas connection string (server only) |
| `MONGODB_DB_NAME` | Reporting database name |
| `SYNC_SECRET` (or `CRON_SECRET`) | Shared secret protecting sync endpoints |

No variable may be prefixed `NEXT_PUBLIC_` unless it is safe to expose to every visitor.

## 10. API conventions — PROPOSED

To be defined in Phase 5 before implementation: URL layout, request parameters (period, compare period, filters,
sort), response envelope, error format, pagination, caching headers. Not yet decided.

## 11. Deployment architecture — PROPOSED

Vercel hosts the Next.js app (static UI + serverless Route Handlers). MongoDB Atlas and Supabase are external services.
There is currently no Vercel project configuration, no CI, and no production deployment.

## 12. Security boundaries

IMPLEMENTED: none needed yet (static UI, no secrets, no backend, no auth; TD-005).

PROPOSED rules (TD-006):

1. All database credentials live in server-side environment variables only.
2. Sync and any write/maintenance endpoints require a secret or equivalent protection and are never callable
   anonymously.
3. Read APIs expose only the data the dashboard needs; validate and bound all query parameters.
4. No secrets in the repository, logs, tests or documentation.
5. Because there is no frontend login in the initial release, the read APIs are reachable by anyone who can reach the
   site. Whether the deployment needs network-level protection (e.g. Vercel password/IP protection) is an **open
   question for the owner**, not a decision.
