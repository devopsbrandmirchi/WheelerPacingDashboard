import { formatRange } from "@/modules/pacing/dates";
import { formatInt } from "@/modules/pacing/formatters";
import type { DateRange } from "@/modules/pacing/types";
import type { OverviewModel } from "@/modules/overview/types";

interface PacingSnapshotProps {
  snapshot: OverviewModel["snapshot"];
  /** Applied "Current period"; the heading follows it. */
  current: DateRange;
}

/** Three pacing-bucket cards for the Active accounts in the applied current period. */
export function PacingSnapshot({ snapshot, current }: PacingSnapshotProps) {
  const cards = [
    { label: "On pace (85\u2013115%)", value: snapshot.onPace, tone: "green" },
    { label: "Watch (over/under pacing)", value: snapshot.watch, tone: "amber" },
    { label: "Off pace", value: snapshot.offPace, tone: "red" },
  ] as const;
  return (
    <section className="wd-section" aria-labelledby="ov-snapshot-title">
      <h2 className="wd-section__title" id="ov-snapshot-title">
        Pacing snapshot ({formatRange(current)}) &mdash; Active accounts
      </h2>
      <p className="wd-explain">
        Buckets follow the applied &quot;Current period&quot; range above the tabs &mdash; change it and click Apply to see a different
        window&rsquo;s pacing.
      </p>
      <div className="wd-ov-grid wd-ov-grid--3">
        {cards.map((c) => (
          <div key={c.label} className="wd-kpi wd-kpi--tall wd-kpi--snapshot">
            <div className="wd-kpi__label">{c.label}</div>
            <div className={`wd-kpi__value wd-kpi__value--${c.tone}`}>{formatInt(c.value)}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
