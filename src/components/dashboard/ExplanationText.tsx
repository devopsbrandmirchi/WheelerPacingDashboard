import { formatRange } from "@/modules/pacing/dates";
import type { PacingSubTab, DateRange } from "@/modules/pacing/types";

interface ExplanationTextProps {
  tab: PacingSubTab;
  current: DateRange;
  compare: DateRange;
  /** ISO date the Last-Day metrics refer to. */
  lastDayDate: string;
  /** Number of grouped rows for the grouped views ("18 category(s) ..."). */
  rowCount: number;
}

const FILTER_LIST = "Manager/Account/Category/Location/Campaign/Search/Pacing %/Value filters";

/** Compact explanatory paragraph under the KPI cards (text differs per sub-tab, same typography). */
export function ExplanationText({ tab, current, compare, lastDayDate, rowCount }: ExplanationTextProps) {
  const lastDay = `${lastDayDate}'s (yesterday's) finalized day-level data`;
  const lastDayNote = (
    <>
      &ldquo;Last-Day Spend&rdquo;/&ldquo;Last-Day CPC&rdquo; reflect {lastDay}.
    </>
  );

  if (tab === "pacing") {
    return (
      <p className="wd-explain">
        Current-period pacing = current-period spend vs a pro-rated share of the monthly budget on file, prorated by the share of
        the relevant calendar month(s) the applied range covers. Every metric below shows the current period on top and the compare
        period underneath it, with a period-over-period change badge. Use the &ldquo;Current period&rdquo; and &ldquo;Compare
        to&rdquo; controls above the tabs, then click Apply, to change what&rsquo;s shown here. &ldquo;Per-Day Spend Needed&rdquo; is
        the daily rate needed for the rest of this calendar month to land on the full Monthly Budget: (Monthly Budget &minus; spend so
        far this month) &divide; days remaining in the month &mdash; shown only when the Current period is month-to-date (starts on
        the 1st); shows &ldquo;&mdash;&rdquo; otherwise or once the full budget is already spent. {lastDayNote}
      </p>
    );
  }

  if (tab === "category") {
    return (
      <p className="wd-explain">
        {rowCount} category(s) for the current filters ({FILTER_LIST}). Budget and Pacing % per category are the sum of each matching
        campaign&rsquo;s own $ budget from the master sheet (the &ldquo;Amount&rdquo; column), prorated for the applied Current period
        the same way the &ldquo;Pacing by Campaign&rdquo; view prorates it &mdash; shown as &ldquo;No budget on file&rdquo; where none
        of the matching campaigns have an Amount set in the sheet. &ldquo;% of Total&rdquo; is this category&rsquo;s current period
        spend as a share of all categorys shown here. &ldquo;Per-Day Spend Needed&rdquo; is the daily rate needed for the rest of this
        calendar month to land on this category&rsquo;s full $ budget: (Budget &minus; spend so far this month) &divide; days
        remaining in the month &mdash; shown only when the Current period is month-to-date (starts on the 1st). {lastDayNote} Current:{" "}
        {formatRange(current)} &middot; Compare: {formatRange(compare)}. Every metric shows the current period on top and the compare
        period underneath it. Click a column header to sort.
      </p>
    );
  }

  if (tab === "location") {
    return (
      <p className="wd-explain">
        {rowCount} location(s) for the current filters ({FILTER_LIST}). Budget and Pacing per location are the sum of each matching
        campaign&rsquo;s own $ budget from the master sheet (the &ldquo;Amount&rdquo; column), prorated for the applied Current period
        &mdash; shown as &ldquo;No budget on file&rdquo; where none of the matching campaigns have an Amount set in the sheet.
        &ldquo;Per-Day Spend Needed&rdquo; is the daily rate needed for the rest of this calendar month to land on this location&rsquo;s
        full $ budget: (Budget &minus; spend so far this month) &divide; days remaining in the month &mdash; shown only when the
        Current period is month-to-date (starts on the 1st). {lastDayNote} Current: {formatRange(current)} &middot; Compare:{" "}
        {formatRange(compare)}. Every metric shows the current period on top and the compare period underneath it. Click a column
        header to sort.
      </p>
    );
  }

  return (
    <p className="wd-explain">
      {rowCount} campaign(s) for the current filters ({FILTER_LIST}). Budget is each campaign&rsquo;s own $ amount from the master sheet,
      prorated for the applied Current period &mdash; shown as &ldquo;No budget on file&rdquo; where the campaign has no Amount set in
      the sheet. &ldquo;Per-Day Spend Needed&rdquo; is the daily rate needed for the rest of this calendar month to land on the
      campaign&rsquo;s full $ budget: (Budget &minus; spend so far this month) &divide; days remaining in the month &mdash; shown only
      when the Current period is month-to-date (starts on the 1st). {lastDayNote} Current: {formatRange(current)} &middot; Compare:{" "}
      {formatRange(compare)}. Every metric shows the current period on top and the compare period underneath it. Click a column header
      to sort.
    </p>
  );
}
