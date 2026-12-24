# Design Specification

The four reference screenshots are the design authority. Everything below was measured from them (or inferred, and marked
as such). All of it lives in `src/styles/dashboard.css` (custom CSS, no UI library); Tailwind is only imported for its reset.

## Reference geometry

- The screenshots are JPEG data in `.png` files, 1024 px wide. They are a ~1536×766 CSS-px browser viewport captured at
  **125 % display scaling** and downscaled to 1024 px (factor 1.5 CSS px per screenshot px at DPR 1.25 → 1920 px capture).
  The top 3 px of every screenshot is browser chrome and is ignored.
- Reference screenshots 1–2 show the Pacing tab (top, and page-scrolled with the account table), 3–4 show By Category
  (top, and bottom with the Total row). By Location / By Campaign were not supplied; they reuse the same system.
- Fonts: Segoe UI (system) for text, a monospace for the section labels and date inputs. Numbers use
  `Intl.NumberFormat("en-IN")` grouping (`$4,12,500`, `3,10,000`).

## Colour and type tokens

| Token | Value | Use |
| --- | --- | --- |
| navy | `#012f57` (hover `#0a416f`) | header, selected sub-tab, primary buttons |
| teal | `#0d9488` | selected nav item, 3 px header bottom border |
| beige | `#efe8e1` | page background, sub-tab band, row hover |
| text / muted / faint | `#1f2933` / `#6b7280` / `#8a919c` | primary / labels / compare values |
| good / bad | `#16a34a` / `#ef4444` | change indicators |
| amber / link / strip | `#f2b035` / `#1d3fc4` / `#e3e5e8` | pacing amber, account links, data strip |

Sizes (CSS px): title 17.8 (weight 700, 0.02em), subtitle 12.5, nav buttons 13, sub-tabs 12/500, filter controls 13,
value-filter row 13, data strip 12.4, explanation paragraph 12.45 / 17 line-height, table body 13.5, table header 12.2
(uppercase, 0.02em), comparison sub-line 11.5.

## Layout

1. **Header** — sticky, 67 px + 3 px teal border; padding `0 17px 0 23px`; logo 82×32 white tile; title + subtitle;
   nav (Overview, Pacing [selected, teal], Issues & Flags, Report, Budget Sheet ↗ outlined).
2. **Sub-tab band** — beige; selected tab navy/white, others white with a hairline border.
3. **Filters** (shared by all four tabs): period card (52 px) with CURRENT PERIOD and COMPARE TO (preset + two dates)
   and an Apply button; multiselect row (Manager, Account, Account Category, Campaign Category, Location, Campaign);
   search + PACING % operator/value + Clear all filters + “N of M accounts”; VALUE FILTERS row
   (dimension, “is”, value, “and”, metric, operator, number, Add & apply filter, No-Budget Report, Export to Excel).
4. **Data strip** — grey band, one line (12.4 px).
5. **KPI cards (Pacing tab only)** — six cards, 79 px high, radius 12, 14 px gap.
   Reference screenshot 3 (By Category) shows the strip followed directly by the explanation paragraph, so the other
   tabs have no KPI cards.
6. **Explanation paragraph** — per-tab text, 12.45 px, margin `21px 0 12px` (21 px only below KPI cards).
7. **Table card** — white, radius 12, extends 8 px past the content gutter on the right (matches the reference),
   `max-height: calc(100vh - 244px)` with internal scroll, horizontal scroll when the table is wider than the card.
   The header row is **not** sticky: reference screenshot 4 shows the card scrolled to its end with no header row.

## Tables

All tables are `table-layout: fixed` with `<colgroup>` widths in CSS px (they scale to the card width), cell padding
`11px 12px 11px 10px`, row height ~45 px for single-line rows, 1 px soft row separators, Total row bold with a top rule.

- Numeric cells are two-line comparison metrics: current value, then compare value (grey) and a change
  indicator (bold ▲/▼, green/red). The sub-line is `flex-wrap`: it wraps below the compare value when the column is too
  narrow, exactly as in the reference (e.g. `$1.88 / ▲23.1%`).
- Spend and pacing changes are neutral grey; clicks, impressions, CTR, conversions are higher-is-better; CPC is lower-is-better.
- Pacing cell: 58×8 bar (fill = pacing/150) + pill badge, compare pacing and change underneath.
- Pacing colour bands (applied to the rounded value): green 85–115 %, amber 60–85 % and 115–140 %, red < 60 % or > 140 %.
  KPI buckets are separate (< 85, 85–110, > 110).
- Campaign counts are plain integers (the reference Total row shows `1644`).
- Category names wrap after “/” (reference: `Make/` ⏎ `Manufacturer`).

Column widths (CSS px): Pacing 205/81/108/105/83/138/116/97/81/97/111/88/110/89; Category
133/93/82/117/82/151/116/109/93/109/127/91/83/120; Location and Campaign tables use a 2000 px minimum width.

## Inferences (not directly visible in the screenshots)

- 125 % scaling and a 1536 px viewport (derived from text widths).
- Four hidden categories (Shopping, PMax, Demand Gen, Local/Smart) and a “VLA” row complete the 18-category list; their
  values are chosen so the visible rows and the Total row reconcile with the reference.
- 104 accounts shown among 112 (fixture KPI buckets 48 / 50 / 6), budget sum 4,12,500, spend 2,09,281. Made-up fixture values (TD-014).
- Period scaling for custom date ranges: current = days/19, compare = days/30 (placeholder until a real backend exists).
- By Location / By Campaign layouts follow the By Category layout.
- Native `<input type="date">` is used for the date fields; the separator glyph depends on the browser locale.
