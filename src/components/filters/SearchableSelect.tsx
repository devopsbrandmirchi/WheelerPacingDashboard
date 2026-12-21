"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { FilterOption } from "./MultiSelectFilter";

interface SearchableSelectProps {
  /** Accessible name of the button (e.g. "Value filter value"). */
  ariaLabel: string;
  options: FilterOption[];
  /** Selected option value; `""` = the "any" entry. */
  value: string;
  onChange: (value: string) => void;
  /** Text of the empty ("any") entry. */
  anyLabel?: string;
  /** Button width in px (same widths as the native selects it replaces). */
  width: number;
}

const MAX_VISIBLE_OPTIONS = 150;

/** Single-choice dropdown with a search box (replaces a native `<select>` whose list can be long). */
export function SearchableSelect({ ariaLabel, options, value, onChange, anyLabel = "(any)", width }: SearchableSelectProps) {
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

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q ? options.filter((o) => o.label.toLowerCase().includes(q)) : options;
    return filtered.slice(0, MAX_VISIBLE_OPTIONS);
  }, [options, query]);

  const currentLabel = value === "" ? anyLabel : (options.find((o) => o.value === value)?.label ?? anyLabel);
  const choose = (next: string) => {
    onChange(next);
    setOpen(false);
    setQuery("");
  };

  return (
    <div className="wd-multiselect wd-select-search" ref={rootRef} style={{ width }}>
      <button
        type="button"
        className="wd-select wd-select--button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={ariaLabel}
        title={currentLabel}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="wd-select--button__text">{currentLabel}</span>
        <span aria-hidden className="wd-select--button__chev">
          &#9662;
        </span>
      </button>
      {open && (
        <div className="wd-multiselect__pop">
          <input
            className="wd-multiselect__search"
            type="text"
            placeholder="Search..."
            aria-label={`Search ${ariaLabel}`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
          />
          <ul className="wd-multiselect__list" id={listId} role="listbox">
            {query.trim() === "" && (
              <li role="option" aria-selected={value === ""}>
                <button type="button" className="wd-multiselect__item" onClick={() => choose("")}>
                  {anyLabel}
                </button>
              </li>
            )}
            {visible.map((o) => (
              <li key={o.value} role="option" aria-selected={o.value === value}>
                <button type="button" className="wd-multiselect__item" onClick={() => choose(o.value)}>
                  {o.label}
                </button>
              </li>
            ))}
            {visible.length === 0 && <li className="wd-multiselect__empty">No matches</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
