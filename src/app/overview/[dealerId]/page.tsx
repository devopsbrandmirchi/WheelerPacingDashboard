import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { AccountCampaigns } from "@/components/overview/AccountCampaigns";
import { loadBudgetSnapshot } from "@/modules/budgetSheet/snapshot";
import { verifySession } from "@/server/auth/dal";

/** Cache Components requires at least one param. Real dealer ids are resolved at request time after login. */
export function generateStaticParams() {
  return [{ dealerId: "__placeholder__" }];
}

export async function generateMetadata({ params }: PageProps<"/overview/[dealerId]">): Promise<Metadata> {
  await verifySession();
  const { dealerId } = await params;
  const dealer = loadBudgetSnapshot()?.dealers.find((d) => d.id === dealerId);
  return { title: `${dealer?.name ?? "Account"} - Overview - Wheeler Search Pacing Dashboard` };
}

async function DealerView({ params }: { params: Promise<{ dealerId: string }> }) {
  await verifySession();
  const { dealerId } = await params;
  const snapshot = loadBudgetSnapshot();
  const dealer = snapshot?.dealers.find((d) => d.id === dealerId);
  if (!snapshot || !dealer) notFound();
  return <AccountCampaigns dealer={dealer} source={snapshot.meta.source} />;
}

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
