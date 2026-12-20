import { FIXTURE_META } from "@/modules/pacing/configuration";
import { formatRange } from "@/modules/pacing/dates";
import type { DateRange } from "@/modules/pacing/types";

interface DataStatusStripProps {
  current: DateRange;
  compare: DateRange;
}

/** Narrow grey information strip below the filters (fixture values in Phase 1). */
export function DataStatusStrip({ current, compare }: DataStatusStripProps) {
  return (
    <div className="wd-strip" role="status">
      Live data for the applied range (refreshed {FIXTURE_META.refreshedAt} &middot; {FIXTURE_META.estimatedAccounts} account(s)
      showing estimated data &mdash; see Overview). Budget/category/location last synced from the sheet{" "}
      {FIXTURE_META.sheetSyncedAt}. Current period: {formatRange(current)}. Compare to: {formatRange(compare)}.
    </div>
  );
}
