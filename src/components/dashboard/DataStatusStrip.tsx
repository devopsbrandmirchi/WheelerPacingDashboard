import { FIXTURE_META } from "@/modules/pacing/configuration";
import { formatRange } from "@/modules/pacing/dates";
import type { DateRange } from "@/modules/pacing/types";

/** The fixture "data freshness" values shown in the strip. */
export interface DataStatusMeta {
  refreshedAt: string;
  sheetSyncedAt: string;
  estimatedAccounts: number;
}

interface DataStatusStripProps {
  current: DateRange;
  compare: DateRange;
  /** Defaults to the Pacing fixture values. */
  meta?: DataStatusMeta;
}

/** Narrow grey information strip below the filters (fixture values in Phase 1). */
export function DataStatusStrip({ current, compare, meta = FIXTURE_META }: DataStatusStripProps) {
  return (
    <div className="wd-strip" role="status">
      Live data for the applied range (refreshed {meta.refreshedAt} &middot; {meta.estimatedAccounts} account(s)
      showing estimated data &mdash; see Overview). Budget/category/location last synced from the sheet{" "}
      {meta.sheetSyncedAt}. Current period: {formatRange(current)}. Compare to: {formatRange(compare)}.
    </div>
  );
}
