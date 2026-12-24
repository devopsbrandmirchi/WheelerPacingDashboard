import { expect, test, type Page } from "@playwright/test";

const TABS = ["Pacing", "By Category", "By Location", "By Campaign"] as const;

async function open(page: Page, tab: (typeof TABS)[number] = "Pacing") {
  await page.goto("/pacing");
  if (tab !== "Pacing") await page.getByRole("tab", { name: tab, exact: true }).click();
  await expect(page.locator("table.wd-table")).toBeVisible();
}

const accountCount = (page: Page) => page.locator(".wd-count");

test("root redirects to /pacing and renders the header and navigation", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/pacing$/);
  await expect(page.getByRole("heading", { name: "Wheeler Search Pacing Dashboard" })).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Main" });
  for (const item of ["Overview", "Pacing", "Issues & Flags", "Report", "Budget Sheet"]) {
    await expect(nav.getByRole("button", { name: new RegExp(item) })).toBeVisible();
  }
  await expect(nav.getByRole("button", { name: "Pacing" })).toHaveAttribute("aria-current", "page");
});

test("the four sub-tabs switch the table and keep the shared filters", async ({ page }) => {
  await open(page);
  const headers: Record<string, string> = {
    Pacing: "Pacing by account",
    "By Category": "Pacing by category",
    "By Location": "Pacing by location",
    "By Campaign": "Pacing by campaign",
  };
  for (const tab of TABS) {
    await page.getByRole("tab", { name: tab, exact: true }).click();
    await expect(page.getByRole("tab", { name: tab, exact: true })).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("table.wd-table")).toHaveAttribute("aria-label", headers[tab]);
    await expect(page.getByLabel("Date range")).toBeVisible();
    await expect(page.getByRole("button", { name: /Clear all filters/ })).toBeVisible();
  }
});

test("Pacing tab shows the six KPI cards with fixture totals; other tabs do not", async ({ page }) => {
  await open(page);
  const cards = page.locator(".wd-kpi");
  await expect(cards).toHaveCount(6);
  await expect(cards.nth(0)).toContainText("104");
  await expect(cards.nth(1)).toContainText("$4,12,500");
  await expect(cards.nth(2)).toContainText("$2,09,281");
  await expect(cards.nth(3)).toContainText("48");
  await expect(cards.nth(4)).toContainText("50");
  await expect(cards.nth(5)).toContainText("6");
  await page.getByRole("tab", { name: "By Category", exact: true }).click();
  await expect(page.locator(".wd-kpi")).toHaveCount(0);
});

test("By Category has a Total row and the documented columns", async ({ page }) => {
  await open(page, "By Category");
  const heads = await page.locator("table.wd-table thead th").allInnerTexts();
  expect(heads.map((h) => h.replace(/\s+/g, " ").trim().toLowerCase())).toEqual(
    expect.arrayContaining(["category", "campaigns", "budget", "spend", "% of total", "pacing %", "clicks", "impressions", "cpc", "ctr", "conversions"]),
  );
  await expect(page.locator("table.wd-table tr.is-total")).toContainText("Total");
});

test("search and pacing % filters narrow the account count and Clear all restores it", async ({ page }) => {
  await open(page);
  await expect(accountCount(page)).toContainText("112 of 112 accounts");
  await page.getByPlaceholder("dealer name...").fill("Sample Dealer 1");
  await expect(accountCount(page)).not.toContainText("112 of 112");
  const searched = await accountCount(page).innerText();
  await page.getByLabel("Pacing percentage operator").selectOption({ index: 0 });
  await page.getByLabel("Pacing percentage value").fill("100");
  await expect(accountCount(page)).not.toHaveText(searched);
  await page.getByRole("button", { name: /Clear all filters/ }).click();
  await expect(accountCount(page)).toContainText("112 of 112 accounts");
  await expect(page.getByPlaceholder("dealer name...")).toHaveValue("");
});

test("filters are shared across tabs", async ({ page }) => {
  await open(page);
  await page.getByPlaceholder("dealer name...").fill("Sample Dealer 1");
  const text = await accountCount(page).innerText();
  await page.getByRole("tab", { name: "By Location", exact: true }).click();
  await expect(accountCount(page)).toHaveText(text);
  await expect(page.getByPlaceholder("dealer name...")).toHaveValue("Sample Dealer 1");
});

test("columns sort ascending/descending when the header is clicked", async ({ page }) => {
  await open(page);
  const names = () => page.locator("table.wd-table tbody tr td:first-child").allInnerTexts();
  await page.getByRole("columnheader", { name: /^Account/ }).click();
  const first = (await names()).map((n) => n.trim());
  const sorted = [...first].sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }));
  expect(first).toEqual(sorted);
  await page.getByRole("columnheader", { name: /^Account/ }).click();
  const second = (await names()).map((n) => n.trim());
  expect(second).toEqual([...sorted].reverse());
});

test("value filters can be added and removed", async ({ page }) => {
  await open(page);
  const before = await accountCount(page).innerText();
  await page.getByLabel("Value filter number").fill("50000");
  await page.getByRole("button", { name: /Add & apply filter/ }).click();
  const chips = page.getByLabel("Applied value filters").locator("li");
  await expect(chips).toHaveCount(1);
  await expect(accountCount(page)).not.toHaveText(before);
  await chips.first().getByRole("button", { name: /Remove filter/ }).click();
  await expect(chips).toHaveCount(0);
  await expect(accountCount(page)).toHaveText(before);
});

test("placeholder buttons are visual only and show a notice", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: /Export to Excel/ }).click();
  await expect(page.getByRole("status").filter({ hasText: "placeholder" })).toBeVisible();
});

for (const [w, h] of [
  [1720, 900],
  [1440, 900],
]) {
  test(`no horizontal page overflow at ${w}x${h} on every tab`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    for (const tab of TABS) {
      await open(page, tab);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${tab} @ ${w}x${h}`).toBeLessThanOrEqual(0);
    }
  });
}

// The previous route stays mounted but hidden (Activity), so only look at visible elements here.
const visibleCount = (page: Page) => page.locator(".wd-count:visible");

test("an account name opens its own inner page scoped to that account; Back returns to the rollup", async ({ page }) => {
  await open(page);
  await page.getByRole("link", { name: "Sample Dealer 01", exact: true }).click();
  await expect(page).toHaveURL(/\/pacing\/A001$/);
  await expect(page.getByRole("heading", { name: /Sample Dealer 01 . campaigns/ })).toBeVisible();
  await expect(page.getByRole("tab", { name: "By Campaign", exact: true })).toHaveAttribute("aria-selected", "true");
  await expect(visibleCount(page)).toHaveText("1 of 112 accounts");
  const accountCells = page.locator('table[aria-label="Pacing by campaign"]:visible tbody tr td:nth-child(2)');
  expect(await accountCells.count()).toBeGreaterThan(0);
  for (const text of await accountCells.allInnerTexts()) expect(text.trim()).toBe("Sample Dealer 01");

  await page.getByRole("tab", { name: "Pacing", exact: true }).click();
  await expect(page.locator('table[aria-label="Pacing by account"]:visible tbody tr')).toHaveCount(1);

  await page.getByRole("link", { name: "Back to account rollup" }).click();
  await expect(page).toHaveURL(/\/pacing$/);
  await expect(visibleCount(page)).toHaveText("112 of 112 accounts");

  await page.getByRole("link", { name: "Sample Dealer 01", exact: true }).click();
  await page.getByRole("link", { name: "Clear account filter" }).click();
  await expect(page).toHaveURL(/\/pacing$/);
});
