import { Suspense } from "react";
import { PacingDashboard } from "@/components/dashboard/PacingDashboard";
import { verifySession } from "@/server/auth/dal";

async function PacingView() {
  await verifySession();
  return <PacingDashboard />;
}

export default function PacingPage() {
  return (
    <Suspense fallback={null}>
      <PacingView />
    </Suspense>
  );
}
