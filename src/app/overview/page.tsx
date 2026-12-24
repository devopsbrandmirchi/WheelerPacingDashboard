import type { Metadata } from "next";
import { Suspense } from "react";
import { OverviewDashboard } from "@/components/overview/OverviewDashboard";
import { loadBudgetSnapshot } from "@/modules/budgetSheet/snapshot";
import { verifySession } from "@/server/auth/dal";

export const metadata: Metadata = {
  title: "Overview - Wheeler Search Pacing Dashboard",
  description: "Overview of accounts, budgets and pacing for the Wheeler Search Pacing Dashboard (fixture data).",
};

async function OverviewView() {
  await verifySession();
  return <OverviewDashboard snapshot={loadBudgetSnapshot()} />;
}

/** Overview page. Snapshot is read at request time after login; it is never prerendered into a public build. */
export default function OverviewPage() {
  return (
    <Suspense fallback={null}>
      <OverviewView />
    </Suspense>
  );
}
