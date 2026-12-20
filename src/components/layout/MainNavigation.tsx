import { ArrowUpRight } from "lucide-react";
import { MAIN_NAV_ITEMS } from "@/modules/pacing/configuration";

/**
 * Main navigation. Phase 1: only "Pacing" is a real section; the other items are visual
 * placeholders (no routes / pages exist for them yet) and the Budget Sheet button is not wired up.
 */
export function MainNavigation() {
  return (
    <nav className="wd-mainnav" aria-label="Main">
      {MAIN_NAV_ITEMS.map((item) => (
        <button
          key={item}
          type="button"
          className="wd-mainnav__btn"
          aria-current={item === "Pacing" ? "page" : undefined}
          title={item === "Pacing" ? undefined : "Not available in this phase"}
        >
          {item}
        </button>
      ))}
      <button type="button" className="wd-mainnav__btn wd-mainnav__btn--sheet" title="Budget Sheet integration is out of scope for this phase">
        Budget Sheet
        <ArrowUpRight size={12} strokeWidth={2.5} aria-hidden />
      </button>
    </nav>
  );
}
