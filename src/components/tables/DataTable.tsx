"use client";

import { useMemo, useState, type ReactNode } from "react";
import { sortRows } from "@/modules/pacing/filtering";
import type { SortDirection } from "@/modules/pacing/types";

export interface Column<T> {
  id: string;
  header: ReactNode;
  /** Plain-text header used for aria labels. */
  headerLabel: string;
  align?: "left" | "right" | "center";
  /** Relative width; columns are normalised to 100% (table-layout: fixed). */
  width: number;
  /** Provide to make the column sortable. */
  sortValue?: (row: T) => number | string | null | undefined;
  cell: (row: T) => ReactNode;
}

export interface DefaultSort {
  columnId: string;
  direction: SortDirection;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[];
  getRowKey: (row: T) => string;
  defaultSort: DefaultSort;
  /** Rendered as the last body row (e.g. "Total"). Not sorted. */
  totalRow?: T | null;
  /** Minimum table width in px before horizontal scrolling starts. */
  minWidth?: number;
  emptyMessage?: string;
  label: string;
}

/**
 * Shared dense data table used by all four Pacing views.
 * Fixed layout, sticky header inside the scroll card, click-to-sort headers, optional total row.
 */
export function DataTable<T>({
  columns,
  rows,
  getRowKey,
  defaultSort,
  totalRow,
  minWidth = 1400,
  emptyMessage = "No rows match the current filters.",
  label,
}: DataTableProps<T>) {
  const [sort, setSort] = useState<DefaultSort>(defaultSort);

  const sorted = useMemo(() => {
    const column = columns.find((c) => c.id === sort.columnId);
    if (!column?.sortValue) return rows;
    return sortRows(rows, column.sortValue, sort.direction);
  }, [rows, columns, sort]);

  const totalWidth = columns.reduce((s, c) => s + c.width, 0);

  const onSort = (column: Column<T>) => {
    if (!column.sortValue) return;
    setSort((prev) => {
      if (prev.columnId === column.id) {
        return { columnId: column.id, direction: prev.direction === "asc" ? "desc" : "asc" };
      }
      return { columnId: column.id, direction: column.align === "left" || !column.align ? "asc" : "desc" };
    });
  };

  return (
    <div className="wd-tablecard">
      <table className="wd-table" style={{ minWidth }} aria-label={label}>
        <colgroup>
          {columns.map((c) => (
            <col key={c.id} style={{ width: `${(c.width / totalWidth) * 100}%` }} />
          ))}
        </colgroup>
        <thead>
          <tr>
            {columns.map((c) => {
              const active = !!c.sortValue && sort.columnId === c.id;
              const ariaSort = active ? (sort.direction === "asc" ? "ascending" : "descending") : c.sortValue ? "none" : undefined;
              return (
                <th
                  key={c.id}
                  scope="col"
                  className={`is-${c.align ?? "left"}${c.sortValue ? " is-sortable" : ""}${active ? " is-sorted" : ""}`}
                  aria-sort={ariaSort}
                  data-sort={c.sortValue ? (active ? sort.direction : "idle") : undefined}
                  tabIndex={c.sortValue ? 0 : undefined}
                  title={c.sortValue ? `Sort by ${c.headerLabel} (click again to reverse)` : undefined}
                  onClick={() => onSort(c)}
                  onKeyDown={(e) => {
                    if (c.sortValue && (e.key === "Enter" || e.key === " ")) {
                      e.preventDefault();
                      onSort(c);
                    }
                  }}
                >
                  {c.header}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.length === 0 && (
            <tr>
              <td colSpan={columns.length} className="wd-table__empty">
                {emptyMessage}
              </td>
            </tr>
          )}
          {sorted.map((row) => (
            <tr key={getRowKey(row)}>
              {columns.map((c) => (
                <td key={c.id} className={`is-${c.align ?? "left"}`}>
                  {c.cell(row)}
                </td>
              ))}
            </tr>
          ))}
          {totalRow && (
            <tr className="is-total">
              {columns.map((c) => (
                <td key={c.id} className={`is-${c.align ?? "left"}`}>
                  {c.cell(totalRow)}
                </td>
              ))}
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
