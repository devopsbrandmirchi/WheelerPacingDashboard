import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Wheeler Search Pacing Dashboard",
  description: "Wheeler Search Pacing Dashboard - Pacing module (Phase 1, fixture data)",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Browser extensions (e.g. QuillBot adds `data-qb-installed`) add attributes to <html>/<body> before React hydrates;
    // suppressHydrationWarning silences only that attribute mismatch on these two elements (not for their children).
    <html lang="en" suppressHydrationWarning>
      <body className="wd-body" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
