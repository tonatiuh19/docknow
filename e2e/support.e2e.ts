import { expect, test, type Page, type Route } from "@playwright/test";

/**
 * Support chat UI: launcher → panel → streamed reply → confirm card → hand-off banner.
 * The assistant API is mocked with page.route (SSE bodies), so this runs without an LLM key
 * and writes nothing to the database. Server behaviour is covered by
 * api/supportAssistant.handlers.test.ts.
 */

const CHAT = {
  id: "chatE2Eabc12345",
  title: "Help",
  status: "active",
  ticket_number: null,
  ticket_status: null,
  last_message_at: new Date().toISOString(),
  created_at: new Date().toISOString(),
};

const frame = (event: string, data: unknown) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;

function sseBody(events: [string, unknown][]) {
  return events.map(([e, d]) => frame(e, d)).join("") + frame("done", {});
}

type Sent = { message?: string; action?: { id: string; decision: string }; chat_id?: string; context?: any };

async function mockSupport(page: Page) {
  const sent: Sent[] = [];
  let msgId = 1;
  await page.route("**/api/support/assistant/status", (r) =>
    r.fulfill({ json: { success: true, data: { enabled: true, persona_name: "Sofía" } } }),
  );
  await page.route("**/api/support/assistant/chats", (r) => r.fulfill({ json: { success: true, data: { chats: [] } } }));
  await page.route("**/api/support/assistant/chats/*", (r) =>
    r.fulfill({ json: { success: true, data: { chat: CHAT, messages: [], actions: [] } } }),
  );
  await page.route("**/api/support/assistant/chats/*/resume", (r) =>
    r.fulfill({ json: { success: true, data: { chat: { ...CHAT, status: "active" } } } }),
  );
  await page.route("**/api/support/assistant/messages", async (route: Route) => {
    const body = route.request().postDataJSON() as Sent;
    sent.push(body);
    const events: [string, unknown][] = [["chat", CHAT]];
    if (body.action) {
      events.push(
        ["action_update", { id: body.action.id, status: body.action.decision === "confirm" ? "confirmed" : "declined", result: { requested: true, booking_id: 501, conversation_page: "/reservations/501/conversation" } }],
        ["assistant_message", { id: ++msgId, body: "Sent! The marina will review it." }],
      );
    } else {
      events.push(["user_message", { id: ++msgId, body: body.message }]);
      const text = String(body.message || "").toLowerCase();
      if (text.includes("cancel")) {
        events.push(
          ["status", { phase: "tool", tool: "request_booking_cancellation" }],
          ["action", {
            id: "actE2E1",
            tool: "request_booking_cancellation",
            status: "pending",
            preview: { kind: "request_booking_cancellation", booking_id: 501, marina: "Marina Costa", check_in: "2027-01-10", check_out: "2027-01-14", total: 820, currency: "USD", reason: "Weather" },
          }],
          ["delta", { text: "Here's the request. " }],
          ["assistant_message", { id: ++msgId, body: "Here's the request. Tap **Confirm** to send it.", action_ids: ["actE2E1"] }],
        );
      } else if (text.includes("person")) {
        events.push(
          ["handoff", { kind: "ticket", ticket_number: "TKT-E2E" }],
          ["assistant_message", { id: ++msgId, body: "I've brought in the team." }],
        );
      } else {
        events.push(
          ["status", { phase: "thinking" }],
          ["delta", { text: "Hi! " }],
          ["delta", { text: "La Paz has **3 marinas**. See [Discover](/discover)." }],
          ["assistant_message", { id: ++msgId, body: "Hi! La Paz has **3 marinas**. See [Discover](/discover)." }],
        );
      }
    }
    await route.fulfill({ status: 200, headers: { "content-type": "text/event-stream; charset=utf-8" }, body: sseBody(events) });
  });
  return sent;
}

async function openChat(page: Page) {
  await page.getByTestId("support-launcher").click();
  const panel = page.getByTestId("support-chat-panel");
  await expect(panel).toBeVisible();
  return panel;
}

async function ask(page: Page, text: string) {
  await page.getByTestId("support-input").fill(text);
  await page.getByTestId("support-send").click();
}

test.describe("support chat", () => {
  test("opens from the bubble with an honest AI disclosure", async ({ page }) => {
    await mockSupport(page);
    await page.goto("/");
    const panel = await openChat(page);
    await expect(page.getByTestId("support-disclosure")).toHaveText("AI assistant · a person can step in anytime");
    // The disclosure is never cut off with an ellipsis.
    const clipped = await page.getByTestId("support-disclosure").evaluate((el) => el.scrollWidth > el.clientWidth + 1);
    expect(clipped).toBe(false);
    await expect(panel.getByText("Hi! I'm Sofía.")).toBeVisible();
    await expect(page.getByTestId("support-suggestion").first()).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
  });

  test("streams a reply and renders safe markdown", async ({ page }) => {
    const sent = await mockSupport(page);
    await page.goto("/discover");
    await openChat(page);
    await ask(page, "Marinas in La Paz?");
    await expect(page.getByTestId("support-msg-user").last()).toContainText("Marinas in La Paz?");
    const reply = page.getByTestId("support-msg-assistant").last();
    await expect(reply).toContainText("La Paz has 3 marinas");
    await expect(reply.locator("strong")).toHaveText("3 marinas");
    await expect(reply.getByRole("link", { name: "Discover" })).toHaveAttribute("href", "/discover");
    expect(sent[0].context).toMatchObject({ path: "/discover" });
  });

  test("an action runs only after Confirm", async ({ page }) => {
    const sent = await mockSupport(page);
    await page.goto("/");
    await openChat(page);
    await ask(page, "Please cancel booking 501");
    const card = page.getByTestId("support-action-card");
    await expect(card).toBeVisible();
    await expect(card).toContainText("Ask the marina to cancel booking #501?");
    await expect(card).toContainText("Marina Costa");
    expect(sent.filter((s) => s.action)).toHaveLength(0);

    await page.getByTestId("support-action-confirm").click();
    await expect(card).toContainText("Done");
    await expect(page.getByTestId("support-action-confirm")).toHaveCount(0);
    expect(sent.at(-1)?.action).toEqual({ id: "actE2E1", decision: "confirm" });
    await expect(page.getByTestId("support-msg-assistant").last()).toContainText("Sent!");
  });

  test("hand-off shows the team banner and a way back", async ({ page }) => {
    await mockSupport(page);
    await page.goto("/");
    await openChat(page);
    await ask(page, "I want to talk to a person");
    const banner = page.getByTestId("support-handoff");
    await expect(banner).toBeVisible();
    await expect(banner).toContainText("TKT-E2E");
    await expect(page.getByTestId("support-input")).toHaveAttribute("placeholder", "Write to the DockNow team…");
    await banner.getByRole("button", { name: "Back to Sofía" }).click();
    await expect(banner).toBeHidden();
  });

  test("full screen on phones, a popover on desktop", async ({ page, isMobile }) => {
    await mockSupport(page);
    await page.goto("/");
    const panel = await openChat(page);
    const vw = page.viewportSize()!.width;
    // Wait for the spring entrance (scale 0.97 → 1) to settle before measuring.
    const width = async () => Math.round((await panel.boundingBox())!.width);
    if (isMobile) {
      await expect.poll(width).toBe(vw);
      await expect(page.getByTestId("support-launcher")).toBeHidden();
    } else {
      // 400px popover; the panel sits inside its 1px border.
      await expect.poll(width).toBeGreaterThanOrEqual(396);
      expect(await width()).toBeLessThanOrEqual(400);
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test("the bubble stays out of the way on sign-in and /support", async ({ page }) => {
    await mockSupport(page);
    await page.goto("/sign-in");
    await expect(page.getByRole("heading", { name: "Welcome aboard" })).toBeVisible();
    await expect(page.getByTestId("support-launcher")).toHaveCount(0);
    await page.goto("/support");
    await expect(page.getByTestId("support-chat-panel")).toBeVisible();
    await expect(page.getByTestId("support-launcher")).toHaveCount(0);
  });
});
