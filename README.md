# Wheeler Search Pacing Dashboard — Phase 1 (UI only)

Pixel-matched Next.js (App Router) + React + TypeScript + Tailwind implementation of the Wheeler Search Pacing
Dashboard. The UI still reads made-up fixture data. Named-user login is required. Sample Serpulix feed import
writes a git-ignored server store and is not wired into the UI yet.

Scope: the **Pacing** section with its four sub-tabs (Pacing, By Category, By Location, By Campaign).
The **Overview** page (`/overview`) is a read-only, budget-only view of the master Excel workbook (see TD-009).
Issues & Flags, Report and the Budget Sheet button are visual placeholders.

## Commands

```bash
npm run dev         # http://localhost:3000  (redirects to /pacing)
npm run build && npm start
npm run lint        # ESLint
npm run typecheck   # tsc --noEmit
npm test            # Playwright UI tests (needs `npm run build` first; serves on :3100)
npm run fixtures    # regenerate src/modules/pacing/fixtures/*.json (deterministic)
npm run import:budget -- "C:\path\All Dealers Pacing Sheets - Master.xlsx"   # Excel snapshot (git-ignored) for /overview
npm run seed:auth                                 # MongoDB roles admin/emp and users collection
npm run auth:user -- add <username> <password> <admin|emp>
npm run import:feed   # sample/local feed from SERPULIX_FEED_DIR into .data/feed
node tools/compare.mjs <tab> <top|bottom|px> <refIndex|-> <out.png> [vw vh] [crop]   # reference vs implementation
```

Set `CHROME_PATH` to use a specific Chromium for Playwright and `tools/compare.mjs`;
set `PW_BASE_URL` to test an already running server.

## Docs

**Start here:** [`docs/project-management/DEVELOPER_HANDOVER.md`](docs/project-management/DEVELOPER_HANDOVER.md)
(project plan, status, roadmap, architecture and decisions live in `docs/project-management/`).

- [`docs/DESIGN_SPECIFICATION.md`](docs/DESIGN_SPECIFICATION.md) — measured visual system and inferences
- [`docs/COMPONENT_ARCHITECTURE.md`](docs/COMPONENT_ARCHITECTURE.md) — modules, components, data flow
- [`docs/VISUAL_ACCEPTANCE_REPORT.md`](docs/VISUAL_ACCEPTANCE_REPORT.md) — comparison with the reference screenshots

This repository uses a recent Next.js; see `AGENTS.md` before changing framework-level code.
