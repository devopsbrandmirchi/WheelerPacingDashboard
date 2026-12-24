import { expect, test as setup } from "@playwright/test";
import { join } from "node:path";

const AUTH_FILE = join(process.cwd(), "tests", ".auth", "user.json");

setup("sign in as the Playwright user", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Username").fill(process.env.PLAYWRIGHT_USER ?? "playwright");
  await page.getByLabel("Password").fill(process.env.PLAYWRIGHT_PASSWORD ?? "playwright-test-pass");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/pacing$/);
  await expect(page.locator("table.wd-table")).toBeVisible();
  await page.context().storageState({ path: AUTH_FILE });
});
