import { ACCOUNTS } from "@/modules/pacing/fixtures";

/**
 * Accounts listed in the "Estimated data" note. Uses the (synthetic) Pacing fixture account names, alphabetically,
 * so no real dealer names are stored in the repository.
 */
export const ESTIMATED_DATA_ACCOUNT_NAMES: string[] = ACCOUNTS.map((a) => a.name).sort((a, b) =>
  a.localeCompare(b, "en", { sensitivity: "base" }),
);
