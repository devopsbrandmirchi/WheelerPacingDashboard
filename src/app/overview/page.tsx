import type { Metadata } from "next";
import { OverviewDashboard } from "@/components/overview/OverviewDashboard";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { loadBudgetSnapshot } from "@/modules/budgetSheet/snapshot";

export const metadata: Metadata = {
  title: "Overview - Wheeler Search Pacing Dashboard",
  description: "Overview of the All Dealers Pacing Sheets master workbook (accounts, managers and budgets).",
};

/** Read-only Overview page. The snapshot is read at build time from the git-ignored file written by `npm run import:budget`. */
export default function OverviewPage() {
  const snapshot = loadBudgetSnapshot();

  if (!snapshot) {
    return (
      <div className="wd-app">
        <DashboardHeader subtitle="Budget plan · no snapshot found" activeNav="Overview" />
        <main className="wd-main">
          <h2 className="wd-section__title wd-section__title--lg">No budget snapshot found</h2>
          <p className="wd-explain">
            The Overview page reads a JSON snapshot generated from the master workbook. Create it with{" "}
            <code>npm run import:budget -- &quot;C:\path\to\All Dealers Pacing Sheets - Master.xlsx&quot;</code>, then rebuild or restart
            the app. The snapshot is git-ignored because it contains real dealer data.
          </p>
        </main>
      </div>
    );
  }

  return <OverviewDashboard snapshot={snapshot} />;
}
