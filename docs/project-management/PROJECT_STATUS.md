# Project Status

**Last updated:** 2026-12-21 (architecture decision: Supabase only, MongoDB removed — documentation-only session)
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
| Current development task | None in progress. The 2026-12-21 session only revised documentation (no application code touched). |
| Next task | Start Phase 2 (see [DEVELOPER_HANDOVER.md](DEVELOPER_HANDOVER.md) §13), after the owner provides read-only Supabase access |

## Completed deliverables (verified against the repository, 2026-12-20)

- Phase 1 application: four Pacing sub-tabs, shared filters, date controls, KPI cards, tables, fixtures.
- Phase 1 documentation: `docs/DESIGN_SPECIFICATION.md`, `docs/COMPONENT_ARCHITECTURE.md`,
  `docs/VISUAL_ACCEPTANCE_REPORT.md`, `docs/screenshots/`.
- Project-management documentation set (this directory).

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
| 2026-12-21 | Architecture decision TD-008: Supabase PostgreSQL is the sole database; MongoDB Atlas and synchronization cancelled (supersedes TD-003). Roadmap revised to six phases. Phase 1 status unchanged; Phase 2 remains next, not started. Documentation only. |
| 2026-12-20 | Phase 1 completed, conditionally accepted. Project-management documentation created. Phase 2 designated next/current, not started. |
