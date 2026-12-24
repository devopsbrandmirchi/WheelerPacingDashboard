# Wheeler Search Pacing Dashboard

Web dashboard for Google Ads spend vs budget ("pacing") by account, campaign category, location and campaign.

The product answers: for the selected period, is each account, category, location or campaign spending its budget
at the right rate compared with the share of the month that has elapsed, and how does that compare with the
comparison period?

## Current status

| Item | Status |
| --- | --- |
| Phase 1 — Pacing UI on fixture data | Completed, conditionally accepted |
| Phase 2 — Security gates and sample feed import | In progress. Coding for this round is done. Owner actions still block real feed data |
| Phase 3 — Feed store, Master Sheet join, server data-access | Not started |
| Phase 4 — Real feed integration into the UI | Not started |
| Phase 5 — Remaining modules | Not started |
| Phase 6 — Testing, security, Vercel deploy | Not started |

The UI still reads **made-up fixture data**. Named-user login is required. A sample Serpulix feed can be imported
on the server into a git-ignored store. That store is **not** wired into the UI yet. Real Wheeler feed files are
not loaded.

Live status: [`docs/project-management/PROJECT_STATUS.md`](docs/project-management/PROJECT_STATUS.md).

## Architecture

- **Frontend:** Next.js 16.5.3 App Router, React 19, TypeScript, Tailwind reset plus custom CSS.
- **Google Ads metrics (target):** Serpulix daily file feed (`accounts`, `campaigns`, `campaign_day`, `manifest.json`).
  The dashboard does not connect to a Serpulix database and does not use Supabase.
- **Roster and budgets:** Master Sheet, stored in MongoDB as `dealers`, `managers`, `categories`.
- **Login:** MongoDB `users` and `roles` (`admin`, `emp`). Passwords are stored hashed.
- **Data path today:** fixtures → Pacing / Overview / Report UI.
- **Data path later:** Serpulix files → server import → git-ignored store → join with Master Sheet by
  `customer_id` and `campaign_id` → dashboard.

The browser never holds feed credentials or the MongoDB connection string. Secrets stay in server env vars.

```
Serpulix daily files  →  Next.js server import  →  git-ignored feed store
Master Sheet / Mongo roster (budgets, managers, categories, locations)
                                      ↓
                         Pacing calculations in the dashboard
                                      ↓
                    Browser UI (login required; fixtures until the UI is switched)
```

## App routes

| Route | What it does |
| --- | --- |
| `/` | Redirects to `/pacing` |
| `/login` | Named-user sign-in. No public registration |
| `/pacing` | Pacing dashboard: four sub-tabs, shared filters, date comparison, KPI cards on the Pacing tab only |
| `/pacing/[accountId]` | Account inner page |
| `/overview` | Overview page and Manager Rollup |
| `/overview/[dealerId]` | Dealer inner page |
| `/overview/managers/[manager]` | Manager inner page |
| `/report` | No-Budget Report tab. Other Report tabs are placeholders |
| `/profile` | Signed-in username and role, password update. Admin can add an `emp` manager login |
| `/api/feed/import` | Authenticated sample feed import. Unauthenticated requests return 401 |

Issues & Flags and Budget Sheet stay visual placeholders.

Unauthenticated page visits go to `/login`.

## Pacing behaviour

- Pacing % = spend / (budget × month share of the selected range) × 100.
- Colour bands (green 85–115, red below 60 or above 140) are intentionally different from KPI buckets
  (below 85, 85–110, above 110).
- Numbers use en-IN grouping.
- Business calculations live only in `src/modules/pacing`. Components do not do the math.
- The Pacing UI is frozen. Do not restyle or re-layout it without owner approval.

## Roles

| Role | Access |
| --- | --- |
| `emp` | Signed-in dashboard pages and own Profile password update |
| `admin` | Same as `emp`, plus Add employee on `/profile` |

## Repository layout

```
README.md                       this file
AGENTS.md                       Next.js agent notice
.env.example                    server env var names only
docs/                           design, page notes, project-management set
src/app/                        login, profile, pacing, overview, report, feed import route
src/components/                 layout, filters, dashboard, tables, auth
src/modules/pacing/             calculations, filters, fixtures
src/modules/overview/           Overview fixtures and model
src/modules/report/             Report fixtures and model
src/server/auth/                session, password hashing, users
src/server/feed/                sample feed import
src/server/mongo/               MongoDB roster and auth mapping
src/styles/dashboard.css        approved visual system
scripts/                        fixtures, Mongo seed, auth users, feed import
tests/                          Playwright tests
```

## Setup

```bash
npm install
```

Copy `.env.example` to `.env.local` and fill in real values. `.env.local` is git-ignored. Never commit secrets.
Never prefix these names with `NEXT_PUBLIC_`.

| Name | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `MONGODB_DB` | Database name, default `wheeler_pacing` |
| `SESSION_SECRET` | Signs the login cookie. At least 16 characters |
| `SERPULIX_FEED_DIR` | Sample or local feed folder |
| `SERPULIX_FEED_REGION` / `BUCKET` / `PREFIX` / `ACCESS_KEY_ID` / `SECRET_ACCESS_KEY` | Reserved for the later private S3 download |

Create roster and login collections, then add a user:

```bash
npm run seed:mongodb
npm run seed:auth
npm run auth:user -- add <username> <password> <admin|emp>
```

There is no default password.

## Commands

```bash
npm run dev         # http://localhost:3000
npm run build
npx next start      # production server
npm run lint
npm run typecheck
npm test            # needs `npm run build` first; serves on :3100
npm run fixtures
npm run seed:mongodb
npm run import:budget -- "C:\path\All Dealers Pacing Sheets - Master.xlsx"
npm run seed:auth
npm run auth:user -- add <username> <password> <admin|emp>
npm run auth:user -- remove <username>
npm run import:feed
node tools/compare.mjs <tab> <top|bottom|px> <refIndex|-> <out.png> [vw vh] [crop]
```

Set `CHROME_PATH` if Playwright's own browser is unavailable. Set `PW_BASE_URL` to test an already running server.

On Windows, `npm run start -- -p 3100` drops the port flag. Use `npx next start -p 3100`.

If `next dev` serves stale CSS or hits a file lock: stop Node, delete `.next`, restart.

## Verification

Run in this order:

```bash
npm run typecheck
npm run lint
npm run build
npm test
```

Playwright signs in first. Tests currently assert fixture-specific numbers.

## What is not done yet

- Real Serpulix S3 download
- Join of feed rows to the Master Sheet by ID
- Switching the UI off fixtures
- Issues & Flags, remaining Report tabs, Budget Sheet integration
- Vercel deployment

Real feed data stays blocked until the GitHub repository is private, Wheeler agrees in writing, and the Atlas
password is rotated. Do not commit real feed files, confidential notes, or credentials.

## Docs

**Start here:** [`docs/project-management/DEVELOPER_HANDOVER.md`](docs/project-management/DEVELOPER_HANDOVER.md)

Project management:

- [`docs/project-management/PROJECT_STATUS.md`](docs/project-management/PROJECT_STATUS.md) — live status
- [`docs/project-management/PROJECT_MASTER_PLAN.md`](docs/project-management/PROJECT_MASTER_PLAN.md) — product and scope
- [`docs/project-management/IMPLEMENTATION_ROADMAP.md`](docs/project-management/IMPLEMENTATION_ROADMAP.md) — six phases
- [`docs/project-management/ARCHITECTURE.md`](docs/project-management/ARCHITECTURE.md) — implemented vs proposed
- [`docs/project-management/TECHNICAL_DECISIONS.md`](docs/project-management/TECHNICAL_DECISIONS.md) — approved decisions
- [`docs/project-management/DATA_DICTIONARY.md`](docs/project-management/DATA_DICTIONARY.md) — feed and roster fields
- [`docs/project-management/CHANGELOG.md`](docs/project-management/CHANGELOG.md) — completed milestones

Design and pages:

- [`docs/DESIGN_SPECIFICATION.md`](docs/DESIGN_SPECIFICATION.md)
- [`docs/COMPONENT_ARCHITECTURE.md`](docs/COMPONENT_ARCHITECTURE.md)
- [`docs/VISUAL_ACCEPTANCE_REPORT.md`](docs/VISUAL_ACCEPTANCE_REPORT.md)
- [`docs/OVERVIEW_PAGE.md`](docs/OVERVIEW_PAGE.md)
- [`docs/REPORT_PAGE.md`](docs/REPORT_PAGE.md)

This repository uses a recent Next.js. Read `AGENTS.md` and `node_modules/next/dist/docs/` before framework-level code.
