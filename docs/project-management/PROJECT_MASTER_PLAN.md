# Project Master Plan — Wheeler Search Pacing Dashboard

> Part of the project-management set. Read together with [PROJECT_STATUS.md](PROJECT_STATUS.md),
> [IMPLEMENTATION_ROADMAP.md](IMPLEMENTATION_ROADMAP.md), [ARCHITECTURE.md](ARCHITECTURE.md) and
> [TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md). Last reviewed: 2026-12-21.

> **Architecture decision of 2026-12-21 (TD-008):** the dashboard reads its data **directly from the existing Supabase
> PostgreSQL database**, through a server-side data-access layer in Next.js. Supabase is the **only** database.
> MongoDB Atlas, any Supabase-to-MongoDB transfer and any other intermediate database or synchronization layer are
> **cancelled** and are not part of this project.

## 1. Product

**Name:** Wheeler Search Pacing Dashboard.

**Purpose:** a web-based reporting and analytics dashboard for monitoring Google Ads spending, budgets, pacing,
accounts, campaigns, categories and locations.

**Primary question the product answers:** "For the period selected, is each account / category / location / campaign
spending its budget at the right rate compared with the share of the month that has elapsed, and how does that compare
with the comparison period?"

## 2. Target architecture

Legend: **CONFIRMED** = stated by the project owner as a decision; **IMPLEMENTED** = exists in this repository today;
**TO INVESTIGATE** = awaiting evidence (Phase 2 or later). Details are in [ARCHITECTURE.md](ARCHITECTURE.md).

| Area | Target | Decision status | Implementation status |
| --- | --- | --- | --- |
| Frontend | Next.js App Router, React, TypeScript | CONFIRMED | IMPLEMENTED (Next.js 16.5.3, React 19.3.1) |
| Styling | Tailwind CSS and custom CSS | CONFIRMED | IMPLEMENTED (Tailwind 4 reset + `src/styles/dashboard.css`) |
| Hosting | Vercel | CONFIRMED | NOT IMPLEMENTED (no deployment, no `vercel.json`) |
| Database | Existing Supabase PostgreSQL database holding the Google Ads data — the **only** database and the source of truth | CONFIRMED (TD-008) | NOT INTEGRATED (no client, no credentials, no code) |
| Data access | Supabase JavaScript client, server-side wherever possible | CONFIRMED (TD-008) | NOT IMPLEMENTED |
| Backend | Next.js Route Handlers and server-side service modules (data-access layer) | CONFIRMED | NOT IMPLEMENTED (no route handlers exist) |
| Validation | Zod | CONFIRMED (target) | NOT IMPLEMENTED (not installed) |
| Testing | Vitest and Playwright | CONFIRMED (target) | PARTIAL: Playwright IMPLEMENTED (11 tests); Vitest not installed |
| Frontend authentication | Not required in the initial version | CONFIRMED | N/A (none implemented) |
| Database credentials | Service-role/secret key server-side only; publishable/anon key only where appropriate and protected by RLS; nothing sensitive in the client | CONFIRMED | N/A until backend exists |
| Budget data source | Unknown (master sheet / "Budget Sheet") | TO INVESTIGATE (Phase 2) | Fixture only |
| Google Ads data structure in Supabase | Unknown | TO INVESTIGATE (Phase 2) | — |
| RLS policies and access permissions on the relevant tables | Unknown | TO INVESTIGATE (Phase 2/3) | — |

Data flow (target, not yet built): **Supabase PostgreSQL → Next.js server-side data-access layer → Next.js
APIs / server components → Dashboard frontend.** The browser never connects to the database with privileged
credentials.

Nothing in the "TO INVESTIGATE" rows may be treated as decided. Table names, column names, query designs and API
contracts are deliberately **not** recorded anywhere in this repository yet. No intermediate database, replica or
synchronization layer is planned.

## 3. Main navigation

| # | Item | Scope |
| --- | --- | --- |
| 1 | Overview | Design and implementation later (Phase 5). Currently a non-functional header button. |
| 2 | **Pacing** | First completed module (Phase 1, UI with fixture data). |
| 3 | Issues & Flags | Design and implementation later (Phase 5). Non-functional header button. |
| 4 | Report | Design and implementation later (Phase 5). Non-functional header button. |
| 5 | Budget Sheet | Integration to be determined. Visual button only. |

## 4. Pacing sub-tabs

1. **Pacing** (account level, with six KPI cards)
2. **By Category**
3. **By Location**
4. **By Campaign**

All four share one filter system (period, multiselects, search, pacing %, value filters). Location and Campaign were
built without independent reference screenshots, following the Category layout.

## 5. Frozen design

The approved Pacing interface is **frozen**. The authoritative sources are:

- the original reference screenshots supplied by the project owner (four images; see
  [DEVELOPER_HANDOVER.md](DEVELOPER_HANDOVER.md) §14 — the originals are **not stored in the repository**, only
  downscaled copies inside the comparison images in `docs/screenshots/compare-*.png`);
- [`../DESIGN_SPECIFICATION.md`](../DESIGN_SPECIFICATION.md) — measured visual system and inferences;
- [`../VISUAL_ACCEPTANCE_REPORT.md`](../VISUAL_ACCEPTANCE_REPORT.md) — comparison evidence and known differences;
- [`../COMPONENT_ARCHITECTURE.md`](../COMPONENT_ARCHITECTURE.md) — current front-end module/component structure.

**Rule:** future developers and AI agents must not redesign, "modernise" or restyle the Pacing interface without
explicit approval from the project owner. Backend integration must preserve the existing look and behaviour
(see TD-007 in [TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md)).

## 6. Scope boundaries

In scope for the overall project: the modules listed in §3, a server-side Supabase data-access layer, backend APIs
(Next.js Route Handlers / server components) that serve the dashboard directly from Supabase, tests and a Vercel
deployment.

Out of scope until explicitly approved: user accounts / login / registration, writing back to Google Ads or Supabase,
multi-tenant features, redesign of the approved UI.

Out of scope permanently (TD-008): MongoDB Atlas or any other intermediate/reporting database, copying or
synchronizing Supabase data into another store, and any scheduled data-transfer job. Supabase is the source of truth.

## 7. Delivery plan

Six phases, recorded with status, deliverables and acceptance criteria in
[IMPLEMENTATION_ROADMAP.md](IMPLEMENTATION_ROADMAP.md). Live status is in [PROJECT_STATUS.md](PROJECT_STATUS.md).
