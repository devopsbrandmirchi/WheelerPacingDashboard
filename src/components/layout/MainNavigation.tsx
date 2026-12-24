"use client";

import { ArrowUpRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { MAIN_NAV_ITEMS } from "@/modules/pacing/configuration";

type NavSection = "Overview" | "Pacing" | "Report";

const ROUTES: Record<NavSection, string> = { Overview: "/overview", Pacing: "/pacing", Report: "/report" };

interface MainNavigationProps {
  /** Which real section is open. Defaults to the Pacing page. `null` means none of the main sections. */
  active?: NavSection | null;
  /** The Pacing header keeps the Budget Sheet button in this row; the Overview header moves it to a second row. */
  showSheetButton?: boolean;
}

/**
 * Main navigation. "Overview", "Pacing" and "Report" are real sections; Issues & Flags and the Budget Sheet button are
 * still visual placeholders (no routes exist for them yet).
 */
export function MainNavigation({ active = "Pacing", showSheetButton = true }: MainNavigationProps) {
  const router = useRouter();
  return (
    <nav className="wd-mainnav" aria-label="Main">
      {MAIN_NAV_ITEMS.map((item) => {
        const real = item === "Overview" || item === "Pacing" || item === "Report";
        return (
          <button
            key={item}
            type="button"
            className="wd-mainnav__btn"
            aria-current={item === active ? "page" : undefined}
            title={real ? undefined : "Not available in this phase"}
            onClick={real && item !== active ? () => router.push(ROUTES[item]) : undefined}
          >
            {item}
          </button>
        );
      })}
      {showSheetButton && (
        <button type="button" className="wd-mainnav__btn wd-mainnav__btn--sheet" title="Budget Sheet integration is out of scope for this phase">
          Budget Sheet
          <ArrowUpRight size={12} strokeWidth={2.5} aria-hidden />
        </button>
      )}
    </nav>
  );
}
