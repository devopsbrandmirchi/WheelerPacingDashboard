import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { ManagerPage } from "@/components/overview/ManagerPage";
import { loadBudgetSnapshot } from "@/modules/budgetSheet/snapshot";
import { dealersOfManager, managerOf } from "@/modules/budgetSheet/summaries";
import { verifySession } from "@/server/auth/dal";

/** Cache Components requires at least one param. Real manager slugs are resolved at request time after login. */
export function generateStaticParams() {
  return [{ manager: "__placeholder__" }];
}

export async function generateMetadata({ params }: PageProps<"/overview/managers/[manager]">): Promise<Metadata> {
  await verifySession();
  const { manager } = await params;
  const dealers = dealersOfManager(loadBudgetSnapshot()?.dealers ?? [], manager);
  return { title: `${dealers[0] ? managerOf(dealers[0]) : "Manager"} - Overview - Wheeler Search Pacing Dashboard` };
}

async function ManagerView({ params }: { params: Promise<{ manager: string }> }) {
  await verifySession();
  const { manager } = await params;
  const snapshot = loadBudgetSnapshot();
  const dealers = snapshot ? dealersOfManager(snapshot.dealers, manager) : [];
  if (!snapshot || dealers.length === 0) notFound();
  return <ManagerPage manager={managerOf(dealers[0])} dealers={dealers} source={snapshot.meta.source} />;
}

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
