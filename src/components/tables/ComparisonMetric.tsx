import { formatChange } from "@/modules/pacing/formatters";

/** How a change should be coloured: `neutral` (always grey), or which direction is "good". */
export type ChangeTone = "neutral" | "higherIsBetter" | "lowerIsBetter";

interface ComparisonMetricProps {
  /** Formatted current-period value (top line). */
  current: string;
  /** Formatted compare-period value; `null` renders an em dash. */
  compare: string | null;
  /** Period-over-period change in percent; `null` + `isNew` renders "new". */
  change: number | null;
  isNew?: boolean;
  tone?: ChangeTone;
}

function changeClass(change: number, tone: ChangeTone): string {
  if (tone === "neutral") return "wd-cm__chg--neutral";
  const good = tone === "higherIsBetter" ? change > 0 : change < 0;
  if (change === 0) return "wd-cm__chg--neutral";
  return good ? "wd-cm__chg--good" : "wd-cm__chg--bad";
}

/**
 * Two-line metric: current value on top, compare value + change badge beneath it.
 * The second line wraps (compare above change) when the column is too narrow, as in the reference.
 */
export function ComparisonMetric({ current, compare, change, isNew = false, tone = "higherIsBetter" }: ComparisonMetricProps) {
  return (
    <div className="wd-cm">
      <span>{current}</span>
      <span className="wd-cm__sub">
        {compare == null ? (
          <span className="wd-cm__cmp">&mdash;</span>
        ) : (
          <>
            <span className="wd-cm__cmp">{compare}</span>
            {change != null ? (
              <span className={`wd-cm__chg ${changeClass(change, tone)}`}>
                {change >= 0 ? "\u25B2" : "\u25BC"}
                {formatChange(change)}
              </span>
            ) : (
              isNew && <span className="wd-cm__chg wd-cm__chg--new">new</span>
            )}
          </>
        )}
      </span>
    </div>
  );
}
