import Link from "next/link";
import type { ReactNode } from "react";
import type { Column } from "@/components/tables/DataTable";
import { managerSlug } from "@/modules/budgetSheet/summaries";

/** Shared cell helpers for the Overview page tables (same classes as the Pacing tables). */

export const Dash = () => <span className="wd-dash">&mdash;</span>;

/** Manager name that opens the manager's inner page. Total rows ("TOTAL"/"Total") are plain text. */
export function ManagerLink({ name, strong = false }: { name: string; strong?: boolean }) {
  if (name.toLowerCase() === "total") return strong ? <strong className="wd-name">{name}</strong> : <span className="wd-name">{name}</span>;
  const link = (
    <Link className="wd-link wd-name" href={`/overview/managers/${managerSlug(name)}`}>
      {name}
    </Link>
  );
  return strong ? <strong>{link}</strong> : link;
}

/** Only http(s) links from the sheet are rendered as anchors. */
export function safeHttpUrl(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

export function textColumn<T>(
  id: string,
  header: string,
  width: number,
  value: (row: T) => string | null | undefined,
  options: { wrap?: boolean; align?: "left" | "right" | "center" } = {},
): Column<T> {
  return {
    id,
    headerLabel: header,
    header,
    width,
    align: options.align ?? "left",
    sortValue: (r) => value(r) ?? "",
    cell: (r) => {
      const v = value(r);
      if (v === null || v === undefined || v === "") return <Dash />;
      return <span className={options.wrap ? "wd-name wd-name--wrap" : "wd-name"}>{v}</span>;
    },
  };
}

export function numberColumn<T>(
  id: string,
  header: ReactNode,
  headerLabel: string,
  width: number,
  value: (row: T) => number | null,
  format: (v: number) => string,
  options: { zeroAsDash?: boolean } = {},
): Column<T> {
  return {
    id,
    headerLabel,
    header,
    width,
    align: "right",
    sortValue: (r) => value(r),
    cell: (r) => {
      const v = value(r);
      if (v === null || (options.zeroAsDash && v === 0)) return <Dash />;
      return <span className="wd-nowrap">{format(v)}</span>;
    },
  };
}
