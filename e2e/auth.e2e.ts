import { expect, test, type Page, type Response } from "@playwright/test";
import { db, e2eEmail, rows } from "./db";

/**
 * Guest sign-in / sign-up: UI ↔ API ↔ database.
 * Existing account: the store test account (test@docknow.com, fixed code 123456).
 * New accounts: disposable delivered+e2e-…@resend.dev addresses; the dev API returns the code as
 * `debug_code` (development only), and global-teardown deletes these users afterwards.
 */

const TEST_EMAIL = "test@docknow.com";
const TEST_CODE = "123456";

const emailInput = (page: Page) => page.locator("#auth-email");
const otp = (page: Page) => page.getByRole("textbox", { name: "6-digit verification code" });

const api = (path: string, method = "POST") => (r: Response) =>
  r.url().includes(path) && r.request().method() === method;

async function submitEmail(page: Page, email: string) {
  await emailInput(page).fill(email);
  await page.getByRole("button", { name: "Continue", exact: true }).click();
}

/** Starts a brand-new sign-up through the UI and returns the code the API generated. */
async function startSignup(page: Page, email: string) {
  const sent = page.waitForResponse(api("/api/auth/signup/send-code"));
  await submitEmail(page, email);
  const res = await sent;
  expect(res.status(), "signup/send-code").toBe(200);
  const body = await res.json();
  expect(body.debug_code, "dev API exposes the code").toMatch(/^\d{6}$/);
  await expect(page.getByRole("heading", { name: "Check your inbox" })).toBeVisible();
  return body.debug_code as string;
}

test.describe("sign-in page shell", () => {
  test("renders the ocean, the pitch and the email step", async ({ page, isMobile }) => {
    await page.goto("/sign-in");
    await expect(page).toHaveTitle(/Sign in/);
    await expect(page.getByRole("heading", { name: "Welcome aboard" })).toBeVisible();
    await expect(emailInput(page)).toBeVisible();
    // Ocean scene is decorative only.
    await expect(page.locator("svg[aria-hidden]").first()).toBeAttached();
    if (isMobile) {
      await expect(page.getByRole("button", { name: "Back" }).first()).toBeVisible();
    } else {
      await expect(page.getByText("Instant slip booking at partner marinas")).toBeVisible();
    }
    // No horizontal scroll at any width.
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test("/sign-up opens in create-account mode", async ({ page }) => {
    await page.goto("/sign-up");
    await expect(page).toHaveTitle(/Create account/);
    await expect(page.getByRole("heading", { name: "Create your DockNow account" })).toBeVisible();
  });

  test("email validation runs before any request", async ({ page }) => {
    let calls = 0;
    page.on("request", (r) => r.url().includes("/api/auth/") && calls++);
    await page.goto("/sign-in");
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await expect(page.getByText("Enter your email")).toBeVisible();
    await emailInput(page).fill("not-an-email");
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await expect(page.getByText("That doesn't look like an email")).toBeVisible();
    expect(calls).toBe(0);
  });

  test("Spanish switch translates the flow", async ({ page }) => {
    await page.goto("/sign-in");
    const es = page.getByRole("button", { name: "es", exact: true }).locator("visible=true").first();
    await es.click();
    await expect(es).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("button", { name: "Continuar", exact: true })).toBeVisible();
    await page.evaluate(() => localStorage.removeItem("docknow_guest_locale"));
  });
});

test.describe("existing guest: email code sign-in", () => {
  test("wrong code shakes and clears, right code signs in and returns", async ({ page }) => {
    await page.goto("/sign-in?returnTo=%2Fdiscover%3Fsort%3Dname");
    const check = page.waitForResponse(api("/api/auth/check-guest"));
    const send = page.waitForResponse(api("/api/auth/send-guest-code"));
    await submitEmail(page, TEST_EMAIL);
    expect((await check).status()).toBe(200);
    expect((await send).status()).toBe(200);
    await expect(page.getByText(`We sent a 6-digit code to ${TEST_EMAIL}`)).toBeVisible();
    await expect(page.getByText("Welcome back! We found your account.")).toBeVisible();

    // Resend is on a countdown right after sending.
    await expect(page.getByRole("button", { name: /Resend in/ })).toBeDisabled();

    // Wrong code → 401 invalid_code, message shown, field cleared.
    const bad = page.waitForResponse(api("/api/auth/verify-guest-code"));
    await otp(page).pressSequentially("000000");
    const badRes = await bad;
    expect(badRes.status()).toBe(401);
    expect((await badRes.json()).code).toBe("invalid_code");
    await expect(page.getByText("That code isn't right. Check the email and try again.")).toBeVisible();
    await expect(otp(page)).toHaveValue("");

    // Right code → signed in, success moment, then back to returnTo.
    const ok = page.waitForResponse(api("/api/auth/verify-guest-code"));
    await otp(page).pressSequentially(TEST_CODE);
    expect((await ok).status()).toBe(200);
    await expect(page.getByRole("heading", { name: /You're on board|Welcome aboard, / })).toBeVisible();
    await page.waitForURL(/\/discover\?sort=name$/);
    expect(await page.evaluate(() => localStorage.getItem("authToken"))).toBeTruthy();

    // Signed-in visitors skip the sign-in page.
    await page.goto("/sign-in?returnTo=%2Fdiscover");
    await page.waitForURL(/\/discover$/);
  });

  test("open-redirect returnTo is ignored", async ({ page }) => {
    await page.goto("/sign-in?returnTo=%2F%2Fevil.example.com");
    await submitEmail(page, TEST_EMAIL);
    await otp(page).pressSequentially(TEST_CODE);
    await page.waitForURL((u) => u.host === "localhost:8080" && u.pathname === "/discover");
  });
});

test.describe("new guest: verify first, then profile", () => {
  test("full sign-up creates a verified account matching the form", async ({ page }) => {
    const email = e2eEmail("signup");
    await page.goto("/sign-up");
    const code = await startSignup(page, email);
    await expect(page.getByText("New here? We'll create your account once your email is verified.")).toBeVisible();

    // Wrong code first.
    const bad = page.waitForResponse(api("/api/auth/signup/verify"));
    await otp(page).pressSequentially(code === "111111" ? "222222" : "111111");
    const badRes = await bad;
    expect(badRes.status()).toBe(401);
    expect((await badRes.json()).code).toBe("invalid_code");
    await expect(page.getByText("That code isn't right. Check the email and try again.")).toBeVisible();

    const ok = page.waitForResponse(api("/api/auth/signup/verify"));
    await otp(page).pressSequentially(code);
    const okRes = await ok;
    expect(okRes.status()).toBe(200);
    // The one-time token never leaves the store.
    expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain((await okRes.json()).signupToken);
    await expect(page.getByRole("heading", { name: "Almost there" })).toBeVisible();

    // Profile validation (no request until valid).
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText("Enter your name")).toBeVisible();
    await expect(page.getByText("Enter your phone number")).toBeVisible();
    await expect(page.getByText("Please confirm you're 18 or older")).toBeVisible();

    await page.getByLabel("Full name").fill("E2E Sailor");
    // Label → input association (a11y) + Mexican number: country comes from the phone.
    await page.getByLabel("Mobile phone").fill("+52 669 123 4567");
    await page.getByRole("checkbox").check();
    const complete = page.waitForResponse(api("/api/auth/signup/complete"));
    await page.getByRole("button", { name: "Create account" }).click();
    const res = await complete;
    expect(res.status()).toBe(201);
    const body = await res.json();
    expect(body).toMatchObject({ success: true, isNew: true });
    expect(body.token).toBeTruthy();
    await expect(page.getByRole("heading", { name: /You're on board|Welcome aboard, / })).toBeVisible();
    await page.waitForURL(/\/discover/);

    // Backend truth.
    const [user] = await rows<Record<string, unknown>>(
      "SELECT full_name, email_verified, auth_provider, phone, phone_code, country_code, preferred_locale FROM users WHERE email = ?",
      [email],
    );
    expect(user).toMatchObject({
      full_name: "E2E Sailor",
      email_verified: 1,
      auth_provider: "email_otp",
      phone: "6691234567",
      phone_code: "+52",
      country_code: "MX",
      preferred_locale: "en",
    });
    const [codeRow] = await rows<Record<string, unknown>>(
      "SELECT verified_at, consumed_at, failed_attempts FROM guest_signup_codes WHERE email = ? ORDER BY id DESC LIMIT 1",
      [email],
    );
    expect(codeRow.verified_at).toBeTruthy();
    expect(codeRow.consumed_at).toBeTruthy();
    expect(codeRow.failed_attempts).toBe(1);

    // Same email again is now a sign-in, not a second account.
    await page.evaluate(() => localStorage.removeItem("authToken"));
    await page.goto("/sign-up");
    await submitEmail(page, email);
    await expect(page.getByText("Welcome back! We found your account.")).toBeVisible();
  });

  test("back to email keeps the code step honest", async ({ page }) => {
    const email = e2eEmail("back");
    await page.goto("/sign-in");
    await startSignup(page, email);
    await page.getByRole("button", { name: "Back" }).last().click();
    await expect(emailInput(page)).toBeVisible();
    // Sending again inside the cool-down still moves on (a valid code is already on its way).
    await submitEmail(page, email);
    await expect(page.getByRole("heading", { name: "Check your inbox" })).toBeVisible();
  });
});

test.describe("API hardening (contract)", () => {
  test("signup codes lock after 5 wrong tries", async ({ request }) => {
    const email = e2eEmail("lock");
    const sent = await request.post("/api/auth/signup/send-code", { data: { email } });
    expect(sent.status()).toBe(200);
    const { debug_code: code } = await sent.json();
    const wrong = code === "000000" ? "999999" : "000000";
    for (let i = 0; i < 5; i++) {
      const r = await request.post("/api/auth/signup/verify", { data: { email, code: wrong } });
      expect(r.status(), `attempt ${i + 1}`).toBe(401);
    }
    const locked = await request.post("/api/auth/signup/verify", { data: { email, code } });
    expect(locked.status()).toBe(429);
    expect((await locked.json()).code).toBe("too_many_attempts");
  });

  test("resend cool-down answers 429 with retryAfterSeconds", async ({ request }) => {
    const email = e2eEmail("cooldown");
    expect((await request.post("/api/auth/signup/send-code", { data: { email } })).status()).toBe(200);
    const again = await request.post("/api/auth/signup/send-code", { data: { email } });
    expect(again.status()).toBe(429);
    const body = await again.json();
    expect(body.code).toBe("cooldown");
    expect(body.retryAfterSeconds).toBeGreaterThan(0);
    expect(body.retryAfterSeconds).toBeLessThanOrEqual(60);
  });

  test("complete rejects a bad token, a minor and a taken email", async ({ request }) => {
    const bad = await request.post("/api/auth/signup/complete", {
      data: { signupToken: "nope", fullName: "X Y", phone: "6691234567", phoneCode: "+52", countryCode: "MX", adultConfirmed: true },
    });
    expect(bad.status()).toBe(401);
    expect((await bad.json()).code).toBe("signup_expired");

    const email = e2eEmail("minor");
    const { debug_code: code } = await (await request.post("/api/auth/signup/send-code", { data: { email } })).json();
    const { signupToken } = await (await request.post("/api/auth/signup/verify", { data: { email, code } })).json();
    const minor = await request.post("/api/auth/signup/complete", {
      data: { signupToken, fullName: "X Y", phone: "6691234567", phoneCode: "+52", countryCode: "MX", adultConfirmed: false },
    });
    expect(minor.status()).toBe(400);
    expect((await minor.json()).code).toBe("must_be_adult");

    const taken = await request.post("/api/auth/signup/send-code", { data: { email: TEST_EMAIL } });
    expect(taken.status()).toBe(409);
    expect((await taken.json()).code).toBe("email_exists");
  });

  test("legacy endpoints keep their shapes (mobile app)", async ({ request }) => {
    const check = await request.post("/api/auth/check-guest", { data: { email: TEST_EMAIL } });
    expect(check.status()).toBe(200);
    const body = await check.json();
    expect(body).toHaveProperty("success", true);
    expect(body).toHaveProperty("exists", true);
    expect(body).toHaveProperty("userId");
  });
});

/** Signs in the store test account on the sign-in page (any returnTo). */
async function signInTestAccount(page: Page) {
  await expect(page).toHaveURL(/\/sign-in\?/);
  await submitEmail(page, TEST_EMAIL);
  await otp(page).pressSequentially(TEST_CODE);
}

async function openNavSignIn(page: Page, isMobile: boolean) {
  if (isMobile) await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("button", { name: /^sign in$/i }).locator("visible=true").first().click();
}

/** First weekday ≥ 30 days out, + 3 nights: same month so one "Next month" press is enough. */
function stayDates() {
  const d = new Date();
  d.setDate(d.getDate() + 35);
  d.setDate(Math.min(d.getDate(), 20));
  const out = new Date(d);
  out.setDate(d.getDate() + 3);
  const iso = (x: Date) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
  const label = (x: Date) => x.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  return { checkIn: d, checkOut: out, iso, label };
}

test.describe("full-page sign-in returns the guest where they were", () => {
  test("navbar: back on the same Discover URL and scroll spot, no duplicate history entry", async ({ page, isMobile }) => {
    await page.goto("/discover?sort=name");
    await expect(page.getByTestId("marina-card").first()).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 1500));
    await page.waitForTimeout(300);
    const before = await page.evaluate(() => Math.round(window.scrollY));
    await openNavSignIn(page, isMobile);
    await expect(page).toHaveURL(/\/sign-in\?returnTo=%2Fdiscover%3Fsort%3Dname$/);
    await signInTestAccount(page);
    await page.waitForURL(/\/discover\?sort=name$/);
    await expect.poll(() => page.evaluate(() => Math.round(window.scrollY)), { timeout: 10_000 }).toBeGreaterThan(before - 80);
    expect(await page.evaluate(() => Math.round(window.scrollY))).toBeLessThan(before + 80);
    // Signed in: the navbar shows the account, not "Sign in".
    if (!isMobile) await expect(page.getByRole("button", { name: /^sign in$/i })).toHaveCount(0);
    // The sign-in page left no copy of /discover behind it.
    await page.goBack();
    await expect(page).not.toHaveURL(/\/discover\?sort=name$/);
    await expect(page).not.toHaveURL(/\/sign-in/);
  });

  test("protected page: redirected to sign in, then straight back", async ({ page }) => {
    await page.goto("/reservations?tab=upcoming");
    await expect(page).toHaveURL(/\/sign-in\?returnTo=%2Freservations%3Ftab%3Dupcoming$/);
    await signInTestAccount(page);
    await page.waitForURL(/\/reservations\?tab=upcoming$/);
    // Back never lands on the guard / sign-in page again.
    await page.goBack();
    await expect(page).not.toHaveURL(/\/sign-in|\/reservations/);
  });

  test("Message the marina: after signing in the message box is already open", async ({ page }) => {
    await page.goto("/discover/marina-topolobampo");
    await page.getByRole("button", { name: "Message the marina" }).locator("visible=true").first().click();
    await expect(page).toHaveURL(/\/sign-in\?returnTo=%2Fdiscover%2Fmarina-topolobampo$/);
    await signInTestAccount(page);
    await page.waitForURL(/\/discover\/marina-topolobampo$/);
    await expect(page.getByRole("dialog").getByText(/Ask .+ a question/)).toBeVisible();
  });

  test("leaving the sign-in page without signing in forgets the pending action", async ({ page }) => {
    await page.goto("/discover/marina-topolobampo");
    await page.getByRole("button", { name: "Message the marina" }).locator("visible=true").first().click();
    await expect(page).toHaveURL(/\/sign-in/);
    await page.getByRole("button", { name: "Back" }).locator("visible=true").first().click();
    await page.waitForURL(/\/discover\/marina-topolobampo$/);
    // Later sign-in (the marina page's slim header has no sign-in button): no surprise message box.
    await page.goto("/sign-in?returnTo=%2Fdiscover%2Fmarina-topolobampo");
    await signInTestAccount(page);
    await page.waitForURL(/\/discover\/marina-topolobampo$/);
    await page.waitForTimeout(1500);
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("Reserve: service, dates and slip survive sign-in and the booking flow opens", async ({ page, request }) => {
    const { checkIn, checkOut, iso, label } = stayDates();
    const search = await request.get(
      `/api/marinas/search?bookableOnly=true&checkIn=${iso(checkIn)}&checkOut=${iso(checkOut)}&limit=10`,
    );
    const slugs: string[] = (await search.json()).data.marinas.map((m: { slug: string }) => m.slug);
    test.skip(!slugs.includes("marina-topolobampo"), "fixture marina not bookable for these dates");

    await page.goto("/discover/marina-topolobampo");
    const visible = (l: ReturnType<Page["locator"]>) => l.locator("visible=true").first();
    await visible(page.getByRole("button", { name: /Marina Slip/ })).click();
    await visible(page.getByRole("button", { name: "Next month" })).click();
    await visible(page.getByRole("button", { name: label(checkIn), exact: true })).click();
    await visible(page.getByRole("button", { name: label(checkOut), exact: true })).click();
    const slip = visible(page.locator('h3:has-text("Choose your slip") + div button'));
    await slip.waitFor({ timeout: 20_000 }).catch(() => undefined);
    if (await slip.count()) await slip.click();

    await visible(page.getByRole("button", { name: "Reserve", exact: true })).click();
    await expect(page).toHaveURL(/\/sign-in\?returnTo=%2Fdiscover%2Fmarina-topolobampo$/);
    const pending = await page.evaluate(() => sessionStorage.getItem("docknow_pending_auth_action"));
    expect(JSON.parse(pending!).action).toMatchObject({ type: "book", checkIn: iso(checkIn), checkOut: iso(checkOut) });

    await signInTestAccount(page);
    await page.waitForURL(/\/discover\/marina-topolobampo$/);
    await expect(page.getByRole("heading", { name: "Select your vessel" })).toBeVisible();
    expect(await page.evaluate(() => sessionStorage.getItem("docknow_pending_auth_action"))).toBeNull();
  });

  test("Google-style sign-up missing a phone: 'Almost there' on the page, then back (photo/birth date untouched)", async ({ page, request }) => {
    // A signed-in guest without a phone, as a brand-new Google account would be.
    const email = e2eEmail("complete");
    const { debug_code: code } = await (await request.post("/api/auth/signup/send-code", { data: { email } })).json();
    const { signupToken } = await (await request.post("/api/auth/signup/verify", { data: { email, code } })).json();
    const { token } = await (
      await request.post("/api/auth/signup/complete", {
        data: { signupToken, fullName: "Gil Google", phone: "6691234567", phoneCode: "+52", countryCode: "MX", adultConfirmed: true },
      })
    ).json();
    await db().query(
      "UPDATE users SET phone = NULL, phone_code = NULL, date_of_birth = '1990-05-04', profile_image_url = 'https://example.com/a.png' WHERE email = ?",
      [email],
    );

    await page.goto("/sign-in");
    await page.evaluate((t) => localStorage.setItem("authToken", t), token);
    await page.goto("/sign-in?complete=1&returnTo=%2Fmessages");
    await expect(page.getByRole("heading", { name: "Almost there" })).toBeVisible();
    await expect(page.getByText("One last thing before we take you back.")).toBeVisible();
    await expect(page.getByLabel("Full name")).toHaveValue("Gil Google");
    await page.getByLabel("Mobile phone").fill("+52 55 1234 5678");
    await page.getByRole("checkbox").check();
    const saved = page.waitForResponse((r) => r.url().includes("/api/auth/complete-profile"));
    await page.getByRole("button", { name: "Create account" }).click();
    expect((await saved).status()).toBe(200);
    await expect(page.getByRole("heading", { name: /Welcome aboard, Gil/ })).toBeVisible();
    await page.waitForURL(/\/messages$/);

    const [u] = await rows<Record<string, unknown>>(
      "SELECT phone, phone_code, country_code, DATE_FORMAT(date_of_birth, '%Y-%m-%d') dob, profile_image_url FROM users WHERE email = ?",
      [email],
    );
    expect(u).toMatchObject({ phone: "5512345678", phone_code: "+52", country_code: "MX", dob: "1990-05-04", profile_image_url: "https://example.com/a.png" });
  });

  test("?complete=1 with nothing missing just goes back", async ({ page }) => {
    await page.goto("/sign-in?returnTo=%2Fmessages");
    await signInTestAccount(page);
    await page.waitForURL(/\/messages$/);
    await page.goto("/sign-in?complete=1&returnTo=%2Freservations");
    await page.waitForURL(/\/reservations$/);
  });
});
