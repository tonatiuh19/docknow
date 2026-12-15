import { expect, test } from "@playwright/test";

/**
 * Onboarding links DockNow's assistant texts to marinas (SMS / call / web chat).
 * The invite API is mocked; the sign-up wizard and its Redux prefill are real.
 */
const TOKEN = "e2eInviteToken_0123456789abcdef";

test.describe("marina onboarding invite link", () => {
  test("prefills the sign-up and shows the welcome banner", async ({ page }) => {
    await page.route(`**/api/marina-onboarding-invites/${TOKEN}`, (r) =>
      r.fulfill({
        json: {
          success: true,
          data: {
            kind: "new",
            contact_name: "Luis Mar",
            contact_email: "luis@marina.mx",
            contact_phone: "+52 612 555 0001",
            marina_name: "Marina Sol",
            city: "La Paz",
            state: "BCS",
            country: "Mexico",
            marina: null,
            completed: false,
            expires_at: new Date(Date.now() + 86400000).toISOString(),
          },
        },
      }),
    );
    await page.goto(`/become-a-member?invite=${TOKEN}`);
    const banner = page.getByTestId("onboarding-invite-banner");
    await expect(banner).toContainText("Welcome aboard, Luis! We filled in what you told us");
    // The prefill lands in the wizard state (saved to the on-device draft).
    await expect
      .poll(async () => page.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => /onboarding/i.test(k)))))
      .toContain("Marina Sol");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test("an expired link still lets them sign up", async ({ page }) => {
    await page.route(`**/api/marina-onboarding-invites/${TOKEN}`, (r) =>
      r.fulfill({ status: 404, json: { success: false, code: "onboarding_invite_not_found" } }),
    );
    await page.goto(`/become-a-member?invite=${TOKEN}`);
    await expect(page.getByTestId("onboarding-invite-banner")).toContainText("This link has expired");
  });
});
