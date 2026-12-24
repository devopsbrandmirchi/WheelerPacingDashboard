import { expect, test, type Page } from "@playwright/test";
import { buildNoBudgetReport } from "../src/modules/report/calculations";
import { REFERENCE_NO_BUDGET } from "../src/modules/report/fixtures/referenceNoBudget";

/**
 * Report page, No-Budget Report tab (fixture-driven, Phase 1). The model tests assert the fixture is internally
 * consistent; the UI tests assert what the page renders from it and that it reuses the shared header / filter area.
 */
const model = buildNoBudgetReport(REFERENCE_NO_BUDGET);

test.describe("no-budget report model (fixture)", () => {
  test("69 campaigns in 21 account groups, ordered by account name", () => {
    expect(model.totalCampaigns).toBe(69);
    expect(model.groups).toHaveLength(21);
    const names = model.groups.map((g) => g.account);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" })));
    expect(model.groups.reduce((s, g) => s + g.campaigns.length, 0)).toBe(69);
  });

  test("campaigns are sorted by spend, largest first, and insertable counts only the unlinked ones", () => {
    for (const g of model.groups) {
      const spends = g.campaigns.map((c) => c.spend);
      expect(spends, g.account).toEqual([...spends].sort((a, b) => b - a));
      expect(g.insertable, g.account).toBe(g.campaigns.filter((c) => c.sheetRow === null).length);
    }
    const first = model.groups.find((g) => g.account === "Sample Report 01")!;
    expect(first.insertable).toBe(2);
    expect(first.campaigns.map((c) => c.spend)).toEqual([940, 48]);
    expect(model.groups.find((g) => g.account === "Sample Report 03")!.insertable).toBe(0);
    expect(model.groups.find((g) => g.account === "Sample Report 21")!.insertable).toBe(5);
  });
});

const nav = (page: Page) => page.getByRole("navigation", { name: "Main" });
const groupBox = (page: Page, name: string | RegExp) => page.locator('[data-testid="nb-group"]').filter({ has: page.getByRole("heading", { name, level: 3 }) });

async function open(page: Page) {
  await page.goto("/report");
  await expect(page.getByRole("heading", { name: "No-Budget Report (69)" })).toBeVisible();
}

test.describe("report page", () => {
  test("header, main navigation and sub-navigation show Report / No-Budget Report as selected", async ({ page }) => {
    await open(page);
    await expect(page.getByRole("heading", { name: "Wheeler Search Pacing Dashboard" })).toBeVisible();
    await expect(page.getByText(/Current: Dec 1, 2026 . Dec 21, 2026 vs Compare: Nov 1, 2026 . Nov 30, 2026 .* Generated 2026-12-22/)).toBeVisible();
    await expect(nav(page).getByRole("button", { name: "Report", exact: true })).toHaveAttribute("aria-current", "page");
    for (const name of ["Overview", "Pacing"]) await expect(nav(page).getByRole("button", { name, exact: true })).not.toHaveAttribute("aria-current", "page");
    await expect(nav(page).getByRole("button", { name: "Issues & Flags" })).toBeVisible();

    const links = page.getByRole("group", { name: "External dashboards" });
    await expect(links.getByRole("button", { name: /Budget Sheet/ })).toBeVisible();
    await expect(links.getByRole("button", { name: /Keyword Audit Dashboard/ })).toBeVisible();

    const tabs = page.getByRole("tablist", { name: "Report views" });
    await expect(tabs.getByRole("tab")).toHaveText([
      "No-Budget Report",
      "Budget Mismatch",
      "Access Issues",
      "Uncategorized",
      "Zero Last-Day Spend",
      "Daily Snapshots",
    ]);
    await expect(tabs.getByRole("tab", { name: "No-Budget Report" })).toHaveAttribute("aria-selected", "true");
    await expect(tabs.getByRole("tab", { name: "Budget Mismatch" })).toHaveAttribute("aria-selected", "false");
  });

  test("uses the same filter area as Pacing and Overview (identical markup)", async ({ page }) => {
    await open(page);
    const report = await page.locator(".wd-filters").innerHTML();
    await expect(page.getByLabel("Current period preset")).toBeVisible();
    await expect(page.getByLabel("Compare period preset")).toBeVisible();
    await expect(page.getByRole("button", { name: "Apply", exact: true })).toBeDisabled();
    for (const label of ["Manager", "Account", "Account Category", "Campaign Category", "Location", "Campaign"]) {
      await expect(page.getByRole("button", { name: `${label} filter` })).toBeVisible();
    }
    await expect(page.getByRole("searchbox", { name: "Search" })).toBeVisible();
    await expect(page.locator(".wd-count")).toHaveText("112 of 112 accounts");
    await expect(page.locator(".wd-strip")).toContainText("111 account(s) showing estimated data");

    await page.goto("/pacing");
    await expect(page.locator(".wd-filters")).toBeVisible();
    expect(await page.locator(".wd-filters").innerHTML()).toBe(report);
    await page.goto("/overview");
    await expect(page.locator(".wd-filters")).toBeVisible();
    expect(await page.locator(".wd-filters").innerHTML()).toBe(report);
  });

  test("renders the No-Budget Report heading, explanation and export button", async ({ page }) => {
    await open(page);
    const section = page.getByRole("region", { name: "No-Budget Report (69)" });
    await expect(section).toContainText("Campaigns with current-period spend but no usable budget figure on file.");
    await expect(section).toContainText("Each account group below has an Insert into sheet action");
    await expect(section.locator("strong")).toHaveText("Insert into sheet");
    await expect(section).toContainText("behind a confirmation that shows exactly what will be written before anything is saved.");
    await expect(section.getByRole("button", { name: "Export No-Budget Report (.xlsx)" })).toBeVisible();
    await expect(page.locator('[data-testid="nb-group"]')).toHaveCount(21);
  });

  test("account groups show manager, campaign counts, insert buttons or the linked note", async ({ page }) => {
    await open(page);

    const first = groupBox(page, /^Sample Report 01/);
    await expect(first.getByRole("heading", { level: 3 })).toContainText("(2 campaigns, Kavita)");
    await expect(first.getByRole("button", { name: /Insert 2 rows into sheet/ })).toBeVisible();
    const firstTable = first.getByRole("table", { name: "Sample Report 01 campaigns" });
    await expect(firstTable.getByRole("columnheader")).toHaveText(["Campaign", "Category", "Spend", "Sheet link"]);
    await expect(firstTable.locator("tbody tr")).toHaveCount(2);
    await expect(firstTable.locator("tbody tr").first()).toContainText("Sample | VLA Ads | North");
    await expect(firstTable.locator("tbody tr").first()).toContainText("Uncategorized");
    await expect(firstTable.locator("tbody tr").first()).toContainText("$940");
    await expect(firstTable.locator("tbody tr").first()).toContainText("not in sheet");

    const linked = groupBox(page, /^Sample Report 03/);
    await expect(linked.getByRole("heading", { level: 3 })).toContainText("(1 campaign, Shalini)");
    await expect(linked.getByRole("button")).toHaveCount(0);
    await expect(linked).toContainText("All already linked to a sheet row");
    await expect(linked).toContainText("needs a value filled in by hand");
    await expect(linked.locator("tbody tr")).toContainText("row 9");

    const store = groupBox(page, /^Sample Report 14/);
    await expect(store.locator("tbody tr")).toHaveCount(8);
    await expect(store.locator("tbody tr").first()).toContainText("Sample : RVLA");
    await expect(store.locator("tbody tr").first()).toContainText("$2,140");
    await expect(store.locator("tbody tr").first()).toContainText("row 12");

    const last = groupBox(page, /^Sample Report 21/);
    await expect(last.getByRole("button", { name: /Insert 5 rows into sheet/ })).toBeVisible();
    // a campaign without a category shows a dash
    await expect(last.locator("tbody tr").filter({ hasText: "Sample | Search | Generic | Used" })).toContainText("\u2014");
  });

  test("the export and insert actions are Phase 1 placeholders (they only show a notice)", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Export No-Budget Report (.xlsx)" }).click();
    await expect(page.locator(".wd-toast")).toContainText("placeholder");
    await groupBox(page, /^Sample Report 01/).getByRole("button", { name: /Insert 2 rows/ }).click();
    await expect(page.locator(".wd-toast")).toContainText("Sample Report 01");
  });

  test("changing the dates and clicking Apply updates the period shown on the page", async ({ page }) => {
    await open(page);
    const subtitle = page.getByText(/^Current: /).first();
    const before = (await subtitle.innerText()).trim();
    await page.getByLabel("Current period preset").selectOption("last7");
    await expect(subtitle).toHaveText(before); // nothing changes until Apply
    await page.getByRole("button", { name: "Apply", exact: true }).click();
    await expect(subtitle).not.toHaveText(before);
    await expect(page.getByRole("button", { name: "Apply", exact: true })).toBeDisabled();
  });

  test("Clear all filters resets the shared filters", async ({ page }) => {
    await open(page);
    await page.getByRole("searchbox", { name: "Search" }).fill("Dealer 03");
    await expect(page.locator(".wd-count")).not.toHaveText("112 of 112 accounts");
    await page.getByRole("button", { name: "Clear all filters" }).click();
    await expect(page.locator(".wd-count")).toHaveText("112 of 112 accounts");
    await expect(page.getByRole("searchbox", { name: "Search" })).toHaveValue("");
  });

  test("the other report tabs are placeholders and the selected state follows the click", async ({ page }) => {
    await open(page);
    const tabs = page.getByRole("tablist", { name: "Report views" });
    await tabs.getByRole("tab", { name: "Budget Mismatch" }).click();
    await expect(tabs.getByRole("tab", { name: "Budget Mismatch" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("Budget Mismatch is not available in this phase")).toBeVisible();
    await expect(page.getByRole("heading", { name: /No-Budget Report \(69\)/ })).toHaveCount(0);
    await tabs.getByRole("tab", { name: "No-Budget Report" }).click();
    await expect(page.getByRole("heading", { name: "No-Budget Report (69)" })).toBeVisible();
  });

  test("Overview, Pacing and Report navigate to each other", async ({ page }) => {
    await open(page);
    await nav(page).getByRole("button", { name: "Pacing", exact: true }).click();
    await expect(page).toHaveURL(/\/pacing$/);
    await expect(page.locator('table[aria-label="Pacing by account"]')).toBeVisible();
    await nav(page).getByRole("button", { name: "Report", exact: true }).click();
    await expect(page).toHaveURL(/\/report$/);
    await expect(page.getByRole("heading", { name: "No-Budget Report (69)" })).toBeVisible();
    await nav(page).getByRole("button", { name: "Overview", exact: true }).click();
    await expect(page).toHaveURL(/\/overview$/);
    await expect(page.getByRole("heading", { name: /Pacing snapshot/ })).toBeVisible();
    await expect(nav(page).getByRole("button", { name: "Report", exact: true })).not.toHaveAttribute("aria-current", "page");
  });

  test("the Pacing and Overview headers keep their own layout", async ({ page }) => {
    await page.goto("/pacing");
    await expect(page.locator(".wd-header--report")).toHaveCount(0);
    await expect(page.getByRole("group", { name: "External dashboards" })).toHaveCount(0);
    await page.goto("/overview");
    await expect(page.locator(".wd-header--report")).toHaveCount(0);
    await expect(page.getByRole("group", { name: "External dashboards" })).toBeVisible();
  });

  test("no console errors and no page-level horizontal overflow at the reference and common sizes", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(String(e)));
    for (const [width, height] of [
      [1840, 956],
      [1849, 977],
      [1861, 964],
      [1720, 900],
      [1536, 766],
      [1440, 900],
      [1366, 768],
    ]) {
      await page.setViewportSize({ width, height });
      await open(page);
      const m = await page.evaluate(() => {
        const cards = [...document.querySelectorAll<HTMLElement>(".wd-nb__card")];
        return {
          doc: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          // any horizontal scroll must live inside a table container, never on the page
          tablesOk: cards.every((c) => c.scrollWidth <= c.clientWidth || getComputedStyle(c).overflowX !== "visible"),
          groups: cards.length,
        };
      });
      expect(m, `${width}x${height}`).toEqual({ doc: 0, tablesOk: true, groups: 21 });
    }
    expect(errors).toEqual([]);
  });
});
