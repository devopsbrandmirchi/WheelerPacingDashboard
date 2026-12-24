import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import {
  categoryCards,
  dealerAllocation,
  filterDealers,
  managerCards,
  managerCategoryCrossTab,
  managerRollup,
  overviewKpis,
} from "../src/modules/budgetSheet/summaries";
import type { BudgetSnapshot } from "../src/modules/budgetSheet/types";

/**
 * Overview page tests assert figures of the real "All Dealers Pacing Sheets - Master" workbook (as of 2026-12-21).
 * They read the git-ignored snapshot written by `npm run import:budget`, so they are skipped on a machine that has
 * not generated it. Update the expected numbers when the workbook is refreshed.
 */
const SNAPSHOT_FILE = join(process.cwd(), "src", "modules", "budgetSheet", "data", "budget-sheet.json");
const snapshot: BudgetSnapshot | null = existsSync(SNAPSHOT_FILE) ? JSON.parse(readFileSync(SNAPSHOT_FILE, "utf8")) : null;
const SKIP_REASON = "Budget snapshot not generated (run `npm run import:budget`)";

test.describe("overview data (importer output and summaries)", () => {
  test.skip(!snapshot, SKIP_REASON);
  const dealers = snapshot?.dealers ?? [];

  test("snapshot matches the workbook: 112 dealers, 17 categories, 1,599 campaign rows, $397,810", () => {
    expect(dealers).toHaveLength(112);
    expect(snapshot?.categories).toHaveLength(17);
    expect(snapshot?.meta.sheetCount).toBe(114);
    expect(dealers.reduce((s, d) => s + d.campaigns.length, 0)).toBe(1599);
    expect(dealers.reduce((s, d) => s + (d.monthlyBudget ?? 0), 0)).toBe(397810);
    // roster budget always equals the dealer sheet's Monthly Budget (B2)
    expect(dealers.every((d) => d.monthlyBudget === d.sheetBudget)).toBe(true);
    // sum of every campaign Amount in the workbook
    const amounts = dealers.reduce((s, d) => s + d.campaigns.reduce((t, c) => t + (c.amount ?? 0), 0), 0);
    expect(amounts).toBeCloseTo(397430.94, 2);
  });

  test("overview KPIs and category cards match the reference figures", () => {
    const kpis = overviewKpis(dealers);
    expect(kpis).toMatchObject({ totalAccounts: 112, activeAccounts: 104, inactiveAccounts: 8, totalBudget: 397810, activeWithBudget: 104 });
    expect(categoryCards(dealers).map((c) => [c.name, c.accounts, c.budget])).toEqual([
      ["RV", 41, 224661],
      ["Powersports", 39, 90449],
      ["Auto", 10, 48350],
      ["Motorcycle", 9, 26400],
      ["Boats", 3, 5875],
      ["Service", 1, 1675],
      ["Apartment", 1, 400],
    ]);
  });

  test("manager cards, rollup and cross-tab match the reference figures", () => {
    const cards = managerCards(dealers);
    expect(cards.map((m) => [m.name, m.accounts, m.budget])).toEqual([
      ["Shalini", 18, 126950],
      ["Kavita", 32, 103311],
      ["Sreyashi", 26, 89700],
      ["Ishika", 11, 33675],
      ["Shreya", 12, 31999],
      ["Shweta", 2, 5575],
      ["Sunidhi", 1, 4200],
      ["Nikita", 2, 2400],
    ]);

    const { rows, total } = managerRollup(dealers);
    const kavita = rows.find((r) => r.manager === "Kavita");
    expect(kavita).toMatchObject({ accounts: 38, active: 32, paused: 0, inactive: 6, budget: 103311, noBudgetActive: 0, noBudgetInactive: 6 });
    expect(rows.find((r) => r.manager === "Susmita")).toMatchObject({ accounts: 1, active: 0, inactive: 1, budget: 0, noBudgetInactive: 1 });
    expect(rows.at(-1)?.manager).toBe("Susmita");
    expect(total).toMatchObject({ accounts: 112, active: 104, paused: 0, inactive: 8, budget: 397810, noBudgetActive: 0, noBudgetInactive: 8 });
    expect(rows.find((r) => r.manager === "Shalini")?.activeByCategory).toBe("RV 10, Auto 4, Powersports 4");

    const cross = managerCategoryCrossTab(dealers);
    expect(cross.categories).toEqual(["RV", "Powersports", "Auto", "Motorcycle", "Boats", "Service", "Apartment"]);
    expect(cross.rows.find((r) => r.manager === "Kavita")?.byCategory).toMatchObject({ RV: 64961, Powersports: 25500, Auto: 4850, Motorcycle: 5500, Boats: 2500 });
    expect(cross.rows.find((r) => r.manager === "Shalini")?.byCategory.Auto).toBe(17500);
    expect(cross.totals.total).toBe(397810);
    expect(cross.rows.reduce((s, r) => s + r.total, 0)).toBe(397810);
  });

  test("known irregularities in the workbook are flagged, not corrected", () => {
    const flagged = (code: string) => dealers.filter((d) => d.warnings.some((w) => w.code === code));
    const rows = dealers.flatMap((d) => d.campaigns);

    // 9 rows use "Generic", which is not in the Category List
    expect(rows.filter((c) => c.warnings.includes("unknown-category"))).toHaveLength(9);
    expect(flagged("unknown-category")).toHaveLength(5);

    expect(flagged("percent-not-100")).toHaveLength(4);
    expect(flagged("amount-differs-budget").length).toBeGreaterThanOrEqual(5);
    expect(flagged("blank-name")).toHaveLength(1);
    expect(flagged("empty-row")).toHaveLength(2);
    expect(flagged("duplicate-campaign")).toHaveLength(1);
    expect(flagged("duplicate-ads-id")).toHaveLength(11);
    expect(snapshot?.rosterWarnings.filter((w) => w.code === "duplicate-ads-id")).toHaveLength(3);

    const overrideCounts = dealers.map((d) => d.campaigns.filter((c) => c.override !== null).length).filter((n) => n > 0).sort((a, b) => b - a);
    expect(overrideCounts.slice(0, 4)).toEqual([50, 12, 8, 3]);

    // the 3 sheets without a "Campaign Type" column
    expect(flagged("no-type-column")).toHaveLength(3);

    // all 8 inactive dealers have a $0 budget; Maddies/B&E/Pleasureland
    const inactive = dealers.filter((d) => d.status === "Inactive");
    expect(inactive).toHaveLength(8);
    expect(inactive.every((d) => d.monthlyBudget === 0)).toBe(true);
  });

  test("dealer allocation recomputes totals and breakdowns", () => {
    const withOverrides = dealers.find((d) => d.campaigns.filter((c) => c.override !== null).length === 50);
    expect(withOverrides).toBeDefined();
    const a = dealerAllocation(withOverrides!);
    expect(a.amount).toBeCloseTo(14750.07, 2);
    expect(a.percent).toBeCloseTo(1, 2);
    expect(a.byLocation.map((l) => l.name)).toEqual(["Illinois", "Indiana", "Iowa"]);
    expect(a.byLocation.find((l) => l.name === "Indiana")?.amount).toBeCloseTo(7375, 2);

    const partial = dealers.find((d) => Math.abs(dealerAllocation(d).percent - 0.9751) < 0.0001);
    expect(partial).toBeDefined();
    expect(dealerAllocation(partial!).amount).toBeCloseTo(9263.46, 2);
  });

  test("filters combine manager, category, status and name search", () => {
    const base = { managers: [], categories: [], statuses: [], search: "" };
    expect(filterDealers(dealers, base)).toHaveLength(112);
    expect(filterDealers(dealers, { ...base, managers: ["Kavita"] })).toHaveLength(38);
    expect(filterDealers(dealers, { ...base, managers: ["Kavita"], statuses: ["Inactive"] })).toHaveLength(6);
    expect(filterDealers(dealers, { ...base, categories: ["Boats"] })).toHaveLength(4);
    const token = dealers[0].name.split(" ")[0];
    expect(filterDealers(dealers, { ...base, search: `  ${token}  ` }).length).toBeGreaterThan(0);
  });
});

test.describe("overview page", () => {
  test.skip(!snapshot, SKIP_REASON);
  const dealers = snapshot?.dealers ?? [];

  const open = async (page: Page) => {
    await page.goto("/overview");
    await expect(page.getByRole("tablist", { name: "Overview views" })).toBeVisible();
  };

  test("Overview button opens the page and Pacing button goes back", async ({ page }) => {
    await page.goto("/pacing");
    const nav = page.getByRole("navigation", { name: "Main" });
    await nav.getByRole("button", { name: "Overview", exact: true }).click();
    await expect(page).toHaveURL(/\/overview$/);
    await expect(nav.getByRole("button", { name: "Overview", exact: true })).toHaveAttribute("aria-current", "page");
    await expect(nav.getByRole("button", { name: "Pacing", exact: true })).not.toHaveAttribute("aria-current", "page");
    await nav.getByRole("button", { name: "Pacing", exact: true }).click();
    await expect(page).toHaveURL(/\/pacing$/);
    await expect(page.locator('table[aria-label="Pacing by account"]')).toBeVisible();
  });

  test("the old /budget-sheet route no longer exists", async ({ page }) => {
    const response = await page.goto("/budget-sheet");
    expect(response?.status()).toBe(404);
  });

  test("Manager Rollup tab shows one row per manager and the TOTAL row", async ({ page }) => {
    await open(page);
    await page.getByRole("tab", { name: "Manager Rollup" }).click();
    const table = page.locator('table[aria-label="Manager rollup"]');
    await expect(table.locator("tbody tr")).toHaveCount(10); // 9 managers + TOTAL
    await expect(table.locator("tr.is-total")).toContainText("112");
    await expect(table.locator("tr.is-total")).toContainText("$3,97,810");
  });

  test("a manager name opens that manager's inner page with only their accounts", async ({ page }) => {
    await open(page);
    await page.getByRole("tab", { name: "Manager Rollup" }).click();
    await page.locator('table[aria-label="Manager rollup"]').getByRole("link", { name: "Kavita", exact: true }).click();
    await expect(page).toHaveURL(/\/overview\/managers\/kavita$/);
    await expect(page.getByRole("tablist", { name: "Manager views" })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Kavita . overview/ })).toBeVisible();
    const count = page.locator(".wd-count:visible");
    const text = (await count.innerText()).trim();
    const match = /^(\d+) of (\d+) accounts$/.exec(text);
    expect(match).not.toBeNull();
    expect(match![1]).toBe(match![2]);
    expect(Number(match![1])).toBeGreaterThan(0);
    expect(Number(match![1])).toBeLessThan(112);

    await page.getByRole("tab", { name: "Accounts" }).click();
    const rows = page.locator('table[aria-label="Accounts"]:visible tbody tr');
    await expect(rows).toHaveCount(Number(match![1]));
    for (const m of await page.locator('table[aria-label="Accounts"]:visible tbody tr td:nth-child(2)').allInnerTexts()) {
      expect(m.trim()).toBe("Kavita");
    }

    await page.getByRole("link", { name: "Back to manager rollup" }).click();
    await expect(page).toHaveURL(/\/overview$/);
    const missing = await page.goto("/overview/managers/nobody");
    expect(missing).not.toBeNull();
    await expect(page.getByText("This page could not be found")).toBeVisible();
  });

  test("every Overview filter dropdown has a search box", async ({ page }) => {
    await open(page);
    for (const [label, query] of [
      ["Manager", "kav"],
      ["Account Category", "rv"],
    ] as const) {
      await page.getByRole("button", { name: `${label} filter` }).click();
      const pop = page.locator(".wd-multiselect__pop");
      const box = pop.getByPlaceholder(`Search ${label.toLowerCase()}...`);
      await expect(box).toBeVisible();
      await box.fill(query);
      await expect(pop.getByRole("checkbox").first()).toBeVisible();
      await box.fill("zzzz-nothing");
      await expect(pop.getByText("No matches")).toBeVisible();
      await page.keyboard.press("Escape");
    }
  });

  test("a dealer inner page opens by URL and Back returns to the Overview", async ({ page }) => {
    const withOverrides = dealers.find((d) => d.campaigns.filter((c) => c.override !== null).length === 50);
    expect(withOverrides).toBeDefined();
    await page.goto(`/overview/${withOverrides!.id}`);
    await expect(page).toHaveURL(/\/overview\/D\d+$/);
    await expect(page.getByRole("heading", { name: new RegExp(`${withOverrides!.name} . campaigns`) })).toBeVisible();
    const campaigns = page.locator(`table[aria-label="${withOverrides!.name} campaigns"]`);
    await expect(campaigns.locator("tbody tr")).toHaveCount(52); // 51 rows + TOTAL
    await expect(campaigns.locator("tr.is-total")).toContainText("$14,750.07");
    await expect(page.getByText("50 campaign row(s) use a $ Override.")).toBeVisible();

    await page.getByRole("tab", { name: "By Location" }).click();
    await expect(page.locator('table[aria-label="Location breakdown"]')).toContainText("Indiana");
    await page.getByRole("tab", { name: "By Category" }).click();
    await expect(page.locator('table[aria-label="Category breakdown"]')).toBeVisible();

    await page.getByRole("link", { name: "Back to account rollup" }).click();
    await expect(page).toHaveURL(/\/overview$/);
    await expect(page.getByRole("tablist", { name: "Overview views" })).toBeVisible();
  });

  test("an inner page can be opened directly by URL, and an unknown account shows not-found", async ({ page }) => {
    const ok = await page.goto("/overview/D001");
    expect(ok?.status()).toBe(200);
    await expect(page.getByRole("tablist", { name: "Account views" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Main" }).getByRole("button", { name: "Overview", exact: true })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await page.getByRole("link", { name: "Clear account filter" }).click();
    await expect(page).toHaveURL(/\/overview$/);
    // An id that was not prerendered renders the not-found page (the very first request may stream with status 200).
    await page.goto("/overview/D999999");
    await expect(page.getByText("This page could not be found")).toBeVisible();
    await expect(page.getByRole("tablist", { name: "Account views" })).toHaveCount(0);
  });
});
