# Project Status

**Last updated:** 2026-12-24 (README rewritten as a full project overview)
**Update this file at the end of every development session and whenever a phase starts, finishes or changes status.**

## Architecture decision (2026-12-24, TD-012 / TD-015)

Google Ads metrics come from the **Serpulix file feed**. The dashboard does not read a Serpulix database and does not
use Supabase (TD-008 superseded). MongoDB Atlas holds the Master Sheet roster (TD-011) and login users/roles (TD-015).
Named-user login is required (TD-013). Fixtures use made-up names (TD-014). Signed-in users have a Profile page (TD-016)
and can update their own password there (TD-017). An admin can add emp manager logins from Profile (TD-018). The
Profile page layout was refreshed (TD-019). Pacing UI stays frozen.

## Summary

| Item | Value |
| --- | --- |
| Current phase | **Phase 2 – Security gates and sample feed import** |
| Phase 2 status | **IN PROGRESS** — this round's code is implemented and verified; owner actions below still block real feed data |
| Last completed phase | **Phase 1 – Pacing Dashboard UI: COMPLETED – CONDITIONALLY ACCEPTED** |
| Current development task | Login users live in MongoDB. Sample import is on the server. Pacing / Overview / Report still read made-up fixtures. |
| Next task | Owner: make the GitHub repo private, rotate the Atlas password, send Luke the remaining answers and Ads ID list. Later: Master Sheet join and switch the UI off fixtures. |

## This round (implemented 2026-12-24)

- TD-012 / TD-013 / TD-014 / TD-015 / TD-016 / TD-017 / TD-018 / TD-019 recorded. Project-management docs updated.
- Fixtures, report/overview fixtures, tests and docs use made-up names. Working-tree search for the former dealer names found **0** hits. Git history still contains the old rows.
- Named-user login: `/login`, MongoDB `users` (hashed password + `roleId` `admin` or `emp`), `roles` (`admin`, `emp`), session cookie, `src/proxy.ts`, `verifySession()` on pages, Sign out on the header. Overview snapshot is read at request time after login.
- `npm run seed:auth` creates `roles` and `users`. `npm run auth:user -- add <username> <password> <admin|emp>` saves a user. No default password is created.
- The nine roster managers were added to MongoDB `users` as `emp` accounts. Usernames match the manager names. Passwords are stored hashed. The `managers` roster collection was left in place.
- Admin login user `admin@admin.com` was added to MongoDB `users` with `roleId` `admin`. Password is stored hashed.
- Profile page at `/profile` shows the signed-in username and role. The header has a Profile link next to Sign out. Passwords are not shown.
- On `/profile`, the signed-in user can update their own password. The current password is required, the new password is entered twice, and the new value is stored hashed.
- On `/profile`, a signed-in admin can add an emp manager login. The new password is stored hashed. Emp users do not see this form.
- `/profile` uses a wider card layout: account and password in one card, admin Add employee in a second card, emp usernames as chips (TD-019).
- Sample feed import: `src/server/feed/`, `npm run import:feed`, store `.data/feed/` (git-ignored). Sample counts: 12 accounts, 75 campaigns, 1,608 + 766 campaign-day rows. UI is not wired to the store.
- Screenshots that showed the old rows were removed from the working tree.

## Completed deliverables (verified against the repository, 2026-12-20)

- Phase 1 application: four Pacing sub-tabs, shared filters, date controls, KPI cards, tables, fixtures.
- Phase 1 documentation: `docs/DESIGN_SPECIFICATION.md`, `docs/COMPONENT_ARCHITECTURE.md`,
  `docs/VISUAL_ACCEPTANCE_REPORT.md`. Screenshot captures that showed real-looking rows were removed in this round.
- Project-management documentation set (this directory).

## Report page — No-Budget Report (implemented 2026-12-22)

- `/report` was built to four owner-supplied reference screenshots of the No-Budget Report tab, with **fixture data**
  and the **shared filter area**. Details: [../REPORT_PAGE.md](../REPORT_PAGE.md).

## Overview page — reference rebuild (implemented 2026-12-22)

- `/overview` was rebuilt to the reference screenshots using **fixture data** and the shared filter area.
  Details: [../OVERVIEW_PAGE.md](../OVERVIEW_PAGE.md).

## Pacing account inner page (implemented 2026-12-21, TD-010)

- Clicking an account name on the Pacing tab opens `/pacing/[accountId]`.

## Overview page (implemented 2026-12-21, TD-009)

- Route `/overview` and inner pages. Local git-ignored budget snapshot still holds real workbook rows; those pages now require login and are not prerendered into the production build.

## MongoDB: roster plus login users/roles (TD-011, TD-015)

- Roster collections: `dealers`, `managers`, `categories`. UI unchanged.
- Login collections: `roles` (`admin`, `emp`) and `users` (username, hashed password, `roleId`).
- **Pending (owner):** rotate the Atlas database user's password (it was shared in chat) and update `MONGODB_URI` in `.env.local`. Add the real named users with `npm run auth:user`.

## Latest test results (executed 2026-12-24 on this working tree)

| Gate | Command | Result |
| --- | --- | --- |
| TypeScript | `npm run typecheck` | PASS (exit 0) |
| ESLint | `npm run lint` | PASS (exit 0) |
| Production build | `npm run build` | PASS — `/login` static; data pages and `/profile` partial prerender; `/api/feed/import` dynamic |
| Playwright | `npm test` (with `CHROME_PATH`) | PASS — 99 passed |
| Auth seed | `npm run seed:auth` | PASS — `roles`: admin, emp. Collections `users` and `roles` present |
| Mongo login | browser on `next start` :3100 | PASS — `admin` and `emp` users signed in; wrong password showed “Invalid username or password.”; Sign out returned to `/login` |
| Manager users | MongoDB `users` | PASS — 9 manager `emp` accounts; hashed passwords verified; Kavita signed in on `/login` and opened `/pacing` and `/overview` |
| Admin user | MongoDB `users` | PASS — `admin@admin.com` stored as `admin` with a hashed password; signed in on `/login` and opened `/pacing` and `/report` |
| Profile page | browser on `next start` :3100 | PASS — admin saw `admin@admin.com` / Admin; Kavita saw `Kavita` / Employee; header Profile link present on Pacing and Overview |
| Profile password | browser on `next start` :3100 | PASS — wrong current password and mismatched new passwords were rejected; Kavita updated her password, the old password failed login, the new password worked, and the original password was restored |
| Admin add employee | browser on `next start` :3100 | PASS — admin saw Add employee on `/profile`; duplicate username was rejected; a new emp login was added, signed in, and did not see the Add employee form. The temporary verification user was removed afterwards |
| Profile layout | browser on `next start` :3100 | PASS — admin `/profile` showed two cards (account/password and Add employee chips); emp `/profile` showed one centered account card and no Add employee form. Wrong current password and duplicate username still showed their errors. Pacing header and tables were unchanged |
| Sample import | `npm run import:feed` (earlier this day) | PASS — 12 / 75 / 1608 / 766; `ids_without_data` `9000000099` |
| Unauthenticated routes | `/`, `/pacing`, `/pacing/A001`, `/overview`, `/overview/D001`, `/overview/managers/kavita`, `/report`, `/profile` | Redirect to `/login` only |
| Unauthenticated API | `POST /api/feed/import` | 401 |
| Name search | former dealer names in the working tree (earlier this day) | 0 hits |

What these results do **not** prove: pixel accuracy, real Wheeler feed rows, S3 download, or a private GitHub repository.

## Known issues

1. Git history still contains the old dealer names. The GitHub repository must be made private.
2. The original reference screenshots are not in the repository.
3. Visual comparison was manual; no numeric pixel-diff exists.
4. Playwright tests need `npm run build` first and, on some machines, `CHROME_PATH`.
5. Tests assert fixture-specific values; they will need updating when real data replaces fixtures.
6. The Pacing spend KPI still shows `$2,09,281` from the original fixture totals. Account names and the budget KPI were replaced; this spend total was left so the category fixture still reconciles.
7. Login users that previously lived in a git-ignored JSON file are not in MongoDB until they are added again with `npm run auth:user`.

## Blockers

- Make the GitHub repository private before any real feed file is used.
- Rotate the MongoDB Atlas password that was shared in chat.
- Send Luke: Wheeler requester, Vercel/GitHub owner, manager hours and time zone, months of history, and the Wheeler Google Ads ID list.
- Decide with Wheeler who fills Master Sheet `campaign_id`. Join by name is not allowed later.
- Do not commit Luke's confidential guide, the answer note, or any real feed file.

## Owner actions this coding round cannot finish

- Private repository (history still has old names).
- Atlas password rotation and `.env.local` update.
- Luke's four missing answers and the 10-digit Ads ID list.
- Master Sheet `campaign_id` ownership.
- Keep confidential notes and real feed files out of git.

## Status history

| Date | Change |
| --- | --- |
| 2026-12-24 | README rewritten as a full project overview: status, architecture, routes, setup, and docs. |
| 2026-12-24 | README updated for Phase 2 login, Profile, sample feed import, and current routes. |
| 2026-12-24 | Profile page layout refresh (TD-019). |
| 2026-12-24 | Admin can add emp manager logins from Profile (TD-018). |
| 2026-12-24 | Profile password update added (TD-017). |
| 2026-12-24 | Profile page added (TD-016). |
| 2026-12-24 | Admin user `admin@admin.com` added to MongoDB `users`. |
| 2026-12-24 | Nine roster managers added as MongoDB `emp` login users. |
| 2026-12-24 | TD-015: login users and roles moved to MongoDB (`admin`, `emp`). |
| 2026-12-24 | Security gates and sample feed import: made-up fixtures, named-user login, git-ignored sample store. UI still on fixtures. Real feed data not loaded. |
| 2026-12-22 | Report page (No-Budget Report tab) built to the reference screenshots with fixtures and the shared filter area. |
| 2026-12-22 | Overview page rebuilt to the reference screenshots with fixtures and the shared filter area. |
| 2026-12-21 | TD-011: MongoDB Atlas holds only roster collections. |
| 2026-12-21 | Overview page added (TD-009) from the master Excel workbook. |
| 2026-12-21 | Architecture decision TD-008 (later superseded by TD-012). |
| 2026-12-20 | Phase 1 completed, conditionally accepted. |
