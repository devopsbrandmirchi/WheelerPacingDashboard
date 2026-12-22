import { REPORT_TABS, type ReportTabId } from "@/modules/report/configuration";

interface ReportSubNavigationProps {
  active: ReportTabId;
  onChange: (tab: ReportTabId) => void;
}

/** Secondary tabs below the header on the Report page (same tab styling as the Pacing and Overview sub navigation). */
export function ReportSubNavigation({ active, onChange }: ReportSubNavigationProps) {
  return (
    <div className="wd-subnav" role="tablist" aria-label="Report views">
      {REPORT_TABS.map((tab) => (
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
