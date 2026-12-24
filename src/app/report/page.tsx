import type { Metadata } from "next";
import { Suspense } from "react";
import { ReportDashboard } from "@/components/report/ReportDashboard";
import { verifySession } from "@/server/auth/dal";

export const metadata: Metadata = {
  title: "Report - Wheeler Search Pacing Dashboard",
  description: "No-Budget Report for the Wheeler Search Pacing Dashboard (fixture data).",
};

async function ReportView() {
  await verifySession();
  return <ReportDashboard />;
}

export default function ReportPage() {
  return (
    <Suspense fallback={null}>
      <ReportView />
    </Suspense>
  );
}
