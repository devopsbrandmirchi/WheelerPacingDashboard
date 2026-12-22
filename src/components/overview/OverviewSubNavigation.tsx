export type OverviewView = "overview" | "rollup";

const VIEWS: { id: OverviewView; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "rollup", label: "Manager Rollup" },
];

interface OverviewSubNavigationProps {
  active: OverviewView;
  onChange: (view: OverviewView) => void;
}

/** Secondary tabs below the header: Overview / Manager Rollup (same tab styling as the Pacing sub navigation). */
export function OverviewSubNavigation({ active, onChange }: OverviewSubNavigationProps) {
  return (
    <div className="wd-subnav" role="tablist" aria-label="Overview views">
      {VIEWS.map((view) => (
        <button
          key={view.id}
          type="button"
          role="tab"
          aria-selected={view.id === active}
          className="wd-subnav__tab"
          onClick={() => onChange(view.id)}
        >
          {view.label}
        </button>
      ))}
    </div>
  );
}
