import type { OverviewFixture } from "../types";

/**
 * Overview fixture data with made-up aggregate figures (TD-014). STATIC SAMPLE DATA, not live data.
 * Per-manager entries add up to 104 active accounts and $4,12,500.
 */
export const REFERENCE_OVERVIEW: OverviewFixture = {
  referencePeriod: {
    current: { start: "2026-12-01", end: "2026-12-21" },
    compare: { start: "2026-11-01", end: "2026-11-30" },
  },
  inactiveAccounts: 8,
  accessErrorAccounts: 0,
  activeWithBudget: 104,
  currentSpend: 198400,
  compareSpend: 301250,
  pacingSnapshot: { onPace: 50, watch: 40, offPace: 14 },
  categories: ["RV", "Powersports", "Auto", "Motorcycle", "Boats", "Service", "Apartment"],
  entries: [
    { manager: "Shalini", category: "RV", accounts: 10, budget: 98000 },
    { manager: "Shalini", category: "Auto", accounts: 4, budget: 18000 },
    { manager: "Shalini", category: "Powersports", accounts: 4, budget: 12500 },

    { manager: "Kavita", category: "RV", accounts: 16, budget: 78000 },
    { manager: "Kavita", category: "Powersports", accounts: 11, budget: 26000 },
    { manager: "Kavita", category: "Motorcycle", accounts: 2, budget: 6000 },
    { manager: "Kavita", category: "Auto", accounts: 2, budget: 5000 },
    { manager: "Kavita", category: "Boats", accounts: 1, budget: 2500 },

    { manager: "Sreyashi", category: "RV", accounts: 8, budget: 36000 },
    { manager: "Sreyashi", category: "Auto", accounts: 4, budget: 24000 },
    { manager: "Sreyashi", category: "Powersports", accounts: 12, budget: 25000 },
    { manager: "Sreyashi", category: "Boats", accounts: 2, budget: 3500 },

    { manager: "Ishika", category: "RV", accounts: 3, budget: 15000 },
    { manager: "Ishika", category: "Motorcycle", accounts: 4, budget: 10000 },
    { manager: "Ishika", category: "Powersports", accounts: 3, budget: 7000 },
    { manager: "Ishika", category: "Service", accounts: 1, budget: 2000 },

    { manager: "Shreya", category: "Powersports", accounts: 8, budget: 18000 },
    { manager: "Shreya", category: "Motorcycle", accounts: 3, budget: 11000 },
    { manager: "Shreya", category: "RV", accounts: 1, budget: 3000 },

    { manager: "Shweta", category: "RV", accounts: 1, budget: 3000 },
    { manager: "Shweta", category: "Powersports", accounts: 1, budget: 2500 },

    { manager: "Sunidhi", category: "RV", accounts: 1, budget: 4000 },

    { manager: "Nikita", category: "RV", accounts: 1, budget: 2000 },
    { manager: "Nikita", category: "Apartment", accounts: 1, budget: 500 },
  ],
};
