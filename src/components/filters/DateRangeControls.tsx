import { COMPARE_PRESETS, CURRENT_PRESETS } from "@/modules/pacing/configuration";
import type { ComparePreset, CurrentPreset, DateRange, PeriodState } from "@/modules/pacing/types";

interface DateRangeControlsProps {
  draft: PeriodState;
  hasPendingChanges: boolean;
  onCurrentPreset: (preset: CurrentPreset) => void;
  onCurrentDate: (edge: keyof DateRange, iso: string) => void;
  onComparePreset: (preset: ComparePreset) => void;
  onCompareDate: (edge: keyof DateRange, iso: string) => void;
  onApply: () => void;
}

/** CURRENT PERIOD / COMPARE TO cards + Apply button (first row below the sub navigation). */
export function DateRangeControls({
  draft,
  hasPendingChanges,
  onCurrentPreset,
  onCurrentDate,
  onComparePreset,
  onCompareDate,
  onApply,
}: DateRangeControlsProps) {
  return (
    <section className="wd-dates" aria-label="Date range">
      <div className="wd-period">
        <span className="wd-period__label">Current period</span>
        <div className="wd-period__controls">
          <select
            className="wd-select"
            style={{ width: 250 }}
            aria-label="Current period preset"
            value={draft.current.preset}
            onChange={(e) => onCurrentPreset(e.target.value as CurrentPreset)}
          >
            {CURRENT_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
          <input
            type="date"
            className="wd-date"
            aria-label="Current period start"
            value={draft.current.range.start}
            onChange={(e) => onCurrentDate("start", e.target.value)}
          />
          <input
            type="date"
            className="wd-date"
            aria-label="Current period end"
            value={draft.current.range.end}
            onChange={(e) => onCurrentDate("end", e.target.value)}
          />
        </div>
      </div>

      <div className="wd-period">
        <span className="wd-period__label">Compare to</span>
        <div className="wd-period__controls">
          <select
            className="wd-select"
            style={{ width: 150 }}
            aria-label="Compare period preset"
            value={draft.compare.preset}
            onChange={(e) => onComparePreset(e.target.value as ComparePreset)}
          >
            {COMPARE_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
          <input
            type="date"
            className="wd-date"
            aria-label="Compare period start"
            value={draft.compare.range.start}
            onChange={(e) => onCompareDate("start", e.target.value)}
          />
          <input
            type="date"
            className="wd-date"
            aria-label="Compare period end"
            value={draft.compare.range.end}
            onChange={(e) => onCompareDate("end", e.target.value)}
          />
        </div>
      </div>

      <button type="button" className="wd-btn-apply" disabled={!hasPendingChanges} onClick={onApply}>
        Apply
      </button>
    </section>
  );
}
