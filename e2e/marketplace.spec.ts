import { expect, test } from "@playwright/test";

test("homepage has the marketplace structure and featured cars", async ({ page }) => {
  await page.goto("/");

  // The car comes first: the hero image sits above the headline in the DOM.
  const imgTop = await page.locator(".hero-stage img").evaluate((el) => el.getBoundingClientRect().top);
  const headingTop = await page.locator(".hero-overlay h1").evaluate((el) => el.getBoundingClientRect().top);
  expect(imgTop).toBeLessThan(headingTop);

  await expect(page.getByRole("heading", { name: "Find your next car" })).toBeVisible();
  await expect(page.locator(".hero-tag")).toHaveText("Women-only car marketplace");
  await expect(page.getByRole("button", { name: "Search cars" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Featured cars" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "How SheDrive works" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Why buy with SheDrive" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Ready to sell your car?" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Start your listing" })).toBeVisible();

  // No leftover filler copy from the previous design.
  const body = await page.locator("body").innerText();
  expect(body).not.toMatch(/Cars with receipts|Four controlled steps|SHE · DRIVE|No\. 001 \/ ZA/i);
});

test("hero search filters by make and maximum price", async ({ page }) => {
  await page.goto("/");
  await page.getByPlaceholder("e.g. BMW, Ranger").fill("mercedes");
  await page.locator('select[name="max"]').selectOption("300000");
  await page.getByRole("button", { name: "Search cars" }).click();

  await expect(page).toHaveURL(/\/browse\?make=mercedes&max=300000/);
  await expect(page.getByText("1 of 4 cars")).toBeVisible();
  await expect(page.getByText("Mercedes-Benz C-Class").first()).toBeVisible();
  await expect(page.getByText("Dodge Viper")).toHaveCount(0);
});

test("browse quick filters narrow by province", async ({ page }) => {
  await page.goto("/browse");
  await expect(page.getByText("4 cars available")).toBeVisible();

  await page.getByRole("link", { name: "Cape Town" }).click();
  await expect(page).toHaveURL(/province=Western(%20|\+)Cape/);
  await expect(page.getByText("Mercedes-Benz C-Class").first()).toBeVisible();
  await expect(page.getByText("BMW 1 Series").first()).toBeVisible();
  await expect(page.getByText("Dodge Viper")).toHaveCount(0);
});

test("an empty search shows a reset path and clears back to all cars", async ({ page }) => {
  await page.goto("/browse?make=toyota");
  await expect(page.getByRole("heading", { name: "No cars match your search" })).toBeVisible();

  await page.getByRole("link", { name: "View all cars" }).click();
  await expect(page).toHaveURL(/\/browse$/);
  await expect(page.getByText("4 cars available")).toBeVisible();
});

test("a listing shows price, verified checks and inspection", async ({ page }) => {
  await page.goto("/browse");
  await page.waitForLoadState("networkidle").catch(() => undefined);
  await page.getByRole("link", { name: /BMW 1 Series/ }).first().click();

  await expect(page).toHaveURL(/\/listings\/lst_polo/);
  await expect(page.getByRole("heading", { name: "2019 BMW 1 Series" })).toBeVisible();
  await expect(page.getByText(/R\s*189\s*900/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "About this car" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "What we verified" })).toBeVisible();
  await expect(page.getByText("Independent inspection passed")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Start an escrow-protected offer" }),
  ).toBeVisible();
});
