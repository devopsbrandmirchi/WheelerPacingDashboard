# Project Status

**Last updated:** 2026-12-21 (Overview page added from the Excel workbook — TD-009; earlier the same day: architecture decision Supabase only, MongoDB removed)
**Update this file at the end of every development session and whenever a phase starts, finishes or changes status.**

## Architecture decision (2026-12-21, TD-008)

The dashboard will read directly from the existing **Supabase PostgreSQL** database through a server-side Next.js
data-access layer. **Supabase is the only database.** The earlier proposal to transfer data into MongoDB Atlas (with
scheduled synchronization) is **cancelled**; no MongoDB setup, data transfer or synchronization is pending. The roadmap
has been reduced from seven to six phases accordingly. Nothing about this decision is implemented yet.

## Summary

| Item | Value |
| --- | --- |
| Current phase | **Phase 2 – Supabase Database Discovery and Data Audit** |
| Phase 2 status | **NOT STARTED** (it is the next phase; no discovery work has begun) |
| Last completed phase | **Phase 1 – Pacing Dashboard UI: COMPLETED – CONDITIONALLY ACCEPTED** |
| Current development task | None in progress. 2026-12-21: delivered the read-only **Overview** page (`/overview`, from the Excel workbook, TD-009) — an owner-approved addition outside the Phase 1 Pacing UI; it does not start Phase 2 and uses no Supabase. |
| Next task | Start Phase 2 (see [DEVELOPER_HANDOVER.md](DEVELOPER_HANDOVER.md) §13), after the owner provides read-only Supabase access |

## Completed deliverables (verified against the repository, 2026-12-20)

- Phase 1 application: four Pacing sub-tabs, shared filters, date controls, KPI cards, tables, fixtures.
- Phase 1 documentation: `docs/DESIGN_SPECIFICATION.md`, `docs/COMPONENT_ARCHITECTURE.md`,
  `docs/VISUAL_ACCEPTANCE_REPORT.md`, `docs/screenshots/`.
- Project-management documentation set (this directory).

## Report page — No-Budget Report (implemented 2026-12-22)

- `/report` was built to four owner-supplied reference screenshots of the No-Budget Report tab, with **fixture data**
  (no Supabase, no MongoDB) and the **shared filter area**. The other five Report tabs are placeholders; Issues & Flags
  is unchanged. The main-navigation Report button now navigates. Pacing and Overview were not altered. Details,
  fixtures (some groups are synthetic), tests, visual-diff results and the honest list of remaining differences:
  [../REPORT_PAGE.md](../REPORT_PAGE.md). Not pixel-identical.
- Verified 2026-12-22 on this working tree (branch `abmirchi-dev`, uncommitted): `npm run typecheck` PASS, `npm run lint`
  PASS, `npm run build` PASS, `npx playwright test` (with `CHROME_PATH`) 54 passed / 19 skipped / 0 failed.

## Overview page — reference rebuild (implemented 2026-12-22)

- `/overview` was rebuilt to match three owner-supplied reference screenshots (7 KPI cards, pacing snapshot, 7 category
  cards, 8 manager cards, manager × category matrix) using **fixture data** (no Supabase, no MongoDB) and the **shared
  filter area** (`SharedFilterArea`, now also used by Pacing). Manager Rollup is kept; the Accounts tab was removed from
  the sub-navigation. Details, fixtures, tests, visual-diff results and the honest list of remaining differences:
  [../OVERVIEW_PAGE.md](../OVERVIEW_PAGE.md). Not pixel-identical.
- Verified 2026-12-22 on this working tree (branch `abmirchi-dev`, uncommitted): `npm run typecheck` PASS, `npm run lint`
  PASS, `npm run build` PASS, `npx playwright test` (with `CHROME_PATH`) 41 passed / 19 skipped / 0 failed. The skipped
  tests need the git-ignored budget snapshot (not present on this machine), so the adapted snapshot tests were not run.
- Conflict to resolve: the TD-009/TD-011 work (real-data Overview from the workbook, MongoDB `dealers`) is at odds with
  TD-008 (Supabase only); the rebuilt Overview does not use either.

## Pacing account inner page (implemented 2026-12-21, TD-010)

- Clicking an account name on the Pacing tab opens `/pacing/[accountId]` (the Pacing views scoped to that account, By Campaign first). Owner-approved narrow exception to TD-007; the existing 11 Pacing tests are unchanged, 1 test added.

## Overview page (implemented 2026-12-21, TD-009)

- Route `/overview`, opened from the main "Overview" button (the "Budget Sheet" button is unchanged and inert) (Overview, Manager Rollup, Accounts; each account name opens its own inner page `/overview/[dealerId]` with the campaign allocation; each manager name opens `/overview/managers/[manager]`), read-only, current theme.
- Data: `npm run import:budget -- "<path to xlsx>"` writes a git-ignored JSON snapshot + import report (real dealer data,
  public repo). Without the snapshot the page shows a "no snapshot" message and the Overview data tests skip.
- Verified 2026-12-21 on this working tree: `npx tsc --noEmit` PASS, `npm run lint` PASS, `npm run build` PASS
  (`/overview`, `/pacing`, `/_not-found`; `/` redirects), `npx playwright test` PASS — 47 passed (12 Pacing + 15 Overview + 16 filter audit + 4 sorting audit,
  with `CHROME_PATH` pointing at Chrome and `npx next start -p 3100` running).
- Open: how the snapshot reaches a Vercel build (Phase 6) or whether Supabase replaces it (Phase 4); import warnings
  (e.g. category "Generic", dealers whose % ≠ 100%) are for the owner to fix in the workbook.

## MongoDB: `dealers`, `managers`, `categories` collections (TD-011, 2026-12-21)

- Lookup collections added on request: `managers` (9) and `categories` (7 account categories), `{ _id, name }`, derived from the roster; `dealers` unchanged.

- Owner-approved scoped partial reversal of TD-008: MongoDB Atlas (`wheeler_pacing`) holds only `dealers` (112 documents:
  dealerName, manager, category, googleAdsId, accountPresentIn, ga4PropertyId, homePageLink, budget, accountStatus) from
  the Budget Sheet roster. The Atlas sample database `sample_mflix` was dropped. Implemented and run:
  `scripts/seed-mongodb.mjs` (`npm run seed:mongodb`), `src/server/mongo/`. UI unchanged (still reads fixtures). Env
  vars: `MONGODB_URI`, `MONGODB_DB`.
- Verified 2026-12-21: `npx tsc --noEmit`, `npm run lint`, `npm run build` PASS; `npx playwright test` 50 passed (47 existing + 3 dealers-mapping tests in `tests/mongo-mapping.spec.ts`); seed run: 112 documents in `wheeler_pacing.dealers`, D001 read back correctly.
- **Pending (owner):** rotate the Atlas database user's password (it was shared in chat) and update `MONGODB_URI` in `.env.local`.

## Pending deliverables

Phases 2–6 in [IMPLEMENTATION_ROADMAP.md](IMPLEMENTATION_ROADMAP.md). No Supabase code, no Route Handlers, no
environment variables, no deployment exist yet.

## Latest test results (executed 2026-12-20 on this working tree)

| Gate | Command | Result |
| --- | --- | --- |
| TypeScript | `npx tsc --noEmit` | PASS (exit 0, no diagnostics) |
| ESLint | `npm run lint` | PASS (exit 0, no output) |
| Production build | `npm run build` (Next.js 16.5.3, Turbopack) | PASS — `/`, `/_not-found`, `/pacing` prerendered static |
| Playwright | `npx playwright test` (with `CHROME_PATH` pointing at a local Chromium) | PASS — 11 passed |

Counts verified: fixtures contain 112 accounts (5 managers, 5 account categories, 12 locations) and 1,644 campaigns
(18 campaign categories). Test list: see `tests/pacing-dashboard.spec.ts`.

What these results do **not** prove: pixel accuracy (visual comparison was manual), behaviour with real data, anything
about Supabase/Vercel.

## Known issues

1. ~~All Phase 1 work is uncommitted.~~ **Resolved 2026-12-20:** documentation and the Phase 1 application, tests and
   scripts are now committed on `main` (see `git log`). A GitHub remote (`origin`) is configured and `main` has been
   pushed to it (verified 2026-12-21).
2. **The original reference screenshots are not in the repository.** `tools/compare.mjs` reads them from a Cursor
   assets folder on the original developer's machine (hard-coded Windows path). Downscaled copies exist only inside
   `docs/screenshots/compare-*.png`. Without the originals the visual comparison cannot be repeated.
3. Visual comparison was manual; no numeric pixel-diff exists (`pixelmatch` is installed but unused).
4. Documented visual differences: see [IMPLEMENTATION_ROADMAP.md](IMPLEMENTATION_ROADMAP.md) (Phase 1, "Known differences").
5. Playwright tests need `npm run build` first and, on machines without Playwright's bundled browser, a
   `CHROME_PATH`. The bundled-browser download hung on the original machine, so the default
   (`npx playwright install chromium`) path is **unverified**.
6. Tests assert fixture-specific values (KPI figures); they will need updating in Phase 4 when real data replaces fixtures.

## Blockers

- MongoDB (TD-011): the Atlas password was shared in chat and must be rotated by the owner.
- None for documentation work.
- For Phase 2: read-only access to the existing Supabase project (and a safe way to hold its credentials locally,
  never in the repository) is required and has not been provided or verified.

## Decisions awaiting approval

- Where to keep the original reference screenshots (proposal: copy them into `docs/reference/` and point
  `tools/compare.mjs` at that folder).
- Phase 2 audit report location/name (proposal: `docs/project-management/PHASE_2_AUDIT_REPORT.md`).
- Whether Phase 1 receives a formal owner sign-off (currently "conditionally accepted").
- Which Supabase key type each server-side query path uses, and the RLS posture of the relevant tables (to be
  proposed from Phase 2 findings; decided in Phase 3).

## Status history

| Date | Change |
| --- | --- |
| 2026-12-22 | Report page (No-Budget Report tab) built to the reference screenshots with fixtures and the shared filter area (`docs/REPORT_PAGE.md`). Pacing and Overview unchanged. Phase status unchanged. |
| 2026-12-22 | Overview page rebuilt to the reference screenshots with fixtures and the shared filter area (`docs/OVERVIEW_PAGE.md`). Pacing behaviour unchanged. Phase status unchanged. |
| 2026-12-21 | TD-011: MongoDB Atlas holds only a `dealers` collection (112 dealers, 9 roster fields; scoped partial reversal of TD-008). `sample_mflix` dropped. Seed script and server-only helper added and run. UI unchanged. |
| 2026-12-21 | Overview page added (TD-009): read-only view of the master Excel workbook via a git-ignored JSON snapshot. Pacing UI, fixtures and phase status unchanged. |
| 2026-12-21 | Architecture decision TD-008: Supabase PostgreSQL is the sole database; MongoDB Atlas and synchronization cancelled (supersedes TD-003). Roadmap revised to six phases. Phase 1 status unchanged; Phase 2 remains next, not started. Documentation only. |
| 2026-12-20 | Phase 1 completed, conditionally accepted. Project-management documentation created. Phase 2 designated next/current, not started. |
