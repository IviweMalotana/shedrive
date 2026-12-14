import { expect, test, type Page } from "@playwright/test";

async function login(page: Page, phone: string) {
  await page.goto("/login");
  await page.getByLabel("Mobile number").fill(phone);
  await page.getByRole("button", { name: "Send me a code" }).click();
  const code = (await page.locator(".code").first().innerText()).trim();
  await page.getByLabel("6-digit code").fill(code);
  await page.getByRole("button", { name: "Verify and sign in" }).click();
  await page.waitForURL((url) => url.pathname === "/", { timeout: 15_000 });
}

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
  const advance = page.getByRole("button", { name: /Advance to funds released/i });
  await expect(advance).toBeEnabled();
  await page.waitForTimeout(1_000);
  await advance.click();

  await expect(page).toHaveURL(/\/step-up/);
  await page.waitForTimeout(1_000);
  await page.getByRole("button", { name: "Send a code to my phone" }).click();
  await expect(page.locator(".code").first()).toBeVisible({ timeout: 15_000 });
  const code = (await page.locator(".code").first().innerText()).trim();
  await page.getByLabel("6-digit code").fill(code);
  await page.getByRole("button", { name: "Confirm" }).click();

  await expect(page).toHaveURL(/\/deals\/deal_polo/);
  await page.getByRole("button", { name: /Advance to funds released/i }).click();
  await expect(page.getByText("FUNDS RELEASED").first()).toBeVisible();
});

test("uploads a document, scans and encrypts it", async ({ page }) => {
  await login(page, "0820000001");
  await page.goto("/deals/deal_polo");

  await page.locator('input[type="file"]').setInputFiles({
    name: "id.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.7\nSheDrive e2e document\n"),
  });
  await page.getByRole("button", { name: "Upload document" }).click();
  await expect(page.getByText("Uploaded, encrypted and queued for review.")).toBeVisible();
});

test("registers a passkey with a virtual authenticator", async ({ page }) => {
  await login(page, "0820000001");
  await page.goto("/account/security");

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

  await client.send("WebAuthn.removeVirtualAuthenticator", { authenticatorId });
});
