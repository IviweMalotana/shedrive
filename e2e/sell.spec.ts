import { expect, test } from "@playwright/test";
import { login } from "./helpers";

test("selling requires an account", async ({ page }) => {
  await page.goto("/sell");
  await expect(page).toHaveURL(/\/login\?next=%2Fsell/);
});

test("a verified seller can submit a car and gets a clear next-step list", async ({ page }) => {
  await login(page, "0820000001", "/sell");
  await expect(page.getByRole("heading", { name: "Tell us about the car." })).toBeVisible();

  await page.waitForTimeout(800);
  await page.getByRole("button", { name: "Run checks and submit" }).click();

  await expect(page.getByRole("heading", { name: "Your car is in the queue." })).toBeVisible();
  await expect(page.getByText("PENDING_REVIEW")).toBeVisible();
  await expect(page.getByText("Before this can go live")).toBeVisible();
  await expect(page.getByText("Independent inspection passed")).toBeVisible();
  await expect(page.getByText("Valid roadworthy certificate")).toBeVisible();
});

test("a stolen vehicle is blocked at submission with reasons", async ({ page }) => {
  await login(page, "0820000001", "/sell");
  await page.waitForTimeout(800);

  await page.getByLabel("VIN", { exact: true }).fill("JS2ZC43S0STOLEN99");
  await page.getByRole("button", { name: "Run checks and submit" }).click();

  await expect(page.getByRole("heading", { name: "We cannot list this car yet." })).toBeVisible();
  await expect(page.getByText("BLOCKED", { exact: false }).first()).toBeVisible();
  await expect(page.getByText(/Vehicle reported stolen/i).first()).toBeVisible();
});
