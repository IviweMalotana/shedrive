import { expect, test } from "@playwright/test";
import { completeStepUp, login, settle } from "./helpers";

test("OTP sign-in and sign-out", async ({ page }) => {
  await login(page, "0820000001");
  await expect(page.getByText("Thandi", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);
});

test("a protected page redirects to sign-in", async ({ page }) => {
  await page.goto("/account/security");
  await expect(page).toHaveURL(/\/login\?next=%2Faccount%2Fsecurity/);
});

test("releasing escrow requires a step-up, then succeeds", async ({ page }) => {
  await login(page, "0820000005");
  await page.goto("/deals/deal_polo");
  await settle(page);
  const advance = page.getByRole("button", { name: /Advance to funds released/i });
  await expect(advance).toBeEnabled();
  await advance.click();

  await expect(page).toHaveURL(/\/step-up/);
  await completeStepUp(page);

  await expect(page).toHaveURL(/\/deals\/deal_polo/);
  await page.getByRole("button", { name: /Advance to funds released/i }).click();
  await expect(page.getByText("FUNDS RELEASED").first()).toBeVisible();
});

test("uploads a document, scans and encrypts it, and serves it back", async ({ page }) => {
  await login(page, "0820000001");
  await page.goto("/deals/deal_polo");
  await settle(page);

  await page.locator('input[type="file"]').setInputFiles({
    name: "id.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.7\nSheDrive e2e document\n"),
  });
  await page.getByRole("button", { name: "Upload document" }).click();
  await expect(page.getByText("Uploaded, encrypted and queued for review.")).toBeVisible();

  const link = page.locator('a[href^="/api/documents/"]').last();
  await expect(link).toBeVisible();
  const href = await link.getAttribute("href");
  const response = await page.request.get(href!);
  expect(response.status()).toBe(200);
  expect((await response.body()).toString()).toContain("%PDF-1.7");
});

test("registers a passkey, then signs in with it", async ({ page }) => {
  await login(page, "0820000001");
  await page.goto("/account/security");
  await settle(page);

  const client = await page.context().newCDPSession(page);
  await client.send("WebAuthn.enable");
  const { authenticatorId } = (await client.send("WebAuthn.addVirtualAuthenticator", {
    options: {
      protocol: "ctap2",
      transport: "internal",
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  })) as { authenticatorId: string };

  await page.getByRole("button", { name: "Add a passkey" }).click();
  await expect(page.getByText("Passkey added.")).toBeVisible({ timeout: 20_000 });

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);
  await settle(page);
  await page.getByLabel("Mobile number").fill("0820000001");
  await page.getByRole("button", { name: "Use a passkey instead" }).click();
  await page.waitForURL((url) => url.pathname === "/", { timeout: 20_000 });
  await expect(page.getByText("Thandi", { exact: true })).toBeVisible();

  await client.send("WebAuthn.removeVirtualAuthenticator", { authenticatorId });
});

test("an admin review decision requires a step-up, then saves", async ({ page }) => {
  await login(page, "0820000005");
  await page.goto("/admin/review");
  await settle(page);
  await expect(page.getByRole("heading", { name: "Review queue" })).toBeVisible();

  const reason = "Blocked in E2E review";
  const note = page.getByPlaceholder("Reason (required, recorded in the audit log)").first();
  await note.fill(reason);
  await page.getByRole("button", { name: "Block", exact: true }).first().click();
  await expect(page).toHaveURL(/\/step-up/);

  await completeStepUp(page);
  await expect(page).toHaveURL(/\/admin\/review/);

  const noteAgain = page.getByPlaceholder("Reason (required, recorded in the audit log)").first();
  await noteAgain.fill(reason);
  await page.getByRole("button", { name: "Block", exact: true }).first().click();
  await expect(page.getByText(`Last decision by usr_admin: ${reason}`).first()).toBeVisible();
});
