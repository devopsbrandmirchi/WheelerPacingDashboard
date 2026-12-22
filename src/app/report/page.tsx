import type { Metadata } from "next";
import { ReportDashboard } from "@/components/report/ReportDashboard";

export const metadata: Metadata = {
  title: "Report - Wheeler Search Pacing Dashboard",
  description: "No-Budget Report for the Wheeler Search Pacing Dashboard (fixture data).",
};

/** Report page (fixture data in Phase 1). */
export default function ReportPage() {
  return <ReportDashboard />;
}
