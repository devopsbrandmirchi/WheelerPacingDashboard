import type { Metadata } from "next";
import { OverviewDashboard } from "@/components/overview/OverviewDashboard";
import { loadBudgetSnapshot } from "@/modules/budgetSheet/snapshot";

export const metadata: Metadata = {
  title: "Overview - Wheeler Search Pacing Dashboard",
  description: "Overview of accounts, budgets and pacing for the Wheeler Search Pacing Dashboard (fixture data).",
};

/**
 * Overview page. The Overview tab renders the local reference fixture; only the Manager Rollup tab needs the snapshot,
 * which is read at build time from the git-ignored file written by `npm run import:budget` (null when absent).
 */
export default function OverviewPage() {
  return <OverviewDashboard snapshot={loadBudgetSnapshot()} />;
}
