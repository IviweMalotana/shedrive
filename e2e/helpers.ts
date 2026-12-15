import { expect, type Page } from "@playwright/test";

/** Wait for the page to finish loading and for React to hydrate interactive controls. */
export async function settle(page: Page) {
  await page.waitForLoadState("networkidle").catch(() => undefined);
  await page.waitForTimeout(600);
}

export async function login(page: Page, phone: string, next?: string) {
  await page.goto(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  await settle(page);
  await page.getByLabel("mobile number").fill(phone);
  await page.getByRole("button", { name: "send me a code" }).click();
  await expect(page.locator(".code").first()).toBeVisible({ timeout: 15_000 });
  const code = (await page.locator(".code").first().innerText()).trim();
  await page.getByLabel("your 6-digit code").fill(code);
  await page.getByRole("button", { name: "verify + sign in" }).click();
  await page.waitForURL((url) => url.pathname === (next ?? "/"), { timeout: 15_000 });
  await settle(page);
}

export async function completeStepUp(page: Page) {
  await settle(page);
  await page.getByRole("button", { name: "text me a code" }).click();
  await expect(page.locator(".code").first()).toBeVisible({ timeout: 15_000 });
  const code = (await page.locator(".code").first().innerText()).trim();
  await page.getByLabel("your 6-digit code").fill(code);
  await page.getByRole("button", { name: "that's me" }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/step-up"), { timeout: 15_000 });
  await settle(page);
}
