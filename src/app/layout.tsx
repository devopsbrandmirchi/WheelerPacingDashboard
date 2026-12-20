import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Wheeler Search Pacing Dashboard",
  description: "Wheeler Search Pacing Dashboard - Pacing module (Phase 1, fixture data)",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="wd-body">{children}</body>
    </html>
  );
}
