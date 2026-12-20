import { X } from "lucide-react";
import { FILTER_OPERATORS } from "@/modules/pacing/configuration";
import type { DashboardFilters, FilterOperator } from "@/modules/pacing/types";

interface SearchPacingFilterProps {
  filters: DashboardFilters;
  onChange: (patch: Partial<DashboardFilters>) => void;
  onClear: () => void;
  accountCount: number;
  totalAccountCount: number;
}

/** Search + PACING % box on the left; Clear all filters + "N of M accounts" on the right. */
export function SearchPacingFilter({ filters, onChange, onClear, accountCount, totalAccountCount }: SearchPacingFilterProps) {
  return (
    <div className="wd-filters__row">
      <label className="wd-search">
        <span className="wd-filter__label">Search</span>
        <input
          className="wd-search__input"
          type="search"
          placeholder="dealer name..."
          value={filters.search}
          onChange={(e) => onChange({ search: e.target.value })}
        />
      </label>

      <div className="wd-pacingbox">
        <span className="wd-pacingbox__label">Pacing %</span>
        <div className="wd-pacingbox__controls">
          <select
            className="wd-select"
            style={{ width: 42 }}
            aria-label="Pacing percentage operator"
            value={filters.pacingOperator}
            onChange={(e) => onChange({ pacingOperator: e.target.value as FilterOperator })}
          >
            {FILTER_OPERATORS.map((op) => (
              <option key={op} value={op}>
                {op}
              </option>
            ))}
          </select>
          <input
            className="wd-input"
            style={{ width: 74 }}
            type="number"
            inputMode="decimal"
            placeholder="e.g. 100"
            aria-label="Pacing percentage value"
            value={filters.pacingValue}
            onChange={(e) => onChange({ pacingValue: e.target.value })}
          />
        </div>
      </div>

      <button type="button" className="wd-btn-clear" onClick={onClear}>
        <X size={13} strokeWidth={2.4} aria-hidden />
        Clear all filters
      </button>
      <span className="wd-count" aria-live="polite">
        {accountCount} of {totalAccountCount} accounts
      </span>
    </div>
  );
}
