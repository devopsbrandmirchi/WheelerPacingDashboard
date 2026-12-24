# Project Master Plan — Wheeler Search Pacing Dashboard

> Part of the project-management set. Read together with [PROJECT_STATUS.md](PROJECT_STATUS.md),
> [IMPLEMENTATION_ROADMAP.md](IMPLEMENTATION_ROADMAP.md), [ARCHITECTURE.md](ARCHITECTURE.md) and
> [TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md). Last reviewed: 2026-12-21.

> **Architecture decision of 2026-12-24 (TD-012):** Google Ads metrics come from the **Serpulix file feed**. The
> dashboard reads no Serpulix database and does not use Supabase (TD-008 superseded). MongoDB Atlas holds the
> Master Sheet roster (TD-011) and login users/roles (TD-015). Named-user login is required (TD-013).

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
| Google Ads data | Serpulix daily file feed (`accounts`, `campaigns`, `campaign_day` + manifest) | CONFIRMED (TD-012) | Sample import on the server; UI still on fixtures |
| Roster / budgets | Master Sheet, stored as MongoDB `dealers` / `managers` / `categories` | CONFIRMED (TD-011) | Seeded; UI not switched to Mongo |
| Login users | MongoDB `users` and `roles` (`admin`, `emp`) | CONFIRMED (TD-015) | Implemented |
| Data access | Server-side feed import and later join; no Serpulix DB; no Supabase | CONFIRMED (TD-012) | Sample importer implemented |
| Backend | Next.js Route Handlers and server-side service modules | CONFIRMED | Login and feed-import route in this round |
| Frontend authentication | Named-user login on every page; no public registration | CONFIRMED (TD-013) | Implemented in this round; Profile password update is TD-017; admin add-employee is TD-018; Profile layout is TD-019 |
| Feed credentials | Read-only access key in server env only | CONFIRMED (TD-006, TD-012) | Names reserved; real key not issued yet |
| Budget data source | Master Sheet | CONFIRMED | Roster in Mongo; fixtures still drive Pacing UI |

Data flow (target): **Serpulix files → server import → git-ignored store → join with Master Sheet → dashboard.**
The browser never holds the feed access key.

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

In scope for the overall project: the modules listed in §3, server-side feed import, Master Sheet join, login, tests
and a Vercel deployment.

Out of scope until explicitly approved: public registration, writing back to Google Ads, multi-tenant features,
redesign of the approved UI, real feed data before the security gates.

Out of scope permanently (TD-012): connecting to any Serpulix database, and using Supabase as this dashboard's Google
Ads source. MongoDB holds the roster plus login users and roles (TD-011, TD-015). Google Ads metrics stay out of MongoDB.

## 7. Delivery plan

Six phases, recorded with status, deliverables and acceptance criteria in
[IMPLEMENTATION_ROADMAP.md](IMPLEMENTATION_ROADMAP.md). Live status is in [PROJECT_STATUS.md](PROJECT_STATUS.md).
