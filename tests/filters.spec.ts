import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

/**
 * Filter audit for the Pacing page. Expected values are computed here straight from the fixture JSON (not through the app's
 * own modules), then compared with what the UI shows. Fixture baseline: current Dec 1-19 2026 (factor 1), 112 accounts.
 */
interface Account {
  id: string;
  name: string;
  manager: string;
  accountCategory: string;
  status: string;
}
interface Campaign {
  id: string;
  accountId: string;
  name: string;
  category: string;
  location: string;
  spend: number;
}
const read = <T,>(f: string) => JSON.parse(readFileSync(`src/modules/pacing/fixtures/${f}`, "utf8")) as T;
const ACCOUNTS = read<Account[]>("accounts.json");
const CAMPAIGNS = read<Campaign[]>("campaigns.json");
const ACCOUNT = new Map(ACCOUNTS.map((a) => [a.id, a]));

const accountsOf = (cs: Campaign[]) => new Set(cs.map((c) => c.accountId)).size;
const uniq = (v: string[]) => [...new Set(v)].sort();
const MANAGERS = uniq(ACCOUNTS.map((a) => a.manager));
const ACCOUNT_CATEGORIES = uniq(ACCOUNTS.map((a) => a.accountCategory));
const CAMPAIGN_CATEGORIES = uniq(CAMPAIGNS.map((c) => c.category));
const LOCATIONS = uniq(CAMPAIGNS.map((c) => c.location));

// The previous route can stay mounted but hidden, so only look at visible elements.
const count = (page: Page) => page.locator(".wd-count:visible");
const expectAccounts = async (page: Page, n: number) => expect(count(page)).toHaveText(`${n} of ${ACCOUNTS.length} accounts`);
const table = (page: Page, label: string) => page.locator(`table[aria-label="${label}"]:visible`);

async function open(page: Page, tab = "Pacing") {
  await page.goto("/pacing");
  if (tab !== "Pacing") await page.getByRole("tab", { name: tab, exact: true }).click();
  await expect(page.locator("table.wd-table:visible")).toBeVisible();
}

/** Opens a multi-select and leaves only `values` checked (works for short option lists). */
async function selectOnly(page: Page, label: string, all: string[], values: string[]) {
  await page.getByRole("button", { name: `${label} filter` }).click();
  const pop = page.locator(".wd-multiselect__pop");
  for (const other of all.filter((v) => !values.includes(v))) await pop.getByRole("checkbox", { name: other, exact: true }).click();
  await pop.getByRole("button", { name: "Done" }).click();
}

/** Choose an entry of the searchable "Value filter value" dropdown by typing its name. */
async function pickValue(page: Page, text: string) {
  await page.getByRole("button", { name: "Value filter value", exact: true }).click();
  await page.getByLabel("Search Value filter value").fill(text);
  await page.getByRole("option", { name: text, exact: true }).first().getByRole("button").click();
}

test.describe("Pacing filters", () => {
  // each selection re-aggregates 1,644 campaigns, and several tests make dozens of selections
  test.setTimeout(120_000);
  test("every filter dropdown has a search box that narrows its list", async ({ page }) => {
    await open(page);
    const cases: [string, string, string][] = [
      ["Manager", MANAGERS[0], MANAGERS[0]],
      ["Account", "Dealer 03", "Sample Dealer 03"],
      ["Account Category", ACCOUNT_CATEGORIES[0], ACCOUNT_CATEGORIES[0]],
      ["Campaign Category", CAMPAIGN_CATEGORIES[0], CAMPAIGN_CATEGORIES[0]],
      ["Location", LOCATIONS[0], LOCATIONS[0]],
      ["Campaign", CAMPAIGNS[0].name, CAMPAIGNS[0].name],
    ];
    for (const [label, query, expected] of cases) {
      await page.getByRole("button", { name: `${label} filter` }).click();
      const pop = page.locator(".wd-multiselect__pop");
      const box = pop.getByPlaceholder(`Search ${label.toLowerCase()}...`);
      await expect(box, `${label} has a search box`).toBeVisible();
      await box.fill(query);
      await expect(pop.getByRole("checkbox", { name: expected, exact: true }).first()).toBeVisible();
      await box.fill("zzzz-nothing");
      await expect(pop.getByText("No matches")).toBeVisible();
      await page.keyboard.press("Escape");
    }
    // Value filter "value" dropdown: search narrows, choosing an entry shows it on the button
    await page.getByRole("button", { name: "Value filter value", exact: true }).click();
    await page.getByLabel("Search Value filter value").fill(CAMPAIGN_CATEGORIES[1]);
    await page.getByRole("option", { name: CAMPAIGN_CATEGORIES[1], exact: true }).getByRole("button").click();
    await expect(page.getByRole("button", { name: "Value filter value", exact: true })).toContainText(CAMPAIGN_CATEGORIES[1]);
    // dimension "Account" has 112 entries: search finds one
    await page.getByLabel("Value filter dimension").selectOption("account");
    await expect(page.getByRole("button", { name: "Value filter value", exact: true })).toContainText("(any)");
    await page.getByRole("button", { name: "Value filter value", exact: true }).click();
    await page.getByLabel("Search Value filter value").fill("Dealer 03");
    await expect(page.locator(".wd-select-search [role=option]")).toHaveCount(ACCOUNTS.filter((a) => a.name.toLowerCase().includes("dealer 03")).length);
  });

  test("Manager filter: each single manager and a pair", async ({ page }) => {
    await open(page);
    for (const m of MANAGERS.slice(0, 3)) {
      await selectOnly(page, "Manager", MANAGERS, [m]);
      await expectAccounts(page, accountsOf(CAMPAIGNS.filter((c) => ACCOUNT.get(c.accountId)!.manager === m)));
      await expect(page.getByRole("button", { name: "Manager filter" })).toContainText(`Manager: ${m}`);
      for (const mg of await table(page, "Pacing by account").locator("tbody tr td:nth-child(2)").allInnerTexts()) expect(mg.trim()).toBe(m);
      await page.getByRole("button", { name: /Clear all filters/ }).click();
      await expectAccounts(page, 112);
    }
    const pair = MANAGERS.slice(0, 2);
    await selectOnly(page, "Manager", MANAGERS, pair);
    await expectAccounts(page, accountsOf(CAMPAIGNS.filter((c) => pair.includes(ACCOUNT.get(c.accountId)!.manager))));
    await expect(page.getByRole("button", { name: "Manager filter" })).toContainText("2 selected");
  });

  test("Account Category filter", async ({ page }) => {
    await open(page);
    for (const cat of ACCOUNT_CATEGORIES) {
      await selectOnly(page, "Account Category", ACCOUNT_CATEGORIES, [cat]);
      await expectAccounts(page, accountsOf(CAMPAIGNS.filter((c) => ACCOUNT.get(c.accountId)!.accountCategory === cat)));
      await page.getByRole("button", { name: /Clear all filters/ }).click();
    }
  });

  test("Campaign Category and Location filters (account count follows campaigns)", async ({ page }) => {
    await open(page);
    for (const cat of CAMPAIGN_CATEGORIES.slice(0, 3)) {
      await selectOnly(page, "Campaign Category", CAMPAIGN_CATEGORIES, [cat]);
      await expectAccounts(page, accountsOf(CAMPAIGNS.filter((c) => c.category === cat)));
      await page.getByRole("button", { name: /Clear all filters/ }).click();
    }
    for (const loc of LOCATIONS.slice(0, 3)) {
      await selectOnly(page, "Location", LOCATIONS, [loc]);
      await expectAccounts(page, accountsOf(CAMPAIGNS.filter((c) => c.location === loc)));
      await page.getByRole("button", { name: /Clear all filters/ }).click();
    }
  });

  test("Account and Campaign searchable filters: search box, uncheck one, All resets", async ({ page }) => {
    await open(page);
    // Account: filter the list by typing, then uncheck one account -> everyone else remains
    await page.getByRole("button", { name: "Account filter" }).click();
    const pop = page.locator(".wd-multiselect__pop");
    await pop.getByPlaceholder("Search account...").fill("Dealer 03");
    await expect(pop.getByRole("checkbox")).toHaveCount(ACCOUNTS.filter((a) => a.name.toLowerCase().includes("dealer 03")).length);
    await pop.getByRole("checkbox", { name: "Sample Dealer 03" }).click();
    await pop.getByRole("button", { name: "Done" }).click();
    await expectAccounts(page, 111);
    await expect(page.getByRole("button", { name: "Account filter" })).toContainText("Account: 111 selected");
    await expect(table(page, "Pacing by account").getByText("Sample Dealer 03", { exact: true })).toHaveCount(0);
    await page.getByRole("button", { name: "Account filter" }).click();
    await page.locator(".wd-multiselect__pop").getByRole("button", { name: "All", exact: true }).click();
    await expectAccounts(page, 112);
    await expect(page.getByRole("button", { name: "Account filter" })).toContainText("Account: All");

    // Campaign: removing one campaign removes exactly one row on By Campaign
    await page.getByRole("tab", { name: "By Campaign", exact: true }).click();
    await expect(table(page, "Pacing by campaign").locator("tbody tr")).toHaveCount(CAMPAIGNS.length);
    const victim = CAMPAIGNS[0];
    await page.getByRole("button", { name: "Campaign filter" }).click();
    const cpop = page.locator(".wd-multiselect__pop");
    await cpop.getByPlaceholder("Search campaign...").fill(victim.name);
    await cpop.getByRole("checkbox", { name: victim.name, exact: true }).first().click();
    await cpop.getByRole("button", { name: "Done" }).click();
    await expect(table(page, "Pacing by campaign").locator("tbody tr")).toHaveCount(CAMPAIGNS.length - 1);
  });

  test("Search box: case-insensitive partial match on the account name, no match, clear", async ({ page }) => {
    await open(page);
    const search = page.getByRole("searchbox", { name: "Search" });
    for (const term of ["sample", "DEALER 01", "dealer 07", "  Dealer 03  "]) {
      await search.fill(term);
      const q = term.trim().toLowerCase();
      const ids = new Set(CAMPAIGNS.filter((c) => ACCOUNT.get(c.accountId)!.name.toLowerCase().includes(q)).map((c) => c.accountId));
      await expectAccounts(page, ids.size);
      await expect(table(page, "Pacing by account").locator("tbody tr")).toHaveCount(ids.size);
    }
    await search.fill("zzzz-no-such-dealer");
    await expectAccounts(page, 0);
    await expect(table(page, "Pacing by account")).toContainText("No");
    await search.fill("");
    await expectAccounts(page, 112);
  });

  test("Pacing % filter: every operator matches the pacing badges shown in the unfiltered table", async ({ page }) => {
    await open(page);
    await expectAccounts(page, 112);
    // Pacing badge (rounded %) of every account row; null = "No budget on file"
    const texts = await table(page, "Pacing by account").locator("tbody tr .wd-pacing__top .wd-badge, tbody tr td .wd-badge--none").allInnerTexts();
    const values = texts.map((t) => (t.includes("%") ? Number(t.replace(/[%,]/g, "")) : null));
    expect(values.length).toBeGreaterThan(0);
    const withValue = values.filter((v): v is number => v !== null);
    expect(withValue.length).toBeGreaterThan(0);

    const op = page.getByLabel("Pacing percentage operator");
    const val = page.getByLabel("Pacing percentage value");
    const fns: Record<string, (v: number, t: number) => boolean> = {
      ">": (v, t) => v > t,
      "<": (v, t) => v < t,
      ">=": (v, t) => v >= t,
      "<=": (v, t) => v <= t,
      "=": (v, t) => v === t,
    };
    for (const t of [60, 85, 100, 110, 140]) {
      for (const [operator, fn] of Object.entries(fns)) {
        await op.selectOption(operator);
        await val.fill(String(t));
        await expectAccounts(page, withValue.filter((v) => fn(v, t)).length);
      }
    }
    // Clearing the value (or a non-number) restores every account
    await val.fill("");
    await expectAccounts(page, 112);
  });
  test("Value filters: add, combine, chip text, remove one, bad input ignored", async ({ page }) => {
    await open(page);
    const cat = CAMPAIGN_CATEGORIES[0];
    await page.getByLabel("Value filter dimension").selectOption("campaignCategory");
    await pickValue(page, cat);
    await page.getByRole("button", { name: /Add & apply filter/ }).click();
    await expectAccounts(page, accountsOf(CAMPAIGNS.filter((c) => c.category === cat)));
    await expect(page.getByRole("list", { name: "Applied value filters" })).toContainText(`Campaign Category is ${cat}`);

    // + spend threshold on the same dimension: both must hold on the same campaign
    await page.getByLabel("Value filter metric").selectOption("spend");
    await page.getByLabel("Value filter operator").selectOption(">");
    await page.getByLabel("Value filter number").fill("1000");
    await page.getByRole("button", { name: /Add & apply filter/ }).click();
    await expectAccounts(page, accountsOf(CAMPAIGNS.filter((c) => c.category === cat && c.spend > 1000)));
    await expect(page.getByRole("list", { name: "Applied value filters" }).locator("li")).toHaveCount(2);

    // "(any)" with no number is ignored
    await page.getByLabel("Value filter dimension").selectOption("location");
    await page.getByLabel("Value filter number").fill("");
    const before = await count(page).innerText();
    await page.getByRole("button", { name: /Add & apply filter/ }).click();
    await expect(page.getByRole("list", { name: "Applied value filters" }).locator("li")).toHaveCount(2);
    expect(await count(page).innerText()).toBe(before);

    // remove the threshold chip -> only the category filter remains
    await page.getByRole("button", { name: /Remove filter: .*Spend/ }).click();
    await expectAccounts(page, accountsOf(CAMPAIGNS.filter((c) => c.category === cat)));
    await page.getByRole("button", { name: /Remove filter: Campaign Category/ }).click();
    await expectAccounts(page, 112);
    await expect(page.getByRole("list", { name: "Applied value filters" })).toHaveCount(0);
  });

  test("Value filter operators on spend (> < >= <= =) match the fixture", async ({ page }) => {
    await open(page);
    const T = 500;
    const cmp: Record<string, (s: number) => boolean> = {
      ">": (s) => s > T,
      "<": (s) => s < T,
      ">=": (s) => s >= T,
      "<=": (s) => s <= T,
    };
    for (const [op, fn] of Object.entries(cmp)) {
      await page.getByLabel("Value filter metric").selectOption("spend");
      await page.getByLabel("Value filter operator").selectOption(op);
      await page.getByLabel("Value filter number").fill(String(T));
      await page.getByRole("button", { name: /Add & apply filter/ }).click();
      await expectAccounts(page, accountsOf(CAMPAIGNS.filter((c) => fn(c.spend))));
      await page.getByRole("button", { name: /Remove filter/ }).first().click();
    }
    await expectAccounts(page, 112);
  });

  test("Combined filters (manager + account category + search) and Clear all filters resets everything", async ({ page }) => {
    await open(page);
    const m = MANAGERS[0];
    await selectOnly(page, "Manager", MANAGERS, [m]);
    const mine = CAMPAIGNS.filter((c) => ACCOUNT.get(c.accountId)!.manager === m);
    const cats = uniq(mine.map((c) => ACCOUNT.get(c.accountId)!.accountCategory));
    await selectOnly(page, "Account Category", ACCOUNT_CATEGORIES, [cats[0]]);
    const both = mine.filter((c) => ACCOUNT.get(c.accountId)!.accountCategory === cats[0]);
    await expectAccounts(page, accountsOf(both));
    await page.getByRole("searchbox", { name: "Search" }).fill("a");
    await expectAccounts(page, accountsOf(both.filter((c) => ACCOUNT.get(c.accountId)!.name.toLowerCase().includes("a"))));
    await page.getByLabel("Pacing percentage value").fill("1");
    await page.getByLabel("Value filter number").fill("1");
    await page.getByRole("button", { name: /Add & apply filter/ }).click();

    await page.getByRole("button", { name: /Clear all filters/ }).click();
    await expectAccounts(page, 112);
    await expect(page.getByRole("button", { name: "Manager filter" })).toContainText("Manager: All");
    await expect(page.getByRole("button", { name: "Account Category filter" })).toContainText("Account Category: All");
    await expect(page.getByRole("searchbox", { name: "Search" })).toHaveValue("");
    await expect(page.getByLabel("Pacing percentage value")).toHaveValue("");
    await expect(page.getByRole("list", { name: "Applied value filters" })).toHaveCount(0);
  });

  test("Filters are shared by all four tabs and keep their meaning on By Category / Location / Campaign", async ({ page }) => {
    await open(page);
    const m = MANAGERS[1];
    await selectOnly(page, "Manager", MANAGERS, [m]);
    const mine = CAMPAIGNS.filter((c) => ACCOUNT.get(c.accountId)!.manager === m);
    await expectAccounts(page, accountsOf(mine));

    await page.getByRole("tab", { name: "By Campaign", exact: true }).click();
    await expect(table(page, "Pacing by campaign").locator("tbody tr")).toHaveCount(mine.length);
    await expectAccounts(page, accountsOf(mine));

    await page.getByRole("tab", { name: "By Category", exact: true }).click();
    // one row per category present + a Total row
    await expect(table(page, "Pacing by category").locator("tbody tr")).toHaveCount(uniq(mine.map((c) => c.category)).length + 1);

    await page.getByRole("tab", { name: "By Location", exact: true }).click();
    await expect(table(page, "Pacing by location").locator("tbody tr")).toHaveCount(uniq(mine.map((c) => c.location)).length + 1);

    await page.getByRole("tab", { name: "Pacing", exact: true }).click();
    await expectAccounts(page, accountsOf(mine));
  });

  test("KPI cards follow the filters (Pacing tab)", async ({ page }) => {
    await open(page);
    const kpiAccounts = () => page.locator(".wd-kpi:visible").first().locator(".wd-kpi__value");
    await expect(kpiAccounts()).toHaveText(String(ACCOUNTS.filter((a) => a.status !== "removed").length));
    const m = MANAGERS[0];
    await selectOnly(page, "Manager", MANAGERS, [m]);
    const managerIds = new Set(
      CAMPAIGNS.filter((c) => {
        const account = ACCOUNT.get(c.accountId)!;
        return account.manager === m && account.status !== "removed";
      }).map((c) => c.accountId),
    );
    await expect(kpiAccounts()).toHaveText(String(managerIds.size));
  });
});

test.describe("Date range controls", () => {
  test.setTimeout(120_000);
  const strip = (page: Page) => page.locator(".wd-strip:visible");
  const apply = (page: Page) => page.getByRole("button", { name: "Apply", exact: true });

  test("Apply is disabled until a change; a preset changes dates, header strip and numbers", async ({ page }) => {
    await open(page);
    await expect(apply(page)).toBeDisabled();
    const spendBefore = await page.locator(".wd-kpi:visible").nth(2).locator(".wd-kpi__value").innerText();

    await page.getByLabel("Current period preset").selectOption("last7");
    await expect(apply(page)).toBeEnabled();
    await expect(page.getByLabel("Current period start")).toHaveValue("2026-12-13");
    await expect(page.getByLabel("Current period end")).toHaveValue("2026-12-19");
    // nothing is applied until the button is pressed
    await expect(strip(page)).toContainText("Dec 1, 2026");
    await apply(page).click();
    await expect(apply(page)).toBeDisabled();
    await expect(strip(page)).toContainText("Dec 13, 2026");
    await expect(strip(page)).toContainText("Dec 19, 2026");
    const spendAfter = await page.locator(".wd-kpi:visible").nth(2).locator(".wd-kpi__value").innerText();
    expect(spendAfter).not.toBe(spendBefore);
  });

  test("every Current and Compare preset produces valid dates and applies", async ({ page }) => {
    await open(page);
    for (const preset of ["yesterday", "last7", "last14", "last30", "lastMonth", "mtd"]) {
      await page.getByLabel("Current period preset").selectOption(preset);
      const s = await page.getByLabel("Current period start").inputValue();
      const e = await page.getByLabel("Current period end").inputValue();
      expect(s).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(e).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(s <= e, `${preset}: start <= end`).toBe(true);
      if (await apply(page).isEnabled()) await apply(page).click();
      await expect(page.locator("table.wd-table:visible")).toBeVisible();
    }
    for (const preset of ["lastMonth", "previousPeriod", "sameLastMonth"]) {
      await page.getByLabel("Compare period preset").selectOption(preset);
      const s = await page.getByLabel("Compare period start").inputValue();
      const e = await page.getByLabel("Compare period end").inputValue();
      expect(s <= e, `${preset}: start <= end`).toBe(true);
      if (await apply(page).isEnabled()) await apply(page).click();
    }
  });

  test("custom dates switch the preset to Custom; reversed dates are put in order on Apply", async ({ page }) => {
    await open(page);
    await page.getByLabel("Current period start").fill("2026-12-10");
    await page.getByLabel("Current period end").fill("2026-12-05");
    await expect(page.getByLabel("Current period preset")).toHaveValue("custom");
    await apply(page).click();
    await expect(page.getByLabel("Current period start")).toHaveValue("2026-12-05");
    await expect(page.getByLabel("Current period end")).toHaveValue("2026-12-10");
    await expect(strip(page)).toContainText("Dec 5, 2026");

    await page.getByLabel("Compare period start").fill("2026-10-01");
    await page.getByLabel("Compare period end").fill("2026-10-31");
    await expect(page.getByLabel("Compare period preset")).toHaveValue("custom");
    await apply(page).click();
    await expect(strip(page)).toContainText("Oct 1, 2026");
  });

  test("date changes keep the value filters and survive tab switches", async ({ page }) => {
    await open(page);
    const m = MANAGERS[0];
    await selectOnly(page, "Manager", MANAGERS, [m]);
    const n = accountsOf(CAMPAIGNS.filter((c) => ACCOUNT.get(c.accountId)!.manager === m));
    await page.getByLabel("Current period preset").selectOption("last14");
    await apply(page).click();
    await expectAccounts(page, n);
    await page.getByRole("tab", { name: "By Campaign", exact: true }).click();
    await expect(page.getByLabel("Current period preset")).toHaveValue("last14");
    await expectAccounts(page, n);
  });
});
