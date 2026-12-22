import type { OverviewFixture } from "../types";

/**
 * Overview fixture data transcribed from the Overview reference screenshots (captured 2026-12-22).
 * It is STATIC SAMPLE DATA, not live data: it only exists so the page can be built and verified visually before the
 * Supabase integration (Phase 4). Only aggregate figures are stored; no dealer names or credentials.
 *
 * Consistency of the figures (asserted in tests/overview-model.spec.ts): the per-manager entries add up to 104 active
 * accounts and $3,97,810, which also equals the budget total shown on the Pacing page.
 */
export const REFERENCE_OVERVIEW: OverviewFixture = {
  referencePeriod: {
    current: { start: "2026-12-01", end: "2026-12-21" },
    compare: { start: "2026-11-01", end: "2026-11-30" },
  },
  inactiveAccounts: 8,
  accessErrorAccounts: 0,
  activeWithBudget: 104,
  currentSpend: 235668,
  compareSpend: 380945,
  pacingSnapshot: { onPace: 57, watch: 40, offPace: 7 },
  categories: ["RV", "Powersports", "Auto", "Motorcycle", "Boats", "Service", "Apartment"],
  entries: [
    { manager: "Shalini", category: "RV", accounts: 10, budget: 97200 },
    { manager: "Shalini", category: "Auto", accounts: 4, budget: 17500 },
    { manager: "Shalini", category: "Powersports", accounts: 4, budget: 12250 },

    { manager: "Kavita", category: "RV", accounts: 16, budget: 64961 },
    { manager: "Kavita", category: "Powersports", accounts: 11, budget: 25500 },
    { manager: "Kavita", category: "Motorcycle", accounts: 2, budget: 5500 },
    { manager: "Kavita", category: "Auto", accounts: 2, budget: 4850 },
    { manager: "Kavita", category: "Boats", accounts: 1, budget: 2500 },

    { manager: "Sreyashi", category: "RV", accounts: 8, budget: 34975 },
    { manager: "Sreyashi", category: "Auto", accounts: 4, budget: 26000 },
    { manager: "Sreyashi", category: "Powersports", accounts: 12, budget: 25350 },
    { manager: "Sreyashi", category: "Boats", accounts: 2, budget: 3375 },

    { manager: "Ishika", category: "RV", accounts: 3, budget: 15300 },
    { manager: "Ishika", category: "Motorcycle", accounts: 4, budget: 10000 },
    { manager: "Ishika", category: "Powersports", accounts: 3, budget: 6700 },
    { manager: "Ishika", category: "Service", accounts: 1, budget: 1675 },

    { manager: "Shreya", category: "Powersports", accounts: 8, budget: 17949 },
    { manager: "Shreya", category: "Motorcycle", accounts: 3, budget: 10900 },
    { manager: "Shreya", category: "RV", accounts: 1, budget: 3150 },

    { manager: "Shweta", category: "RV", accounts: 1, budget: 2875 },
    { manager: "Shweta", category: "Powersports", accounts: 1, budget: 2700 },

    { manager: "Sunidhi", category: "RV", accounts: 1, budget: 4200 },

    { manager: "Nikita", category: "RV", accounts: 1, budget: 2000 },
    { manager: "Nikita", category: "Apartment", accounts: 1, budget: 400 },
  ],
};
