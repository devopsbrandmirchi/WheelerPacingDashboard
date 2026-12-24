import { existsSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";

const HAS_SNAPSHOT = existsSync(join(process.cwd(), "src", "modules", "budgetSheet", "data", "budget-sheet.json"));
const SKIP_REASON = "Budget snapshot not generated (run `npm run import:budget`)";

/**
 * Sorting audit: every sortable header of every table shows a sort indicator, sorts ascending then descending on
 * successive clicks, and the visible rows really are in that order.
 */
const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

// Columns whose cell shows something other than the sorted value (badges / shortened URLs): only the toggle is checked.
const ORDER_NOT_CHECKED = /^(Notes|Warnings|Home Page|Pacing|Pacing %|Sheet row|Row)$/i;

function firstNumber(text: string): number | null {
  const m = text.replace(/\s+/g, " ").match(/-?\d[\d,]*(\.\d+)?/);
  return m ? Number(m[0].replace(/,/g, "")) : null;
}

async function cellTexts(table: Locator, columnIndex: number): Promise<string[]> {
  // body rows without the total row (one round trip: the campaign table has 1,644 rows)
  return table.evaluate(
    (el, idx) =>
      Array.from(el.querySelectorAll("tbody tr:not(.is-total)")).map((tr) => (tr.children[idx] as HTMLElement).innerText.trim()),
    columnIndex,
  );
}
async function auditTable(page: Page, label: string, minSortable = 2) {
  const table = page.locator(`table[aria-label="${label}"]:visible`);
  await expect(table, `${label} is visible`).toBeVisible();
  const headers = table.locator("thead th");
  const n = await headers.count();
  let sortable = 0;
  for (let i = 0; i < n; i++) {
    const th = headers.nth(i);
    const aria = await th.getAttribute("aria-sort");
    if (aria === null) continue; // not sortable
    sortable++;
    const name = ((await th.innerText()).replace(/\s+/g, " ").trim()) || `col ${i}`;
    await expect(th, `${label} / ${name}: indicator`).toHaveAttribute("data-sort", /^(idle|asc|desc)$/);

    await th.click();
    const first = await th.getAttribute("aria-sort");
    expect(first, `${label} / ${name}: first click`).toMatch(/^(ascending|descending)$/);
    const firstTexts = await cellTexts(table, i);
    await th.click();
    const second = await th.getAttribute("aria-sort");
    expect(second, `${label} / ${name}: second click reverses`).toBe(first === "ascending" ? "descending" : "ascending");
    const secondTexts = await cellTexts(table, i);
    // reversing the direction reverses the order of rows that have distinct values
    if (new Set(firstTexts).size > 1) expect(secondTexts.join("|"), `${label} / ${name}: order changed`).not.toBe(firstTexts.join("|"));

    if (ORDER_NOT_CHECKED.test(name)) continue;
    const isNumeric = (await th.getAttribute("class"))?.includes("is-right");
    for (const [dir, texts] of [
      [first, firstTexts],
      [second, secondTexts],
    ] as const) {
      const asc = dir === "ascending";
      let problem = "";
      if (isNumeric) {
        const nums = texts.map(firstNumber).filter((v): v is number => v !== null);
        for (let k = 1; k < nums.length && !problem; k++) {
          const ok = asc ? nums[k - 1] <= nums[k] : nums[k - 1] >= nums[k];
          if (!ok) problem = `row ${k}: ${nums[k - 1]} then ${nums[k]}`;
        }
      } else {
        const strs = texts.filter((t) => t !== "" && t !== "\u2014");
        for (let k = 1; k < strs.length && !problem; k++) {
          const c = collator.compare(strs[k - 1], strs[k]);
          if (!(asc ? c <= 0 : c >= 0)) problem = `row ${k}: "${strs[k - 1]}" then "${strs[k]}"`;
        }
      }
      expect(problem, `${label} / ${name}: rows are in ${dir} order`).toBe("");
    }
  }  expect(sortable, `${label}: sortable columns`).toBeGreaterThanOrEqual(minSortable);
  return sortable;
}

test.describe("sorting on every table", () => {
  test.setTimeout(240_000);
  test("Pacing page: all four tabs", async ({ page }) => {
    await page.goto("/pacing");
    // narrow the data (sorting code is the same for any row count; 1,644 campaign rows would make this test very slow)
    await page.getByRole("searchbox", { name: "Search" }).fill("Dealer 0");
    await expect(page.locator(".wd-count:visible")).not.toHaveText("112 of 112 accounts");
    await auditTable(page, "Pacing by account", 12);
    for (const [tab, label] of [
      ["By Category", "Pacing by category"],
      ["By Location", "Pacing by location"],
      ["By Campaign", "Pacing by campaign"],
    ] as const) {
      await page.getByRole("tab", { name: tab, exact: true }).click();
      await auditTable(page, label, 10);
    }
  });

  // The Overview manager x category matrix is not sortable (the reference design shows no sort controls); the Manager
  // Rollup table needs the git-ignored budget snapshot (`npm run import:budget`).
  test("Overview page: Manager Rollup tab", async ({ page }) => {
    test.skip(!HAS_SNAPSHOT, SKIP_REASON);
    await page.goto("/overview");
    await expect(page.getByRole("tablist", { name: "Overview views" })).toBeVisible();
    await page.getByRole("tab", { name: "Manager Rollup" }).click();
    await auditTable(page, "Manager rollup", 6);
  });

  test("Account inner pages: campaign table and the category / location breakdowns", async ({ page }) => {
    test.skip(!HAS_SNAPSHOT, SKIP_REASON);
    await page.goto("/overview/D001");
    const campaigns = await page.locator("table[aria-label$='campaigns']:visible").getAttribute("aria-label");
    await auditTable(page, campaigns!, 6);
    await page.getByRole("tab", { name: "By Category" }).click();
    await auditTable(page, "Category breakdown", 3);
    await page.getByRole("tab", { name: "By Location" }).click();
    await auditTable(page, "Location breakdown", 3);
  });

  test("a sortable header can be sorted from the keyboard and shows the idle indicator when not active", async ({ page }) => {
    await page.goto("/pacing");
    const table = page.locator('table[aria-label="Pacing by account"]:visible');
    const account = table.locator("thead th").first();
    await expect(table.locator("thead th").nth(1)).toHaveAttribute("data-sort", "idle");
    await account.focus();
    await page.keyboard.press("Enter");
    await expect(account).toHaveAttribute("aria-sort", "ascending");
    await page.keyboard.press("Enter");
    await expect(account).toHaveAttribute("aria-sort", "descending");
  });
});
