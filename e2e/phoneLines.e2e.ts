import { expect, test, type Page } from "@playwright/test";

/**
 * /admin/support/phone-lines (DockNow platform admins). The API is mocked with page.route; the
 * page, Redux slice, dialogs and optimistic toggles are real.
 */
const DOCKNOW = "+19498765484";
const line = (over: Record<string, unknown> = {}) => ({
  id: 1,
  phone_e164: DOCKNOW,
  twilio_sid: "PN" + "a".repeat(32),
  label: "DockNow support (US)",
  default_locale: null,
  sms_enabled: true,
  voice_enabled: true,
  voice_engine: "classic",
  is_active: true,
  is_primary: true,
  webhooks_connected_at: null,
  created_at: "2026-12-01T00:00:00.000Z",
  webhook_status: "not_connected",
  used_by: null,
  capabilities: { sms: true, voice: true, mms: true },
  sms_routed_by_service: null,
  stats: { sms_chats_30d: 3, calls_30d: 1, open_tickets: 1, last_activity_at: "2026-12-14T10:00:00.000Z" },
  ...over,
});

async function signInAsPlatformAdmin(page: Page, isPlatformAdmin = true) {
  await page.addInitScript(() => localStorage.setItem("host_session_token", "e2e-host-token"));
  await page.route("**/api/host/me", (r) =>
    r.fulfill({ json: { success: true, host: { id: 31, email: "staff@docknow.test", full_name: "Marta Ríos", is_platform_admin: isPlatformAdmin ? 1 : 0, preferred_locale: "en" } } }),
  );
}

test.describe("admin phone lines", () => {
  test("connect, toggle and add a line", async ({ page }) => {
    await signInAsPlatformAdmin(page);
    const state = {
      lines: [line()],
      patches: [] as unknown[],
      connects: [] as unknown[],
      added: [] as unknown[],
      relayHealthy: true,
    };
    await page.route("**/api/support/admin/phone-lines", async (r) => {
      if (r.request().method() === "POST") {
        const body = r.request().postDataJSON();
        state.added.push(body);
        const created = line({ id: 2, phone_e164: "+15550002222", label: body.label, is_primary: false, default_locale: body.default_locale, stats: { sms_chats_30d: 0, calls_30d: 0, open_tickets: 0, last_activity_at: null } });
        state.lines.push(created);
        return r.fulfill({ status: 201, json: { success: true, data: created } });
      }
      return r.fulfill({
        json: {
          success: true,
          data: {
            lines: state.lines,
            available: state.lines.some((l) => l.id === 2)
              ? []
              : [
                  { sid: "PN" + "b".repeat(32), phone_e164: "+19497365644", friendly_name: "OFG", capabilities: { sms: true, voice: true, mms: true }, sms_target: "elsewhere", voice_target: "elsewhere", used_by: "www.ofgllc.com" },
                  { sid: "PN" + "c".repeat(32), phone_e164: "+15550002222", friendly_name: "Spare", capabilities: { sms: true, voice: true, mms: false }, sms_target: "none", voice_target: "none", used_by: null },
                ],
            twilio: { configured: true, reachable: true },
            phone_enabled: true,
            natural_voice: { healthy: state.relayHealthy, failures_15m: state.relayHealthy ? 0 : 3, calls_24h: 4 },
            webhooks: { sms: "https://www.docknow.com/api/webhooks/twilio/sms", voice: "https://www.docknow.com/api/webhooks/twilio/voice" },
          },
        },
      });
    });
    await page.route("**/api/support/admin/phone-lines/*", async (r) => {
      const body = r.request().postDataJSON();
      state.patches.push(body);
      const l = state.lines.find((x) => String(x.id) === r.request().url().split("/").pop())!;
      Object.assign(l, body);
      return r.fulfill({ json: { success: true, data: l } });
    });
    await page.route("**/api/support/admin/phone-lines/*/connect", async (r) => {
      state.connects.push(r.request().url());
      state.lines.forEach((l) => (l.webhook_status = "connected"));
      return r.fulfill({ json: { success: true, data: { webhook_status: "connected", sms_routed_by_service: null } } });
    });

    await page.goto("/admin/support/phone-lines");
    const card = page.getByTestId("phone-line-1");
    await expect(card).toContainText("+1 949 876 5484");
    await expect(card).toContainText("Primary");
    await expect(card.getByTestId("phone-line-status")).toHaveText("Not connected");
    await expect(card).toContainText("1 open ticket");

    await card.getByTestId("phone-line-connect").click();
    await expect(page.getByText("Connected: texts and calls now reach the assistant")).toBeVisible();
    await expect(card.getByTestId("phone-line-status")).toHaveText("Connected");
    expect(state.connects).toHaveLength(1);

    // Natural voice: switch the engine; the classic option comes back selectable.
    const engine = card.getByTestId("phone-line-engine");
    await expect(engine.getByRole("radio", { name: "Classic" })).toHaveAttribute("aria-checked", "true");
    await engine.getByRole("radio", { name: "Natural" }).click();
    await expect.poll(() => state.patches).toContainEqual({ voice_engine: "natural" });
    await expect(engine.getByRole("radio", { name: "Natural" })).toHaveAttribute("aria-checked", "true");
    await expect(page.getByTestId("natural-voice-paused")).toHaveCount(0);

    await card.getByTestId("phone-line-voice").click();
    await expect.poll(() => state.patches).toContainEqual({ voice_enabled: false });
    await expect(engine.getByRole("radio", { name: "Classic" })).toBeDisabled();

    // Turning the line off asks first.
    await card.getByTestId("phone-line-active").click();
    await expect(page.getByRole("alertdialog")).toContainText("Turn off +1 949 876 5484?");
    await page.getByRole("button", { name: "Cancel" }).click();
    expect(state.patches).not.toContainEqual({ is_active: false });

    // Add: another app's number is disabled; the spare one is added and connected.
    await page.getByTestId("phone-lines-add").click();
    const list = page.getByTestId("phone-lines-available");
    await expect(list.getByRole("radio", { name: /Used by www\.ofgllc\.com/ })).toBeDisabled();
    await list.getByRole("radio", { name: /\+1 555 000 2222/ }).click();
    await page.getByLabel("Name").fill("Backup line");
    await page.getByRole("button", { name: "Add line" }).click();
    await expect(page.getByTestId("phone-line-2")).toContainText("Backup line");
    expect(state.added).toEqual([{ twilio_sid: "PN" + "c".repeat(32), label: "Backup line", default_locale: null }]);
    expect(state.connects).toHaveLength(2);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test("a tripped natural-voice breaker shows the paused banner", async ({ page }) => {
    await signInAsPlatformAdmin(page);
    await page.route("**/api/support/admin/phone-lines", (r) =>
      r.fulfill({
        json: {
          success: true,
          data: {
            lines: [line({ voice_engine: "natural", webhook_status: "connected" })],
            available: [],
            twilio: { configured: true, reachable: true },
            phone_enabled: true,
            natural_voice: { healthy: false, failures_15m: 3, calls_24h: 9 },
            webhooks: { sms: "https://www.docknow.com/api/webhooks/twilio/sms", voice: "https://www.docknow.com/api/webhooks/twilio/voice" },
          },
        },
      }),
    );
    await page.goto("/admin/support/phone-lines");
    await expect(page.getByTestId("natural-voice-paused")).toContainText("paused after 3 failed calls");
  });

  test("hosts who aren't DockNow staff can't see it", async ({ page }) => {
    await signInAsPlatformAdmin(page, false);
    await page.goto("/admin/support/phone-lines");
    await expect(page.getByText("Only DockNow platform admins can manage phone lines.")).toBeVisible();
  });
});
