import { pacingBarFill, pacingTone } from "@/modules/pacing/calculations";
import { formatChange, pctChange } from "@/modules/pacing/formatters";

interface PacingBadgeProps {
  pacing: number | null;
}

/** Rounded percentage pill (used by the grouped views and next to the bar). */
export function PacingBadge({ pacing }: PacingBadgeProps) {
  if (pacing == null) return <span className="wd-badge wd-badge--none">No budget on file</span>;
  return <span className={`wd-badge wd-badge--${pacingTone(pacing)}`}>{Math.round(pacing)}%</span>;
}

interface PacingIndicatorProps {
  pacing: number | null;
  comparePacing: number | null;
}

/** Horizontal pacing bar + percentage pill, with the compare-period pacing and its change underneath. */
export function PacingIndicator({ pacing, comparePacing }: PacingIndicatorProps) {
  if (pacing == null) return <PacingBadge pacing={null} />;
  const tone = pacingTone(pacing);
  const change = comparePacing != null ? pctChange(pacing, comparePacing) : null;
  return (
    <div className="wd-pacing">
      <div className="wd-pacing__top">
        <span className="wd-pacing__track" role="img" aria-label={`Pacing ${Math.round(pacing)}%`}>
          <span className={`wd-pacing__fill wd-pacing__fill--${tone}`} style={{ width: `${pacingBarFill(pacing) * 100}%` }} />
        </span>
        <PacingBadge pacing={pacing} />
      </div>
      {comparePacing != null && (
        <div className="wd-pacing__sub">
          <span className="wd-cm__cmp">{Math.round(comparePacing)}%</span>
          {change != null && (
            <span className="wd-cm__chg wd-cm__chg--neutral">
              {change >= 0 ? "\u25B2" : "\u25BC"}
              {formatChange(change)}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
