import type { NoBudgetCampaign, NoBudgetGroup } from "../types";

/**
 * No-Budget Report fixture (69 campaigns in 21 accounts), transcribed from the reference screenshots where they show
 * rows and completed with synthetic rows elsewhere so the report totals the 69 shown in the heading.
 *
 * - Bama RV, Beaver Coach Sales, Broadway Greenville, Chesaco RV, FIFE RV CENTER, Honda HFX, SB- McKibben Powersports
 *   Sebring, The RV Store, Tipton Motorsports and Youngblood RV (and the tail of the Valley Forge group) are as visible
 *   in the screenshots; Topper's RV only shows its heading, so its two rows are synthetic.
 * - The other accounts are not visible in any screenshot: their names (taken from the synthetic Pacing fixture style)
 *   and rows are placeholders. This fixture is replaced by real data in Phase 4.
 */
const row = (name: string, category: string | null, spend: number, sheetRow: number | null): NoBudgetCampaign => ({
  name,
  category,
  spend,
  sheetRow,
});

export const REFERENCE_NO_BUDGET: NoBudgetGroup[] = [
  {
    account: "Bama RV",
    manager: "Kavita",
    campaigns: [row("WA | VLA Ads | Dothan", "Uncategorized", 1123, null), row("WA | VLA | Opelika | New", "Uncategorized", 61, null)],
  },
  {
    account: "Beaver Coach Sales",
    manager: "Kavita",
    campaigns: [
      row("WA | Search | Dynamic_Used_Vin | All Location", "Uncategorized", 312, null),
      row("WA | Search | Aged Inventory Campaign | All Location", "Uncategorized", 8, null),
      row("Manufacturer Others", "Make/Manufacturer", 7, 33),
    ],
  },
  {
    account: "Broadway Greenville",
    manager: "Shalini",
    campaigns: [row("WA | Search | Make | Sea-Doo | Greenville", "Make/Manufacturer", 89, 9)],
  },
  {
    account: "Chesaco RV",
    manager: "Kavita",
    campaigns: [row("WA | Search | Winterization Service | Frederick Chesaco", "Service/Parts", 19, 70)],
  },
  {
    account: "FIFE RV CENTER",
    manager: "Shalini",
    campaigns: [row("WA | PMAX | Generic | Competitor Website | Fife", "Uncategorized", 9, null)],
  },
  {
    account: "Honda HFX",
    manager: "Kavita",
    campaigns: [row("WA | Generic | P.Max", "Uncategorized", 0, null)],
  },
  // --- accounts not visible in any screenshot (synthetic placeholders) ---
  {
    account: "Iron Horse RV Superstore",
    manager: "Kavita",
    campaigns: [row("WA | Search | Brand | Iron Horse", "Brand", 412, 14), row("WA | PMAX | Generic | Iron Horse", "Performance Max", 96, 18)],
  },
  {
    account: "Lakeside RV Center",
    manager: "Shalini",
    campaigns: [
      row("WA | Search | RV_Dealer | Lakeside", "Dealer/Generic", 780, 15),
      row("WA | Search | Manufacturer | Lakeside | Helper", "Make/Manufacturer", 255, 17),
      row("WA | Search | Generic_Used | Lakeside", "Uncategorized", 131, null),
      row("WA | VLA | Lakeside", "Uncategorized", 22, null),
    ],
  },
  {
    account: "Lone Star RV Sales",
    manager: "Kavita",
    campaigns: [
      row("WA | Search | Brand | Lone Star", "Brand", 530, 12),
      row("WA | search | Type_New | Lone Star", "Type New", 204, 13),
      row("WA | PMAX | Generic | Lone Star", "Performance Max", 77, 19),
    ],
  },
  {
    account: "Mountain View Motorsports",
    manager: "Shreya",
    campaigns: [
      row("WA | Search | Brand | Mountain View", "Brand", 640, 11),
      row("WA | Search | Manufacturer | Honda | Mountain View", "Make/Manufacturer", 318, 16),
      row("WA | Search | Generic | Mountain View", "Uncategorized", 140, null),
      row("WA | VLA | Mountain View", "Performance Max", 61, 20),
      row("WA | Search | Service | Mountain View", "Service/Parts", 12, 21),
    ],
  },
  {
    account: "Prairie RV Sales",
    manager: "Sreyashi",
    campaigns: [
      row("WA | Search | RV_Dealer | Prairie", "Dealer/Generic", 392, 15),
      row("WA | Search | Type_Used | Prairie", "Type Used", 188, 14),
      row("WA | PMAX | Generic | Prairie", "Uncategorized", 35, null),
    ],
  },
  {
    account: "Red Rock RV Sales",
    manager: "Kavita",
    campaigns: [
      row("WA | Search | Brand | Red Rock", "Brand", 705, 16),
      row("WA | Search | Manufacturer | Keystone | Red Rock", "Make/Manufacturer", 260, 18),
      row("WA | Search | Generic | Red Rock", "Uncategorized", 44, null),
      row("WA | Search | Manufacturer | Forest River New | Dec 26", "Uncategorized", 18, null),
    ],
  },
  {
    account: "SB- McKibben Powersports Sebring",
    manager: "Sreyashi",
    campaigns: [row("WA | Search | Generic_Used", "Generic Used", 239, 19)],
  },
  {
    account: "The RV Store",
    manager: "Kavita",
    campaigns: [
      row("ACM : RVLA", "Performance Max", 2623, 12),
      row("WA | search | Type_Others | Helper", "Type New", 466, 15),
      row("WA | Search | RV_Dealer | Helper", "Dealer/Generic", 435, 17),
      row("WA | Search | Manufacturer | Forest River RV | Helper", "Make/Manufacturer", 368, 18),
      row("WA | Search | Generic _Used | Helper", "Type Used", 353, 14),
      row("WA | search | Type_Travel Trailer | Helper", "Type New", 234, 13),
      row("WA | search | Brand | Helper", "Brand", 119, 16),
      row("WA | PMAX | Generic | Helper", "Performance Max", 114, 19),
    ],
  },
  {
    account: "Tipton Motorsports",
    manager: "Shreya",
    campaigns: [row("WA | Performance Max | Honda", "Performance Max", 108, 19)],
  },
  {
    account: "Topper's RV",
    manager: "Kavita",
    campaigns: [row("WA | Search | Brand | Topper's", "Brand", 140, 14), row("WA | Search | Generic | Topper's", "Uncategorized", 35, null)],
  },
  {
    account: "Twin Lakes Marine",
    manager: "Ishika",
    campaigns: [
      row("WA | Search | Brand | Twin Lakes Marine", "Brand", 276, 12),
      row("WA | Search | Manufacturer | Twin Lakes Marine", "Make/Manufacturer", 98, 15),
      row("WA | VLA | Twin Lakes Marine", "Uncategorized", 30, null),
    ],
  },
  {
    account: "Twin Lakes RV Center",
    manager: "Kavita",
    campaigns: [
      row("WA | Search | RV_Dealer | Twin Lakes", "Dealer/Generic", 520, 15),
      row("WA | Search | Brand | Twin Lakes", "Brand", 310, 14),
      row("WA | PMAX | Generic | Twin Lakes", "Performance Max", 85, 19),
      row("WA | Search | Generic | Twin Lakes", "Uncategorized", 16, null),
    ],
  },
  {
    account: "Upstate Powersports",
    manager: "Shalini",
    campaigns: [
      row("WA | Search | Brand | Upstate", "Brand", 604, 13),
      row("WA | Search | Manufacturer | Yamaha | Upstate", "Make/Manufacturer", 211, 16),
      row("WA | Search | Generic | Upstate", "Uncategorized", 52, null),
      row("WA | VLA | Upstate", "Uncategorized", 9, null),
    ],
  },
  {
    account: "Valley Forge Trailer World",
    manager: "Kavita",
    campaigns: [
      row("WA | Search | RV_Dealer | Knoxville", "Dealer/Generic", 225, 15),
      row("WA | VLA | knoxville tn", "Performance Max", 159, 24),
      row("WA | Search | Knoxville | Manufacturer | Opus", "Make/Manufacturer", 96, 13),
      row("WA | PMAX | Generic | Knoxville", "Performance Max", 68, 18),
      row("WA | Search | Knoxville | Manufacturer | Imperial Outdoors", "Make/Manufacturer", 67, 21),
      row("WA | Search | Knoxville | Manufacturer | Bean Trailer", "Make/Manufacturer", 62, 22),
      row("WA | Search | United States | Manufacturer | Xpedition Trailers", "Make/Manufacturer", 44, 17),
      row("WA | Search | United States | Manufacturer | Lifestyle Campers", "Make/Manufacturer", 42, 16),
      row("WA | Search | Knoxville | Manufacturer | BRS off-road | Jul 25", "Make/Manufacturer", 34, 19),
      row("WA | Search | Knoxville | Manufacturer | ARB Earth Camper", "Make/Manufacturer", 27, 20),
      row("WA | Search | Brand | Knoxville", "Brand", 15, 14),
    ],
  },
  {
    account: "Youngblood RV",
    manager: "Kavita",
    campaigns: [
      row("WA | Search | Manufacturer | Jayco RV", "Uncategorized", 54, null),
      row("WA | Search | Generic | Used", null, 54, null),
      row("WA | Search | Manufacturer | KZ RV", "Uncategorized", 26, null),
      row("WA | Search | Manufacturer | Forest River RV", "Uncategorized", 2, null),
      row("WA | Search | Manufacturer | Keystone RV", "Uncategorized", 2, null),
    ],
  },
];
