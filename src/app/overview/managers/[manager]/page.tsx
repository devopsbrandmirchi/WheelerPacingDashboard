import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { ManagerPage } from "@/components/overview/ManagerPage";
import { loadBudgetSnapshot } from "@/modules/budgetSheet/snapshot";
import { dealersOfManager, managerOf, managerSlug, uniqueSorted } from "@/modules/budgetSheet/summaries";

/** Prerender one inner page per manager in the snapshot. */
export function generateStaticParams() {
  const snapshot = loadBudgetSnapshot();
  // Cache Components requires at least one param; without a snapshot a placeholder renders the "not found" page.
  return snapshot
    ? uniqueSorted(snapshot.dealers.map(managerOf)).map((m) => ({ manager: managerSlug(m) }))
    : [{ manager: "__no-snapshot__" }];
}

export async function generateMetadata({ params }: PageProps<"/overview/managers/[manager]">): Promise<Metadata> {
  const { manager } = await params;
  const dealers = dealersOfManager(loadBudgetSnapshot()?.dealers ?? [], manager);
  return { title: `${dealers[0] ? managerOf(dealers[0]) : "Manager"} - Overview - Wheeler Search Pacing Dashboard` };
}

/** Reads the URL param inside its own Suspense boundary so the shared App Shell does not depend on a single manager. */
async function ManagerView({ params }: { params: Promise<{ manager: string }> }) {
  const { manager } = await params;
  const snapshot = loadBudgetSnapshot();
  const dealers = snapshot ? dealersOfManager(snapshot.dealers, manager) : [];
  if (!snapshot || dealers.length === 0) notFound();
  return <ManagerPage manager={managerOf(dealers[0])} dealers={dealers} source={snapshot.meta.source} />;
}

/** Read-only inner page for one manager: that manager's accounts and budgets from the master workbook. */
export default function ManagerInnerPage({ params }: PageProps<"/overview/managers/[manager]">) {
  return (
    <Suspense
      fallback={
        <div className="wd-app">
          <DashboardHeader subtitle="Loading manager…" activeNav="Overview" />
        </div>
      }
    >
      <ManagerView params={params} />
    </Suspense>
  );
}
