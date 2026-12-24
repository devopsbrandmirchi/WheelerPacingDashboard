import { expect, test, type Page } from "@playwright/test";
import { buildOverviewModel } from "../src/modules/overview/calculations";
import { OVERVIEW_PERIOD_OPTIONS } from "../src/modules/overview/configuration";
import { REFERENCE_OVERVIEW } from "../src/modules/overview/fixtures/referenceOverview";

/**
 * Overview page (fixture-driven, Phase 1). The figures are transcribed from the approved reference screenshots; the
 * model tests assert the fixture is internally consistent, the UI tests assert what the page renders from it.
 */
const model = buildOverviewModel(REFERENCE_OVERVIEW, OVERVIEW_PERIOD_OPTIONS.baseline.current, OVERVIEW_PERIOD_OPTIONS.baseline.compare);

test.describe("overview model (fixture)", () => {
  test("KPIs reconcile: 112 accounts, 104 active, 8 inactive, $4,12,500 budget", () => {
    expect(model.kpis).toMatchObject({
      totalAccounts: 112,
      activeAccounts: 104,
      inactiveAccounts: 8,
      accessErrorAccounts: 0,
      totalBudget: 412500,
      activeWithBudget: 104,
      currentSpend: 198400,
      compareSpend: 301250,
    });
    expect(model.snapshot).toEqual({ onPace: 50, watch: 40, offPace: 14 });
    expect(model.snapshot.onPace + model.snapshot.watch + model.snapshot.offPace).toBe(104);
  });

  test("category cards, manager cards and the matrix all add up to the same total", () => {
    expect(model.categories.map((c) => [c.name, c.accounts, c.budget])).toEqual([
      ["RV", 41, 239000],
      ["Powersports", 39, 91000],
      ["Auto", 10, 47000],
      ["Motorcycle", 9, 27000],
      ["Boats", 3, 6000],
      ["Service", 1, 2000],
      ["Apartment", 1, 500],
    ]);
    expect(model.managers.map((m) => [m.name, m.accounts, m.budget])).toEqual([
      ["Shalini", 18, 128500],
      ["Kavita", 32, 117500],
      ["Sreyashi", 26, 88500],
      ["Ishika", 11, 34000],
      ["Shreya", 12, 32000],
      ["Shweta", 2, 5500],
      ["Sunidhi", 1, 4000],
      ["Nikita", 2, 2500],
    ]);
    const sum = (v: number[]) => v.reduce((s, n) => s + n, 0);
    expect(sum(model.categories.map((c) => c.budget))).toBe(412500);
    expect(sum(model.managers.map((m) => m.budget))).toBe(412500);
    expect(model.crossTab.totals.total).toBe(412500);
    expect(sum(model.crossTab.rows.map((r) => r.total))).toBe(412500);
    expect(model.crossTab.rows.find((r) => r.manager === "Kavita")?.byCategory).toMatchObject({ RV: 78000, Powersports: 26000, Auto: 5000 });
  });
});

const nav = (page: Page) => page.getByRole("navigation", { name: "Main" });

async function open(page: Page) {
  await page.goto("/overview");
  await expect(page.getByRole("heading", { name: /Pacing snapshot/ })).toBeVisible();
}

test.describe("overview page", () => {
  test("header, main navigation and sub-navigation show Overview as selected", async ({ page }) => {
    await open(page);
    await expect(page.getByRole("heading", { name: "Wheeler Search Pacing Dashboard" })).toBeVisible();
    await expect(page.getByText(/Current: Dec 1, 2026 . Dec 21, 2026 vs Compare: Nov 1, 2026 . Nov 30, 2026/)).toBeVisible();
    await expect(nav(page).getByRole("button", { name: "Overview", exact: true })).toHaveAttribute("aria-current", "page");
    await expect(nav(page).getByRole("button", { name: "Pacing", exact: true })).not.toHaveAttribute("aria-current", "page");
    for (const name of ["Issues & Flags", "Report"]) await expect(nav(page).getByRole("button", { name })).toBeVisible();

    const links = page.getByRole("group", { name: "External dashboards" });
    await expect(links.getByRole("button", { name: /Budget Sheet/ })).toBeVisible();
    await expect(links.getByRole("button", { name: /Keyword Audit Dashboard/ })).toBeVisible();

    const tabs = page.getByRole("tablist", { name: "Overview views" });
    await expect(tabs.getByRole("tab")).toHaveText(["Overview", "Manager Rollup"]);
    await expect(tabs.getByRole("tab", { name: "Overview" })).toHaveAttribute("aria-selected", "true");
    await expect(tabs.getByRole("tab", { name: "Manager Rollup" })).toHaveAttribute("aria-selected", "false");
  });

  test("uses the same filter area as Pacing (same controls, same labels)", async ({ page }) => {
    await open(page);
    const overview = await page.locator(".wd-filters").innerHTML();
    await expect(page.getByLabel("Current period preset")).toBeVisible();
    await expect(page.getByLabel("Compare period preset")).toBeVisible();
    await expect(page.getByRole("button", { name: "Apply", exact: true })).toBeDisabled();
    for (const label of ["Manager", "Account", "Account Category", "Campaign Category", "Location", "Campaign"]) {
      await expect(page.getByRole("button", { name: `${label} filter` })).toBeVisible();
    }
    await expect(page.getByRole("searchbox", { name: "Search" })).toBeVisible();
    await expect(page.getByLabel("Pacing percentage value")).toBeVisible();
    await expect(page.getByRole("button", { name: "Clear all filters" })).toBeVisible();
    await expect(page.locator(".wd-count")).toHaveText("112 of 112 accounts");
    await expect(page.getByLabel("Value filter dimension")).toBeVisible();
    for (const name of ["Add & apply filter", "No-Budget Report", "Export to Excel"]) {
      await expect(page.getByRole("button", { name: new RegExp(name.replace("&", "\\&")) })).toBeVisible();
    }
    await expect(page.locator(".wd-strip")).toContainText("111 account(s) showing estimated data");

    // the very same markup as the Pacing page renders
    await page.goto("/pacing");
    await expect(page.locator(".wd-filters")).toBeVisible();
    expect(await page.locator(".wd-filters").innerHTML()).toBe(overview);
  });

  test("renders every section in the reference order", async ({ page }) => {
    await open(page);
    const summary = page.getByRole("group", { name: "Overview summary" });
    await expect(summary.locator(".wd-kpi")).toHaveCount(7);
    const labels = (await summary.locator(".wd-kpi__label").allInnerTexts()).map((t) => t.trim().toLowerCase());
    expect(labels).toEqual([
      "total accounts",
      "active accounts",
      "inactive accounts",
      "active accounts with access error",
      "total budget (active accounts)",
      "current period spend",
      "compare period spend",
    ]);
    await expect(summary).toContainText("$4,12,500");
    await expect(summary).toContainText("104 active accounts with a budget");
    await expect(summary).toContainText("$1,98,400");
    await expect(summary).toContainText("$3,01,250");
    await expect(page.locator(".wd-estnote")).toContainText("Estimated data");

    const headings = await page.locator("main h2.wd-section__title").allInnerTexts();
    expect(headings.map((h) => h.trim())).toEqual([
      "Pacing snapshot (Dec 1, 2026 \u2013 Dec 21, 2026) \u2014 Active accounts",
      "Account categories (Active accounts)",
      "Active accounts by manager",
      "Budget by manager \u00D7 category (Active accounts)",
    ]);

    const snapshot = page.locator(".wd-kpi--snapshot");
    await expect(snapshot).toHaveCount(3);
    await expect(snapshot.nth(0)).toContainText("On pace (85\u2013115%)");
    await expect(snapshot.nth(0)).toContainText("50");
    await expect(snapshot.nth(1)).toContainText("40");
    await expect(snapshot.nth(2)).toContainText("Off pace");
    await expect(snapshot.nth(2)).toContainText("14");

    await expect(page.getByTestId("category-card")).toHaveCount(7);
    await expect(page.getByTestId("category-card").first()).toContainText("$2,39,000 total budget");
    await expect(page.getByTestId("manager-card")).toHaveCount(8);
    await expect(page.getByTestId("manager-card").first()).toContainText("$1,28,500");
  });

  test("the manager x category matrix has the reference columns, rows, dashes and bold totals", async ({ page }) => {
    await open(page);
    const table = page.locator('table[aria-label="Budget by manager and category"]');
    await expect(table.locator("thead th")).toHaveText([
      "Manager",
      "RV",
      "Powersports",
      "Auto",
      "Motorcycle",
      "Boats",
      "Service",
      "Apartment",
      "Total",
    ].map((h) => new RegExp(`^${h}$`, "i")));
    await expect(table.locator("tbody tr")).toHaveCount(9); // 8 managers + Total
    const first = table.locator("tbody tr").first();
    await expect(first.locator("td").first()).toHaveText("Shalini");
    await expect(first).toContainText("$98,000");
    await expect(first.locator(".wd-dash").first()).toHaveText("\u2014"); // empty cells are dashes
    const total = table.locator("tr.is-total");
    await expect(total).toContainText("Total");
    await expect(total).toContainText("$4,12,500");
    expect(await total.locator("td").first().evaluate((el) => Number(getComputedStyle(el).fontWeight))).toBeGreaterThanOrEqual(600);
  });

  test("changing the dates and clicking Apply updates the period shown on the page", async ({ page }) => {
    await open(page);
    const heading = page.getByRole("heading", { name: /Pacing snapshot/ });
    const before = (await heading.innerText()).trim();
    await page.getByLabel("Current period preset").selectOption("last7");
    // nothing changes until Apply
    await expect(heading).toHaveText(before);
    await page.getByRole("button", { name: "Apply", exact: true }).click();
    await expect(heading).not.toHaveText(before);
    const range = /\((.+)\)/.exec((await heading.innerText()))![1];
    await expect(page.getByRole("group", { name: "Overview summary" })).toContainText(range);
    await expect(page.getByText(`Current: ${range}`)).toBeVisible();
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

  test("Pacing and Overview navigate to each other", async ({ page }) => {
    await open(page);
    await nav(page).getByRole("button", { name: "Pacing", exact: true }).click();
    await expect(page).toHaveURL(/\/pacing$/);
    await expect(page.locator('table[aria-label="Pacing by account"]')).toBeVisible();
    await expect(nav(page).getByRole("button", { name: "Pacing", exact: true })).toHaveAttribute("aria-current", "page");
    await nav(page).getByRole("button", { name: "Overview", exact: true }).click();
    await expect(page).toHaveURL(/\/overview$/);
    await expect(page.getByRole("heading", { name: /Pacing snapshot/ })).toBeVisible();
  });

  test("the Pacing header is unchanged (no Overview link buttons)", async ({ page }) => {
    await page.goto("/pacing");
    await expect(page.getByRole("group", { name: "External dashboards" })).toHaveCount(0);
    await expect(nav(page).getByRole("button", { name: /Budget Sheet/ })).toBeVisible();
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
        const tops = (sel: string) => new Set([...document.querySelectorAll(sel)].map((e) => Math.round(e.getBoundingClientRect().top))).size;
        const card = document.querySelector(".wd-xtab-card") as HTMLElement;
        return {
          doc: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          kpiRows: tops(".wd-kpis--seven .wd-kpi"),
          categoryRows: tops('[data-testid="category-card"]'),
          managerRows: tops('[data-testid="manager-card"]'),
          // any horizontal scroll must live inside the table container, never on the page
          tableOk: card.scrollWidth <= card.clientWidth || getComputedStyle(card).overflowX !== "visible",
        };
      });
      expect(m, `${width}x${height}`).toEqual({ doc: 0, kpiRows: 1, categoryRows: 1, managerRows: 1, tableOk: true });
    }
    expect(errors).toEqual([]);
  });
});
