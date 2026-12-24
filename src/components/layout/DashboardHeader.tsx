"use client";

import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { logoutAction } from "@/app/login/actions";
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
  /** Highlighted main-navigation section (defaults to Pacing). `null` highlights none. */
  activeNav?: "Overview" | "Pacing" | "Report" | null;
  /**
   * `overview` is the two-row header of the Overview reference: the four main-navigation buttons stay on the right of the
   * title row and the Budget Sheet / Keyword Audit Dashboard buttons sit on a second row. `report` is the same layout
   * with the slightly taller spacing measured in the Report reference. The default is the approved Pacing header
   * (Budget Sheet in the navigation row), which is not changed.
   */
  variant?: "default" | "overview" | "report";
}

/** Sticky dark-navy header: logo + title/subtitle on the left, main navigation on the right. */
export function DashboardHeader({ subtitle, activeNav, variant = "default" }: DashboardHeaderProps) {
  const brand = (
    <div className="wd-header__brand">
      <WheelerLogo />
      <div className="wd-header__titles">
        <h1 className="wd-header__title">{DASHBOARD_TITLE}</h1>
        <p className="wd-header__subtitle">{subtitle}</p>
      </div>
    </div>
  );

  const accountActions = (
    <>
      <Link href="/profile" className="wd-signout wd-profilelink">
        Profile
      </Link>
      <form action={logoutAction}>
        <button type="submit" className="wd-signout">
          Sign out
        </button>
      </form>
    </>
  );

  if (variant === "overview" || variant === "report") {
    return (
      <header className={`wd-header wd-header--overview${variant === "report" ? " wd-header--report" : ""}`}>
        <div className="wd-header__row">
          {brand}
          <div className="wd-header__nav">
            <MainNavigation active={activeNav} showSheetButton={false} />
            {accountActions}
          </div>
        </div>
        <div className="wd-header__links" role="group" aria-label="External dashboards">
          {/* Visual placeholders like the Budget Sheet button on the Pacing page: no external URLs exist yet. */}
          <button type="button" className="wd-linkbtn" title="Budget Sheet integration is out of scope for this phase">
            Budget Sheet
            <ArrowUpRight size={12} strokeWidth={2.5} aria-hidden />
          </button>
          <button type="button" className="wd-linkbtn" title="Keyword Audit Dashboard is not linked in this phase">
            Keyword Audit Dashboard
            <ArrowUpRight size={12} strokeWidth={2.5} aria-hidden />
          </button>
        </div>
      </header>
    );
  }

  return (
    <header className="wd-header">
      {brand}
      <div className="wd-header__nav">
        <MainNavigation active={activeNav} />
        {accountActions}
      </div>
    </header>
  );
}
