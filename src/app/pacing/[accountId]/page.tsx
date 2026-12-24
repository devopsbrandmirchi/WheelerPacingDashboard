import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PacingDashboard } from "@/components/dashboard/PacingDashboard";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { ACCOUNTS, ACCOUNTS_BY_ID } from "@/modules/pacing/fixtures";
import { verifySession } from "@/server/auth/dal";

/** Prerender one inner page per account. */
export function generateStaticParams() {
  return ACCOUNTS.map((a) => ({ accountId: a.id }));
}

export async function generateMetadata({ params }: PageProps<"/pacing/[accountId]">): Promise<Metadata> {
  await verifySession();
  const { accountId } = await params;
  return { title: `${ACCOUNTS_BY_ID.get(accountId)?.name ?? "Account"} - Pacing - Wheeler Search Pacing Dashboard` };
}

/** Reads the URL param inside its own Suspense boundary so the shared App Shell does not depend on a single account. */
async function AccountView({ params }: { params: Promise<{ accountId: string }> }) {
  await verifySession();
  const { accountId } = await params;
  if (!ACCOUNTS_BY_ID.has(accountId)) notFound();
  return <PacingDashboard accountId={accountId} />;
}

/** Account inner page: the Pacing views (Pacing / By Category / By Location / By Campaign) scoped to one account. */
export default function PacingAccountPage({ params }: PageProps<"/pacing/[accountId]">) {
  return (
    <Suspense
      fallback={
        <div className="wd-app">
          <DashboardHeader subtitle="Loading account…" />
        </div>
      }
    >
      <AccountView params={params} />
    </Suspense>
  );
}
