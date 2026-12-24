import { expect, test } from "@playwright/test";

const ROUTES = ["/", "/pacing", "/pacing/A001", "/overview", "/overview/D001", "/overview/managers/kavita", "/report", "/profile"];

test.describe("unauthenticated access", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  for (const route of ROUTES) {
    test(`${route} shows only the login page`, async ({ page }) => {
      await page.goto(route);
      await expect(page).toHaveURL(/\/login$/);
      await expect(page.getByRole("heading", { name: "Wheeler Search Pacing Dashboard" })).toBeVisible();
      await expect(page.getByLabel("Username")).toBeVisible();
      await expect(page.locator("table.wd-table")).toHaveCount(0);
      await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(0);
    });
  }

  test("a data request without a session is 401", async ({ request }) => {
    const response = await request.post("/api/feed/import");
    expect(response.status()).toBe(401);
  });

  test("login Cache-Control is private, no-store", async ({ request }) => {
    const response = await request.get("/login");
    expect(response.headers()["cache-control"]).toContain("private");
    expect(response.headers()["cache-control"]).toContain("no-store");
  });
});

test("signed-in Pacing response is private, no-store", async ({ request }) => {
  const response = await request.get("/pacing");
  expect(response.ok()).toBeTruthy();
  expect(response.headers()["cache-control"]).toContain("private");
  expect(response.headers()["cache-control"]).toContain("no-store");
});

test("Sign out returns to the login page", async ({ page }) => {
  await page.goto("/pacing");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/pacing");
  await expect(page).toHaveURL(/\/login$/);
});

test("Profile shows the signed-in username and role", async ({ page }) => {
  await page.goto("/pacing");
  await page.getByRole("link", { name: "Profile" }).click();
  await expect(page).toHaveURL(/\/profile$/);
  await expect(page.getByRole("heading", { name: "Profile" })).toBeVisible();
  await expect(page.getByText(process.env.PLAYWRIGHT_USER ?? "playwright", { exact: true })).toBeVisible();
  await expect(page.getByText("Employee")).toBeVisible();
  await expect(page.getByText("(emp)")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Update password" })).toBeVisible();
  await expect(page.getByLabel("Current password")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Add employee" })).toHaveCount(0);
  await page.getByRole("link", { name: "Back to Pacing" }).click();
  await expect(page).toHaveURL(/\/pacing$/);
});

test("Profile can update the signed-in password", async ({ page }) => {
  const username = process.env.PLAYWRIGHT_USER ?? "playwright";
  const original = process.env.PLAYWRIGHT_PASSWORD ?? "playwright-test-pass";
  const nextPassword = "playwright-updated-pass";
  let changed = false;

  try {
    await page.goto("/profile");
    await page.getByLabel("Current password").fill("wrong-password");
    await page.getByLabel("New password", { exact: true }).fill(nextPassword);
    await page.getByLabel("Confirm new password").fill(nextPassword);
    await page.getByRole("button", { name: "Update password" }).click();
    await expect(page.locator(".wd-profile__password").getByRole("alert")).toHaveText("Current password is incorrect.");

    await page.getByLabel("Current password").fill(original);
    await page.getByLabel("New password", { exact: true }).fill(nextPassword);
    await page.getByLabel("Confirm new password").fill("does-not-match");
    await page.getByRole("button", { name: "Update password" }).click();
    await expect(page.locator(".wd-profile__password").getByRole("alert")).toHaveText("The new passwords do not match.");

    await page.getByLabel("Current password").fill(original);
    await page.getByLabel("New password", { exact: true }).fill(nextPassword);
    await page.getByLabel("Confirm new password").fill(nextPassword);
    await page.getByRole("button", { name: "Update password" }).click();
    await expect(page.locator(".wd-profile__password").getByRole("status")).toHaveText("Password updated.");
    changed = true;

    await page.getByRole("button", { name: "Sign out" }).first().click();
    await expect(page).toHaveURL(/\/login$/);
    await page.locator("#username").fill(username);
    await page.locator("#password").fill(original);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.locator(".wd-login").getByRole("alert")).toHaveText("Invalid username or password.");

    await page.locator("#username").fill(username);
    await page.locator("#password").fill(nextPassword);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/pacing$/);

    await page.goto("/profile");
    await page.getByLabel("Current password").fill(nextPassword);
    await page.getByLabel("New password", { exact: true }).fill(original);
    await page.getByLabel("Confirm new password").fill(original);
    await page.getByRole("button", { name: "Update password" }).click();
    await expect(page.locator(".wd-profile__password").getByRole("status")).toHaveText("Password updated.");
    changed = false;
  } finally {
    if (changed) {
      await page.goto("/profile");
      if (page.url().includes("/login")) {
        await page.locator("#username").fill(username);
        await page.locator("#password").fill(nextPassword);
        await page.getByRole("button", { name: "Sign in" }).click();
        await expect(page).toHaveURL(/\/pacing$/);
        await page.goto("/profile");
      }
      await page.getByLabel("Current password").fill(nextPassword);
      await page.getByLabel("New password", { exact: true }).fill(original);
      await page.getByLabel("Confirm new password").fill(original);
      await page.getByRole("button", { name: "Update password" }).click();
      await expect(page.locator(".wd-profile__password").getByRole("status")).toHaveText("Password updated.");
    }
  }
});

test.describe("admin can add an emp manager", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("admin Profile can add an emp manager login", async ({ page }) => {
    const adminUser = process.env.PLAYWRIGHT_ADMIN_USER ?? "playwright-admin";
    const adminPassword = process.env.PLAYWRIGHT_ADMIN_PASSWORD ?? "playwright-admin-pass";
    const empUsername = "Playwright Emp Manager";
    const empPassword = "playwright-emp-manager-pass";

    await page.goto("/login");
    await page.locator("#username").fill(adminUser);
    await page.locator("#password").fill(adminPassword);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/pacing$/);

    await page.goto("/profile");
    await expect(page.getByText(adminUser, { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Add employee" })).toBeVisible();

    await page.locator("#empUsername").fill("playwright");
    await page.locator("#empPassword").fill(empPassword);
    await page.locator("#empConfirmPassword").fill(empPassword);
    await page.getByRole("button", { name: "Add employee" }).click();
    await expect(page.locator(".wd-profile__admin").getByRole("alert")).toHaveText("That username is already in use.");

    await page.locator("#empUsername").fill(empUsername);
    await page.locator("#empPassword").fill(empPassword);
    await page.locator("#empConfirmPassword").fill("does-not-match");
    await page.getByRole("button", { name: "Add employee" }).click();
    await expect(page.locator(".wd-profile__admin").getByRole("alert")).toHaveText("The passwords do not match.");

    await page.locator("#empUsername").fill(empUsername);
    await page.locator("#empPassword").fill(empPassword);
    await page.locator("#empConfirmPassword").fill(empPassword);
    await page.getByRole("button", { name: "Add employee" }).click();
    await expect(page.locator(".wd-profile__admin").getByRole("status")).toHaveText("Employee added.");
    await expect(page.locator(".wd-profile__emplist").getByText(empUsername, { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Sign out" }).first().click();
    await expect(page).toHaveURL(/\/login$/);
    await page.locator("#username").fill(empUsername);
    await page.locator("#password").fill(empPassword);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/pacing$/);
    await page.goto("/profile");
    await expect(page.getByText(empUsername, { exact: true })).toBeVisible();
    await expect(page.getByText("Employee")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Add employee" })).toHaveCount(0);
  });
});
