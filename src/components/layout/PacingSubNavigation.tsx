import { X } from "lucide-react";
import Link from "next/link";
import { SUB_TABS } from "@/modules/pacing/configuration";
import type { PacingSubTab } from "@/modules/pacing/types";

interface PacingSubNavigationProps {
  active: PacingSubTab;
  onChange: (tab: PacingSubTab) => void;
  /** Account inner page only: shows the account name before the tabs and a "Clear account filter" link after them. */
  accountName?: string;
}

/** Secondary tabs below the header: Pacing / By Category / By Location / By Campaign. */
export function PacingSubNavigation({ active, onChange, accountName }: PacingSubNavigationProps) {
  return (
    <div className="wd-subnav" role="tablist" aria-label="Pacing views">
      {accountName && <span className="wd-subnav__label">{accountName}</span>}
      {SUB_TABS.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={tab.id === active}
          className="wd-subnav__tab"
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
      {accountName && (
        <Link href="/pacing" className="wd-subnav__tab wd-subnav__tab--link">
          <X size={12} strokeWidth={2.4} aria-hidden />
          Clear account filter
        </Link>
      )}
    </div>
  );
}
