import { DASHBOARD_TITLE } from "@/modules/pacing/configuration";
import { MainNavigation } from "./MainNavigation";

function WheelerLogo() {
  return (
    <div className="wd-logo" role="img" aria-label="Wheeler">
      <span className="wd-logo__word">
        <span>wh</span>eeler.
      </span>
      <span className="wd-logo__tag">The Single Source for Marketing</span>
    </div>
  );
}

interface DashboardHeaderProps {
  /** Pre-formatted subtitle line (periods, campaign types, generated date). */
  subtitle: string;
  /** Highlighted main-navigation section (defaults to Pacing). */
  activeNav?: "Overview" | "Pacing";
}

/** Sticky dark-navy header: logo + title/subtitle on the left, main navigation on the right. */
export function DashboardHeader({ subtitle, activeNav }: DashboardHeaderProps) {
  return (
    <header className="wd-header">
      <div className="wd-header__brand">
        <WheelerLogo />
        <div className="wd-header__titles">
          <h1 className="wd-header__title">{DASHBOARD_TITLE}</h1>
          <p className="wd-header__subtitle">{subtitle}</p>
        </div>
      </div>
      <MainNavigation active={activeNav} />
    </header>
  );
}
