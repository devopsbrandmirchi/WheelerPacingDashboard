import type { NoBudgetCampaign, NoBudgetGroup } from "../types";

/**
 * No-Budget Report fixture (69 campaigns in 21 accounts). Made-up names and amounts (TD-014).
 * Group sizes and insertable counts stay the same so the report layout can be tested.
 */
const row = (name: string, category: string | null, spend: number, sheetRow: number | null): NoBudgetCampaign => ({
  name,
  category,
  spend,
  sheetRow,
});

export const REFERENCE_NO_BUDGET: NoBudgetGroup[] = [
  {
    account: "Sample Report 01",
    manager: "Kavita",
    campaigns: [row("Sample | VLA Ads | North", "Uncategorized", 940, null), row("Sample | VLA | East | New", "Uncategorized", 48, null)],
  },
  {
    account: "Sample Report 02",
    manager: "Kavita",
    campaigns: [
      row("Sample | Search | Dynamic_Used | All Location", "Uncategorized", 280, null),
      row("Sample | Search | Aged Inventory | All Location", "Uncategorized", 11, null),
      row("Sample Manufacturer Others", "Make/Manufacturer", 9, 33),
    ],
  },
  {
    account: "Sample Report 03",
    manager: "Shalini",
    campaigns: [row("Sample | Search | Make | Brand A", "Make/Manufacturer", 76, 9)],
  },
  {
    account: "Sample Report 04",
    manager: "Kavita",
    campaigns: [row("Sample | Search | Winter Service", "Service/Parts", 22, 70)],
  },
  {
    account: "Sample Report 05",
    manager: "Shalini",
    campaigns: [row("Sample | PMAX | Generic | Competitor", "Uncategorized", 14, null)],
  },
  {
    account: "Sample Report 06",
    manager: "Kavita",
    campaigns: [row("Sample | Generic | P.Max", "Uncategorized", 0, null)],
  },
  {
    account: "Sample Report 07",
    manager: "Kavita",
    campaigns: [row("Sample | Search | Brand | Seven", "Brand", 360, 14), row("Sample | PMAX | Generic | Seven", "Performance Max", 84, 18)],
  },
  {
    account: "Sample Report 08",
    manager: "Shalini",
    campaigns: [
      row("Sample | Search | Dealer | Eight", "Dealer/Generic", 640, 15),
      row("Sample | Search | Manufacturer | Eight", "Make/Manufacturer", 210, 17),
      row("Sample | Search | Generic_Used | Eight", "Uncategorized", 118, null),
      row("Sample | VLA | Eight", "Uncategorized", 19, null),
    ],
  },
  {
    account: "Sample Report 09",
    manager: "Kavita",
    campaigns: [
      row("Sample | Search | Brand | Nine", "Brand", 470, 12),
      row("Sample | search | Type_New | Nine", "Type New", 188, 13),
      row("Sample | PMAX | Generic | Nine", "Performance Max", 69, 19),
    ],
  },
  {
    account: "Sample Report 10",
    manager: "Shreya",
    campaigns: [
      row("Sample | Search | Brand | Ten", "Brand", 510, 11),
      row("Sample | Search | Manufacturer | Ten", "Make/Manufacturer", 274, 16),
      row("Sample | Search | Generic | Ten", "Uncategorized", 126, null),
      row("Sample | VLA | Ten", "Performance Max", 53, 20),
      row("Sample | Search | Service | Ten", "Service/Parts", 15, 21),
    ],
  },
  {
    account: "Sample Report 11",
    manager: "Sreyashi",
    campaigns: [
      row("Sample | Search | Dealer | Eleven", "Dealer/Generic", 330, 15),
      row("Sample | Search | Type_Used | Eleven", "Type Used", 162, 14),
      row("Sample | PMAX | Generic | Eleven", "Uncategorized", 29, null),
    ],
  },
  {
    account: "Sample Report 12",
    manager: "Kavita",
    campaigns: [
      row("Sample | Search | Brand | Twelve", "Brand", 590, 16),
      row("Sample | Search | Manufacturer | Twelve", "Make/Manufacturer", 225, 18),
      row("Sample | Search | Generic | Twelve", "Uncategorized", 37, null),
      row("Sample | Search | Manufacturer | New | Dec", "Uncategorized", 16, null),
    ],
  },
  {
    account: "Sample Report 13",
    manager: "Sreyashi",
    campaigns: [row("Sample | Search | Generic_Used", "Generic Used", 205, 19)],
  },
  {
    account: "Sample Report 14",
    manager: "Kavita",
    campaigns: [
      row("Sample : RVLA", "Performance Max", 2140, 12),
      row("Sample | search | Type_Others | Helper", "Type New", 390, 15),
      row("Sample | Search | Dealer | Helper", "Dealer/Generic", 355, 17),
      row("Sample | Search | Manufacturer | Helper", "Make/Manufacturer", 301, 18),
      row("Sample | Search | Generic_Used | Helper", "Type Used", 288, 14),
      row("Sample | search | Type_Travel | Helper", "Type New", 196, 13),
      row("Sample | search | Brand | Helper", "Brand", 102, 16),
      row("Sample | PMAX | Generic | Helper", "Performance Max", 97, 19),
    ],
  },
  {
    account: "Sample Report 15",
    manager: "Shreya",
    campaigns: [row("Sample | Performance Max | Brand B", "Performance Max", 91, 19)],
  },
  {
    account: "Sample Report 16",
    manager: "Kavita",
    campaigns: [row("Sample | Search | Brand | Sixteen", "Brand", 125, 14), row("Sample | Search | Generic | Sixteen", "Uncategorized", 31, null)],
  },
  {
    account: "Sample Report 17",
    manager: "Ishika",
    campaigns: [
      row("Sample | Search | Brand | Seventeen", "Brand", 240, 12),
      row("Sample | Search | Manufacturer | Seventeen", "Make/Manufacturer", 87, 15),
      row("Sample | VLA | Seventeen", "Uncategorized", 26, null),
    ],
  },
  {
    account: "Sample Report 18",
    manager: "Kavita",
    campaigns: [
      row("Sample | Search | Dealer | Eighteen", "Dealer/Generic", 455, 15),
      row("Sample | Search | Brand | Eighteen", "Brand", 268, 14),
      row("Sample | PMAX | Generic | Eighteen", "Performance Max", 73, 19),
      row("Sample | Search | Generic | Eighteen", "Uncategorized", 13, null),
    ],
  },
  {
    account: "Sample Report 19",
    manager: "Shalini",
    campaigns: [
      row("Sample | Search | Brand | Nineteen", "Brand", 520, 13),
      row("Sample | Search | Manufacturer | Nineteen", "Make/Manufacturer", 184, 16),
      row("Sample | Search | Generic | Nineteen", "Uncategorized", 44, null),
      row("Sample | VLA | Nineteen", "Uncategorized", 8, null),
    ],
  },
  {
    account: "Sample Report 20",
    manager: "Kavita",
    campaigns: [
      row("Sample | Search | Dealer | Twenty", "Dealer/Generic", 198, 15),
      row("Sample | VLA | twenty", "Performance Max", 141, 24),
      row("Sample | Search | Twenty | Manufacturer | A", "Make/Manufacturer", 88, 13),
      row("Sample | PMAX | Generic | Twenty", "Performance Max", 61, 18),
      row("Sample | Search | Twenty | Manufacturer | B", "Make/Manufacturer", 59, 21),
      row("Sample | Search | Twenty | Manufacturer | C", "Make/Manufacturer", 54, 22),
      row("Sample | Search | United States | Manufacturer | D", "Make/Manufacturer", 39, 17),
      row("Sample | Search | United States | Manufacturer | E", "Make/Manufacturer", 36, 16),
      row("Sample | Search | Twenty | Manufacturer | F", "Make/Manufacturer", 28, 19),
      row("Sample | Search | Twenty | Manufacturer | G", "Make/Manufacturer", 23, 20),
      row("Sample | Search | Brand | Twenty", "Brand", 12, 14),
    ],
  },
  {
    account: "Sample Report 21",
    manager: "Kavita",
    campaigns: [
      row("Sample | Search | Manufacturer | Brand C", "Uncategorized", 47, null),
      row("Sample | Search | Generic | Used", null, 47, null),
      row("Sample | Search | Manufacturer | Brand D", "Uncategorized", 21, null),
      row("Sample | Search | Manufacturer | Brand E", "Uncategorized", 3, null),
      row("Sample | Search | Manufacturer | Brand F", "Uncategorized", 3, null),
    ],
  },
];
