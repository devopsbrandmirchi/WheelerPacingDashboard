# Architecture

Last updated: 2026-12-24. Every section is labelled **IMPLEMENTED** (verified in the repository) or **PROPOSED**
(target design, not built, not yet approved in detail). Related: [PROJECT_MASTER_PLAN.md](PROJECT_MASTER_PLAN.md),
[TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md), front-end detail in [`../COMPONENT_ARCHITECTURE.md`](../COMPONENT_ARCHITECTURE.md).

> **Architecture decision of 2026-12-24 (TD-012):** Google Ads metrics come from the **Serpulix file feed**. The
> dashboard reads no Serpulix database and does not use Supabase. MongoDB holds the roster (TD-011) plus login
> `users` and `roles` (TD-015). TD-008 is superseded.

## 1. Overview

```
Serpulix daily files  ──►  Next.js server import (read-only key)  ──►  git-ignored feed store
Master Sheet / Mongo roster (budgets, managers, categories, locations)
                                      │
                                      ▼
                         Pacing calculations in the dashboard
                                      │
                                      ▼
                         Browser UI (login required; fixtures until the UI is switched)
```

Today the UI still reads made-up fixture files. The sample feed can be imported on the server into a git-ignored
store. The UI is not switched to that store in this round.

Target stack: Next.js App Router (IMPLEMENTED) · React and TypeScript (IMPLEMENTED) · Tailwind CSS plus the existing
custom styling (IMPLEMENTED) · Vercel hosting · Serpulix file feed · MongoDB roster · Playwright testing
(IMPLEMENTED).

## 2. Application architecture — IMPLEMENTED

Next.js 16.5.3 App Router (`cacheComponents` and `partialPrefetching` enabled, Turbopack), React 19.3.1, TypeScript 5,
Tailwind CSS 4 (reset only) plus a hand-written stylesheet. A **modular monolith** (TD-001): one deployable app.
`/` redirects to `/pacing`; `/pacing` renders `PacingDashboard` after login. Pages are partially prerendered; session reads stream at request time.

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

## 5. Feed import layer — sample import IMPLEMENTED; real S3 PROPOSED

- Server-side modules under `src/server/feed/` read `manifest.json`, download or copy feed files, check SHA-256 and
  row counts, and replace whole data sets / months in a git-ignored store.
- Local/sample source: `SERPULIX_FEED_DIR`. Real source later: private S3 prefix with a read-only key.
- The importer stops and keeps the previous copy when a check fails.
- The UI does not read the feed store in this round.

## 6. Data stores

| System | Role | Notes |
| --- | --- | --- |
| Serpulix file feed | Only Google Ads source (TD-012) | Daily `accounts`, `campaigns`, `campaign_day` files. No Serpulix database login. |
| Git-ignored feed store | Server copy of the imported feed | Not committed. UI not wired yet. |
| MongoDB Atlas `wheeler_pacing` | Roster (TD-011) and login (TD-015) | `dealers`, `managers`, `categories`, `users`, `roles`. No Google Ads metrics. |
| Made-up fixtures | Current UI data | Names and amounts are synthetic (TD-014). |

Supabase is not used. TD-008 is superseded.

## 7. Authentication — IMPLEMENTED (TD-013)

- Named-user login on every page and data route. No public registration.
- Session cookie is `httpOnly`. Passwords are hashed in MongoDB `users`. Each user is `admin` or `emp` (`roles`).
- `src/proxy.ts` redirects unauthenticated page requests to `/login` and returns 401 for unauthenticated `/api/*`.
- Server `verifySession()` is the real check. Authenticated responses use `Cache-Control: private, no-store`.
- `/profile` shows the signed-in username and role (TD-016). Passwords are not displayed.
- A signed-in user can update their own password on `/profile` (TD-017). The new password is stored hashed.
- A signed-in admin can add an emp manager login from `/profile` (TD-018). Emp users cannot add users.
- `/profile` uses a wider card layout (TD-019). Pacing tables, filters and KPI cards stay frozen.

## 8. Environment variables and secret management

Server only, git-ignored `.env.local`, never `NEXT_PUBLIC_`. Names only:

| Name | Purpose | Exposure |
| --- | --- | --- |
| `MONGODB_URI` / `MONGODB_DB` | MongoDB Atlas roster and login users/roles (TD-011, TD-015) | **Server only. Never `NEXT_PUBLIC_`, never logged** |
| `SESSION_SECRET` | Signs the login session cookie | **Server only** |
| `SERPULIX_FEED_DIR` | Local/sample feed folder | **Server only** |
| `SERPULIX_FEED_REGION` / `BUCKET` / `PREFIX` / `ACCESS_KEY_ID` / `SECRET_ACCESS_KEY` | Future S3 feed download | **Server only. Never `NEXT_PUBLIC_`, never logged** |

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

**Deployment — PROPOSED:** Vercel hosts the Next.js app. There is currently no Vercel project configuration, no CI
and no production deployment. Real feed data must not be deployed until the repository is private and Wheeler agrees.

**Security — IMPLEMENTED:** named-user login (TD-013); made-up fixtures (TD-014); feed import store git-ignored.

**Security rules (TD-006, TD-012, TD-013):**

1. All privileged credentials live in server-side environment variables only.
2. Any write or maintenance endpoint requires a logged-in session.
3. Feed files and real client rows stay off the repository, fixtures, tests, screenshots and docs.
4. No secrets in the repository, logs, tests or documentation.
5. Unauthenticated visitors see the login page only.
