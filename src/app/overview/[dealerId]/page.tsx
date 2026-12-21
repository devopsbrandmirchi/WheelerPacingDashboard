import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { AccountCampaigns } from "@/components/overview/AccountCampaigns";
import { loadBudgetSnapshot } from "@/modules/budgetSheet/snapshot";

/** Prerender one inner page per dealer in the snapshot. */
export function generateStaticParams() {
  const snapshot = loadBudgetSnapshot();
  // Cache Components requires at least one param; without a snapshot a placeholder renders the "not found" page.
  return snapshot ? snapshot.dealers.map((d) => ({ dealerId: d.id })) : [{ dealerId: "__no-snapshot__" }];
}

export async function generateMetadata({ params }: PageProps<"/overview/[dealerId]">): Promise<Metadata> {
  const { dealerId } = await params;
  const dealer = loadBudgetSnapshot()?.dealers.find((d) => d.id === dealerId);
  return { title: `${dealer?.name ?? "Account"} - Overview - Wheeler Search Pacing Dashboard` };
}

/** Reads the URL param inside its own Suspense boundary so the shared App Shell does not depend on a single dealer. */
async function DealerView({ params }: { params: Promise<{ dealerId: string }> }) {
  const { dealerId } = await params;
  const snapshot = loadBudgetSnapshot();
  const dealer = snapshot?.dealers.find((d) => d.id === dealerId);
  if (!snapshot || !dealer) notFound();
  return <AccountCampaigns dealer={dealer} source={snapshot.meta.source} />;
}

/** Read-only inner page for one account: its campaign budget allocation from the master workbook. */
export default function AccountPage({ params }: PageProps<"/overview/[dealerId]">) {
  return (
    <Suspense
      fallback={
        <div className="wd-app">
          <DashboardHeader subtitle="Loading account…" activeNav="Overview" />
        </div>
      }
    >
      <DealerView params={params} />
    </Suspense>
  );
}
