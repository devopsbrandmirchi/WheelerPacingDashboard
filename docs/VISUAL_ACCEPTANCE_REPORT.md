# Visual Acceptance Report

**Verdict: close visual match, not a claimed pixel-identical match.** Layout, typography, colours, component structure,
column positions and line wrapping were compared against the four reference screenshots and agree to within a few CSS
pixels. Remaining differences are listed below. No automated pixel-diff score is reported: the references are
downscaled JPEGs of a different browser/OS render, so a numeric diff would mostly measure font anti-aliasing. All
comparisons were done visually, side by side, with the helper below.

## Method

`node tools/compare.mjs <tab> <scroll> <refIndex> <out.png> [vw vh] [crop]` opens the running app in Chromium at the
reference geometry (1536×766 CSS px, device scale factor 1.25, `en-GB`), scrolls to the same place as the reference,
area-averages the capture down to the reference width (1024 px) and stacks it under the reference
(**top = reference, bottom = implementation**). Zoomed crops (`crop=x,y,w,h`) were used to measure column edges and text.
Chromium on Windows with Segoe UI was used for the implementation captures.

| Reference | Compared with | Image |
| --- | --- | --- |
| 1 — Pacing, top | `compare.mjs pacing top 0` | `screenshots/compare-pacing-top.png` |
| 2 — Pacing, page scrolled, account table | `compare.mjs pacing 5000 1` | `screenshots/compare-pacing-scrolled.png` |
| 3 — By Category, top | `compare.mjs category top 2` | `screenshots/compare-category-top.png` |
| 4 — By Category, bottom with Total row | `compare.mjs category bottom 3` | `screenshots/compare-category-bottom.png` |

Implementation-only captures for all four tabs at the required desktop sizes are in `docs/screenshots/`:
`<tab>-1720x900.png`, `-1440x900.png`, `-1600x900.png`, `-1366x768.png` (`pacing`, `category`, `location`, `campaign`).

## Result by area

| Area | Result |
| --- | --- |
| Header (height, logo, title, subtitle, nav buttons, teal border) | Matches; nav buttons within ~2 px horizontally, title/subtitle within ~2 px |
| Sub-tab band | Matches |
| Period cards (labels, selects, dates, Apply) | Matches; date separator glyph depends on the browser (`/` in the reference, `-` in headless Chromium) |
| Multiselect / search / pacing % / clear / count row | Matches within ~2–4 px; label spacing follows the reference |
| Value filters row and buttons | Matches |
| Data strip | Single line, same text and width |
| KPI cards (six) | Matches (size, radius, gap, label/value type, colours) |
| Explanation paragraph | Same font size and line count; line breaks match on the Pacing tab, differ by a word or two on By Category (see below) |
| Pacing table | Column positions within ~2 px, row pitch ≈ reference, pacing bar + badge, two-line metrics and the wrapped/unwrapped compare lines match |
| By Category table | Same columns, wrap after “/” (`Make/` ⏎ `Manufacturer`), Total row, plain `1644`, compare-line wrapping matches |
| By Location / By Campaign | **No reference supplied**; built from the same system and checked for consistency only |

Screenshots 3 and 4 appear to have been captured at a viewport ~7 screenshot-px (≈10 CSS px) wider than screenshots 1 and 2,
so By Category line breaks and right-edge positions cannot match both sets exactly; the implementation was tuned to
the 1536 px geometry of screenshots 1–2.

## Known residual differences

1. **Fixture data**: several change indicators differ by 0.1 percentage points (e.g. `▲25.1%` vs `▲25.0%`), Category
   per-day total is `$17,138` vs `$17,140`, and a few last-day CPC / spend cells differ by a cent or a dollar.
   The fixtures are synthetic and were fitted to the visible rows and totals, not copied.
2. **Assumed rows**: the four hidden categories and the “VLA” row are not visible in the references.
3. **Text rendering**: font hinting/anti-aliasing and native `select`/date control rendering differ slightly between
   the reference machine and the capture browser.
4. **Header row is not sticky** (consistent with reference 4); the table card scrolls internally with a
   `calc(100vh - 244px)` max height.
5. **Smaller viewports (1440×900, 1366×768)** were not in the references. The layout degrades gracefully: the subtitle
   truncates with an ellipsis, value-filter controls shrink, the first filter row wraps, and wide tables scroll
   horizontally. No page-level horizontal overflow at 1720×900 or 1440×900 (Playwright test).

## Automated checks (last run)

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | pass, no errors |
| `npm run lint` (ESLint) | pass, no errors or warnings |
| `npm run build` (Next.js 16.5.3, Turbopack) | pass; routes `/`, `/pacing`, `/_not-found` prerendered |
| `npx playwright test` | 11 / 11 pass (navigation, tab switching, KPI values, Total row, search / pacing % / clear, cross-tab filter sharing, sorting, value-filter add/remove, placeholder notice, no horizontal overflow at 1720×900 and 1440×900) |
