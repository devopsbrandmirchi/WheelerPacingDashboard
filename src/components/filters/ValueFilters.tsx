"use client";

import { useMemo, useState } from "react";
import { ArrowDown, Plus, X } from "lucide-react";
import {
  FILTER_OPERATORS,
  VALUE_FILTER_DIMENSIONS,
  VALUE_FILTER_METRICS,
} from "@/modules/pacing/configuration";
import { FILTER_OPTIONS } from "@/modules/pacing/fixtures";
import type {
  FilterOperator,
  ValueFilter,
  ValueFilterDimension,
  ValueFilterMetric,
} from "@/modules/pacing/types";

interface ValueFiltersProps {
  valueFilters: ValueFilter[];
  onAdd: (filter: Omit<ValueFilter, "id">) => void;
  onRemove: (id: string) => void;
  onNoBudgetReport: () => void;
  onExportExcel: () => void;
}

function dimensionOptions(dimension: ValueFilterDimension): { value: string; label: string }[] {
  const plain = (values: string[]) => values.map((v) => ({ value: v, label: v }));
  switch (dimension) {
    case "campaignCategory":
      return plain(FILTER_OPTIONS.campaignCategories);
    case "accountCategory":
      return plain(FILTER_OPTIONS.accountCategories);
    case "manager":
      return plain(FILTER_OPTIONS.managers);
    case "location":
      return plain(FILTER_OPTIONS.locations);
    case "account":
      return FILTER_OPTIONS.accounts;
    case "campaign":
      return FILTER_OPTIONS.campaigns;
  }
}

const dimensionLabel = (d: ValueFilterDimension) => VALUE_FILTER_DIMENSIONS.find((x) => x.id === d)?.label ?? d;
const metricLabel = (m: ValueFilterMetric) => VALUE_FILTER_METRICS.find((x) => x.id === m)?.label ?? m;

function describe(vf: ValueFilter): string {
  const parts: string[] = [];
  if (vf.value != null) {
    const label = dimensionOptions(vf.dimension).find((o) => o.value === vf.value)?.label ?? vf.value;
    parts.push(`${dimensionLabel(vf.dimension)} is ${label}`);
  }
  if (vf.threshold != null) parts.push(`${metricLabel(vf.metric)} ${vf.operator} ${vf.threshold}`);
  return parts.join(" and ");
}

/** VALUE FILTERS row: add several "dimension is X and metric <op> N" conditions. */
export function ValueFilters({ valueFilters, onAdd, onRemove, onNoBudgetReport, onExportExcel }: ValueFiltersProps) {
  const [dimension, setDimension] = useState<ValueFilterDimension>("campaignCategory");
  const [value, setValue] = useState<string>("");
  const [metric, setMetric] = useState<ValueFilterMetric>("spend");
  const [operator, setOperator] = useState<FilterOperator>(">");
  const [threshold, setThreshold] = useState("");

  const options = useMemo(() => dimensionOptions(dimension), [dimension]);

  const add = () => {
    const parsed = threshold.trim() === "" ? null : Number(threshold);
    const numeric = parsed != null && Number.isFinite(parsed) ? parsed : null;
    const selectedValue = value === "" ? null : value;
    if (selectedValue == null && numeric == null) return; // "(any)" without a number is a no-op
    onAdd({ dimension, value: selectedValue, metric, operator, threshold: numeric });
    setThreshold("");
  };

  return (
    <>
      <div className="wd-filters__row wd-valuefilters">
        <span className="wd-valuefilters__label">Value filters:</span>
        <select
          className="wd-select"
          style={{ width: 157 }}
          aria-label="Value filter dimension"
          value={dimension}
          onChange={(e) => {
            setDimension(e.target.value as ValueFilterDimension);
            setValue("");
          }}
        >
          {VALUE_FILTER_DIMENSIONS.map((d) => (
            <option key={d.id} value={d.id}>
              {d.label}
            </option>
          ))}
        </select>
        <span className="wd-valuefilters__word">is</span>
        <select
          className="wd-select"
          style={{ width: 155 }}
          aria-label="Value filter value"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        >
          <option value="">(any)</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <span className="wd-valuefilters__word">and</span>
        <select
          className="wd-select"
          style={{ width: 277 }}
          aria-label="Value filter metric"
          value={metric}
          onChange={(e) => setMetric(e.target.value as ValueFilterMetric)}
        >
          {VALUE_FILTER_METRICS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </select>
        <select
          className="wd-select"
          style={{ width: 51 }}
          aria-label="Value filter operator"
          value={operator}
          onChange={(e) => setOperator(e.target.value as FilterOperator)}
        >
          {FILTER_OPERATORS.map((op) => (
            <option key={op} value={op}>
              {op}
            </option>
          ))}
        </select>
        <input
          className="wd-input"
          style={{ width: 112 }}
          type="number"
          placeholder="value (optional)"
          aria-label="Value filter number"
          value={threshold}
          onChange={(e) => setThreshold(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") add();
          }}
        />
        <button type="button" className="wd-btn-primary" onClick={add}>
          <Plus size={13} strokeWidth={2.6} aria-hidden />
          Add &amp; apply filter
        </button>

        <span className="wd-valuefilters__spacer" />

        <button type="button" className="wd-btn-primary" onClick={onNoBudgetReport}>
          <ArrowDown size={12} strokeWidth={3.2} aria-hidden />
          No-Budget Report
        </button>
        <button type="button" className="wd-btn-primary" onClick={onExportExcel}>
          <ArrowDown size={12} strokeWidth={3.2} aria-hidden />
          Export to Excel
        </button>
      </div>

      {valueFilters.length > 0 && (
        <ul className="wd-chips" aria-label="Applied value filters" style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {valueFilters.map((vf) => (
            <li key={vf.id} className="wd-chip">
              {describe(vf)}
              <button type="button" aria-label={`Remove filter: ${describe(vf)}`} onClick={() => onRemove(vf.id)}>
                <X size={12} strokeWidth={2.4} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
