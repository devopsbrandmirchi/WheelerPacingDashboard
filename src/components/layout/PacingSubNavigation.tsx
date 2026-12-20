import { SUB_TABS } from "@/modules/pacing/configuration";
import type { PacingSubTab } from "@/modules/pacing/types";

interface PacingSubNavigationProps {
  active: PacingSubTab;
  onChange: (tab: PacingSubTab) => void;
}

/** Secondary tabs below the header: Pacing / By Category / By Location / By Campaign. */
export function PacingSubNavigation({ active, onChange }: PacingSubNavigationProps) {
  return (
    <div className="wd-subnav" role="tablist" aria-label="Pacing views">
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
    </div>
  );
}
