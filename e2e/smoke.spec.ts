import { test, expect } from "@playwright/test";

test("home page loads", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/.+/);
});

test("tools page loads", async ({ page }) => {
  await page.goto("/tools");
  await expect(page.locator("body")).toBeVisible();
});
