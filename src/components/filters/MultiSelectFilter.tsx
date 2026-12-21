"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";

export interface FilterOption {
  value: string;
  label: string;
}

interface MultiSelectFilterProps {
  /** Label shown before the button and inside it ("Manager" -> "Manager: All"). */
  label: string;
  options: FilterOption[];
  selected: string[];
  onChange: (next: string[]) => void;
  /** Show the search box (default: always). */
  searchable?: boolean;
}

const MAX_VISIBLE_OPTIONS = 150;

/** Compact "Label: All" dropdown with checkbox multi-selection (empty selection = All). */
export function MultiSelectFilter({ label, options, selected, onChange, searchable = true }: MultiSelectFilterProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const summary = useMemo(() => {
    if (selected.length === 0) return "All";
    if (selected.length === 1) return options.find((o) => o.value === selected[0])?.label ?? "1 selected";
    return `${selected.length} selected`;
  }, [selected, options]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q ? options.filter((o) => o.label.toLowerCase().includes(q)) : options;
    return filtered.slice(0, MAX_VISIBLE_OPTIONS);
  }, [options, query]);

  // Empty selection means "All", so every option is shown as checked in that state.
  const isAll = selected.length === 0;
  const isChecked = (value: string) => isAll || selected.includes(value);

  const toggle = (value: string) => {
    if (isAll) {
      // Unchecking one item from the "All" state selects everything else.
      onChange(options.map((o) => o.value).filter((v) => v !== value));
      return;
    }
    const next = selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value];
    // Selecting every option is equivalent to "All".
    onChange(next.length === options.length ? [] : next);
  };

  return (
    <div className="wd-filter">
      <span className="wd-filter__label">{label}</span>
      <div className="wd-multiselect" ref={rootRef}>
        <button
          type="button"
          className="wd-multiselect__btn"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-label={`${label} filter`}
          onClick={() => setOpen((o) => !o)}
        >
          {label}: {summary}
        </button>
        {open && (
          <div className="wd-multiselect__pop">
            {searchable && (
              <input
                className="wd-multiselect__search"
                type="text"
                placeholder={`Search ${label.toLowerCase()}...`}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoFocus
              />
            )}
            <ul className="wd-multiselect__list" id={listId} role="listbox" aria-multiselectable>
              {visible.map((o) => (
                <li key={o.value} role="option" aria-selected={isChecked(o.value)}>
                  <label className="wd-multiselect__item">
                    <input type="checkbox" checked={isChecked(o.value)} onChange={() => toggle(o.value)} />
                    <span>{o.label}</span>
                  </label>
                </li>
              ))}
              {visible.length === 0 && <li className="wd-multiselect__empty">No matches</li>}
            </ul>
            <div className="wd-multiselect__foot">
              <button type="button" onClick={() => onChange([])}>
                All
              </button>
              <button type="button" onClick={() => setOpen(false)}>
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
