import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import crypto from "crypto";
import { db, fakeMysqlModule, hostToken, startApi, userToken, type ApiClient } from "./testHarness";
import { callTool, createFakeAnthropic, say } from "./supportTestKit";

vi.mock("mysql2/promise", () => fakeMysqlModule());
const sent: { to: string; subject: string }[] = [];
vi.mock("resend", () => ({
  Resend: class {
    emails = {
      send: vi.fn(async (m: { to: string; subject: string }) => {
        sent.push(m);
        return { id: "test" };
      }),
    };
  },
}));

process.env.SUPPORT_AI_API_KEY = "test-key";
delete process.env.SUPPORT_AI_MODEL;
delete process.env.SUPPORT_AI_ENABLED;

const fake = createFakeAnthropic();
const { client: fakeClient, script, calls: modelCalls } = fake;

let api: ApiClient;
beforeAll(async () => {
  api = await startApi();
  const mod: any = await import("./index");
  mod.__setSupportAiClientForTests(fakeClient);
}, 60_000);
afterAll(async () => api?.close());

let seq = 100;
beforeEach(() => {
  db.reset();
  sent.length = 0;
  fake.reset();
  seq += 1;
});

// ── Helpers ─────────────────────────────────────────────────────────────────
const visitorKey = () => crypto.randomBytes(24).toString("hex");
const visitorHash = (key: string) => crypto.createHash("sha256").update(`support-visitor:${key}`, "utf8").digest("hex");

function sse(text: string): { event: string; data: any }[] {
  return String(text)
    .split("\n\n")
    .filter((b) => b.startsWith("event:"))
    .map((b) => {
      const [e, d] = b.split("\n");
      return { event: e.slice("event: ".length), data: JSON.parse(d.slice("data: ".length)) };
    });
}

const chatRow = (over: Record<string, unknown> = {}) => ({
  id: 11,
  public_id: "chatPUBLICid12345",
  actor_type: "guest",
  status: "active",
  user_message_count: 0,
  ticket_id: null,
  ticket_number: null,
  ticket_status: null,
  title: "Hi",
  last_message_at: new Date().toISOString(),
  created_at: new Date().toISOString(),
  ...over,
});

/** A signed-in guest (resolveSupportActor + verifyGuestSession lookups). */
function asGuest(id: number, over: Record<string, unknown> = {}) {
  const row = { id, email: `user${id}@test.dev`, full_name: "Ana Sol", phone: null, phone_code: null, preferred_locale: "en", is_active: 1, ...over };
  db.on(/FROM users WHERE id = \? AND is_active = TRUE/, (v) => (Number(v[0]) === id ? [row] : []));
  db.on(/SELECT \* FROM users WHERE id = \?/, (v) => (Number(v[0]) === id ? [row] : []));
  return row;
}

function asHost(id: number, isPlatformAdmin: boolean) {
  const row = { id, email: `host${id}@test.dev`, full_name: "Marta Ríos", preferred_locale: "en", is_active: 1, is_platform_admin: isPlatformAdmin ? 1 : 0 };
  db.on(/FROM hosts WHERE id = \? AND is_active = TRUE/, (v) => (Number(v[0]) === id ? [row] : []));
}

/** New chats: the INSERT then the re-read by id. */
function newChat(over: Record<string, unknown> = {}) {
  db.on(/INSERT INTO support_chats/, { insertId: 11, affectedRows: 1 });
  db.on(/FROM support_chats c WHERE c\.id = \?/, [chatRow(over)]);
}

/** An existing chat the actor owns (supportFindChat matches on public_id + owner). */
function existingChat(over: Record<string, unknown> = {}) {
  const row = chatRow(over);
  db.on(/FROM support_chats c LEFT JOIN support_tickets t ON t\.id = c\.ticket_id WHERE c\.public_id = \?/, (v) =>
    v[0] === row.public_id ? [row] : [],
  );
  return row;
}

async function send(body: Record<string, unknown>, opts: { token?: string; visitor?: string } = {}) {
  const res = await api.request("POST", "/api/support/assistant/messages", {
    token: opts.token,
    body,
    headers: opts.visitor ? { "x-support-visitor": opts.visitor } : undefined,
  });
  return { ...res, events: typeof res.body === "string" ? sse(res.body) : [] };
}

const names = (events: { event: string }[]) => events.map((e) => e.event);

/** support_chat_messages INSERT values by column name. */
const msgCols = (values: unknown[]) => ({
  chat_id: values[0],
  external_id: values[1],
  role: values[2],
  body: values[3],
  api_content: values[4],
  meta: values[5],
});
const insertedMessages = () => db.find(/INSERT INTO support_chat_messages/).map((c) => msgCols(c.values));

// ── Status + identity ───────────────────────────────────────────────────────
describe("support assistant: status + identity", () => {
  it("status is public and names the persona", async () => {
    const res = await api.request("GET", "/api/support/assistant/status");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: { enabled: true, persona_name: "Sofía" } });
  });

  it("requires a session or a well-formed visitor key", async () => {
    expect((await api.request("GET", "/api/support/assistant/chats")).body.code).toBe("support_identity_required");
    const bad = await api.request("GET", "/api/support/assistant/chats", { headers: { "x-support-visitor": "short" } });
    expect(bad.status).toBe(401);
  });

  it("visitor chats are scoped by the hashed key, never the raw key", async () => {
    const key = visitorKey();
    const res = await api.request("GET", "/api/support/assistant/chats", { headers: { "x-support-visitor": key } });
    expect(res.status).toBe(200);
    const q = db.find(/FROM support_chats c LEFT JOIN support_tickets t/)[0];
    expect(q.sql).toContain("c.visitor_key_hash = ? AND c.actor_type = 'visitor'");
    expect(q.values).toEqual([visitorHash(key)]);
    expect(JSON.stringify(db.calls)).not.toContain(key);
  });

  it("a guest who signs in claims the chats started on that browser", async () => {
    const key = visitorKey();
    asGuest(seq);
    await api.request("GET", "/api/support/assistant/chats", { token: await userToken(seq), headers: { "x-support-visitor": key } });
    const claim = db.find(/UPDATE support_chats SET actor_type = 'guest', user_id = \?/)[0];
    expect(claim.values).toEqual([seq, visitorHash(key)]);
    const list = db.find(/FROM support_chats c LEFT JOIN support_tickets t/)[0];
    expect(list.sql).toContain("c.user_id = ? AND c.actor_type = 'guest'");
  });

  it("another person's chat id is a 404", async () => {
    asGuest(seq);
    existingChat();
    const res = await api.request("GET", "/api/support/assistant/chats/someoneElsesChat1", { token: await userToken(seq) });
    expect(res.status).toBe(404);
    expect(res.body.code).toBe("support_chat_not_found");
  });
});

// ── Message validation ──────────────────────────────────────────────────────
describe("support assistant: message validation", () => {
  it("rejects empty and over-long messages before streaming", async () => {
    const visitor = visitorKey();
    expect((await send({ message: "  " }, { visitor })).body.code).toBe("support_message_required");
    const long = await send({ message: "x".repeat(2001) }, { visitor });
    expect(long.status).toBe(400);
    expect(long.body.code).toBe("support_message_too_long");
    expect(modelCalls).toHaveLength(0);
  });

  it("rejects an unknown action decision", async () => {
    const res = await send({ chat_id: "chatPUBLICid12345", action: { id: "a", decision: "maybe" } }, { visitor: visitorKey() });
    expect(res.body.code).toBe("invalid_action_decision");
  });

  it("caps a chat at 40 messages", async () => {
    asGuest(seq);
    existingChat({ user_message_count: 40 });
    const res = await send({ chat_id: "chatPUBLICid12345", message: "one more" }, { token: await userToken(seq) });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe("support_chat_full");
  });
});

// ── Streaming turn ──────────────────────────────────────────────────────────
describe("support assistant: streaming turn", () => {
  it("a visitor's first message creates a chat and streams the reply", async () => {
    const key = visitorKey();
    newChat({ actor_type: "visitor" });
    script.push(say("Hi! I'm Sofía, how can I help?"));
    const res = await send({ message: "Hello", context: { path: "/discover", locale: "en" } }, { visitor: key });

    expect(res.status).toBe(200);
    const ev = names(res.events);
    expect(ev[0]).toBe("chat");
    expect(ev).toEqual(expect.arrayContaining(["user_message", "status", "delta", "assistant_message", "usage"]));
    expect(ev[ev.length - 1]).toBe("done");
    expect(res.events.filter((e) => e.event === "delta").map((e) => e.data.text).join("")).toBe("Hi! I'm Sofía, how can I help?");

    const insert = db.find(/INSERT INTO support_chats/)[0];
    expect(insert.values.slice(1, 5)).toEqual(["visitor", null, null, visitorHash(key)]);
    const call = modelCalls[0];
    expect(call.model).toBe("claude-opus-5-5");
    expect(call.output_config).toEqual({ effort: "low" });
    expect(call.fallbacks).toBe("default");
    expect(call.betas).toContain("server-side-fallback-2026-07-01");
    expect(call.system[1].cache_control).toEqual({ type: "ephemeral" });
    // Visitors get no account tools' data, but the tools exist (they return sign_in_required).
    expect(call.tools.map((t: any) => t.name)).toEqual(expect.arrayContaining(["search_marinas", "escalate_to_team"]));
  });

  it("the stored user turn carries the page context for the model", async () => {
    asGuest(seq);
    newChat();
    db.on(/SELECT role, body, api_content, meta_json FROM support_chat_messages/, (_v) =>
      insertedMessages().map((m) => ({ role: m.role, body: m.body, api_content: m.api_content, meta_json: m.meta })),
    );
    await send({ message: "Is this marina open?", context: { path: "/discover/la-paz", marina_slug: "la-paz", locale: "es" } }, { token: await userToken(seq) });
    const first = modelCalls[0].messages[0];
    expect(first.role).toBe("user");
    expect(first.content[0].text).toContain("viewing_marina_slug: la-paz");
    expect(first.content[0].text).toContain(`signed-in guest "Ana Sol" (guest id ${seq})`);
    expect(first.content[1].text).toBe("Is this marina open?");
  });

  it("guest-only tools tell a visitor to sign in", async () => {
    newChat({ actor_type: "visitor" });
    script.push(callTool("list_my_bookings", {}), say("Please sign in first."));
    const res = await send({ message: "show my bookings" }, { visitor: visitorKey() });
    expect(names(res.events)).toContain("assistant_message");
    const toolResult = modelCalls[1].messages.at(-1).content[0];
    expect(toolResult.type).toBe("tool_result");
    expect(toolResult.is_error).toBe(true);
    expect(JSON.stringify(toolResult.content)).toContain("sign_in_required");
  });

  it("a refusal is replaced by a polite fallback", async () => {
    newChat({ actor_type: "visitor" });
    script.push({ content: [], stop_reason: "refusal" });
    const res = await send({ message: "something off-topic" }, { visitor: visitorKey() });
    const msg = res.events.find((e) => e.event === "assistant_message");
    expect(msg?.data.replace).toBe(true);
    expect(msg?.data.body).toMatch(/person from the team/);
  });

  it("a provider error ends the stream with a coded error", async () => {
    const mod: any = await import("./index");
    mod.__setSupportAiClientForTests({
      beta: { messages: { stream: () => ({ on() { return this; }, finalMessage: async () => { throw new Error("boom"); } }) } },
    });
    try {
      newChat({ actor_type: "visitor" });
      const res = await send({ message: "hi" }, { visitor: visitorKey() });
      const err = res.events.find((e) => e.event === "error");
      expect(err?.data.code).toBe("support_chat_failed");
      expect(names(res.events).at(-1)).toBe("done");
    } finally {
      mod.__setSupportAiClientForTests(fakeClient);
    }
  });
});

// ── Confirm-gated actions ───────────────────────────────────────────────────
describe("support assistant: confirm-gated actions", () => {
  const booking = (userId: number, over: Record<string, unknown> = {}) => ({
    id: 501,
    user_id: userId,
    marina_id: 7,
    status: "confirmed",
    check_in_date: "2027-01-10",
    check_out_date: "2027-01-14",
    total_amount: 820,
    marina_name: "Marina Costa",
    marina_slug: "marina-costa",
    currency_code: "USD",
    ...over,
  });
  const bookingLookup = (userId: number, over: Record<string, unknown> = {}) =>
    db.on(/FROM bookings b INNER JOIN marinas m ON m\.id = b\.marina_id WHERE b\.id = \?/, [booking(userId, over)]);

  it("proposing a cancellation shows a card and changes nothing", async () => {
    asGuest(seq);
    newChat();
    bookingLookup(seq);
    db.on(/INSERT INTO support_chat_actions/, { insertId: 3, affectedRows: 1 });
    script.push(callTool("request_booking_cancellation", { booking_id: 501, reason: "Weather" }), say("Tap Confirm to send it."));
    const res = await send({ message: "cancel booking 501" }, { token: await userToken(seq) });

    const card = res.events.find((e) => e.event === "action");
    expect(card?.data).toMatchObject({ tool: "request_booking_cancellation", status: "pending", preview: { booking_id: 501, marina: "Marina Costa" } });
    expect(db.find(/INSERT INTO cancellation_requests/)).toHaveLength(0);
    // The follow-up line is written without tools.
    expect(modelCalls[1].tool_choice).toEqual({ type: "none" });
    const followUp = res.events.filter((e) => e.event === "assistant_message").at(-1);
    expect(followUp?.data.action_ids).toEqual([card?.data.id]);
  });

  it("someone else's booking cannot be proposed", async () => {
    asGuest(seq);
    newChat();
    bookingLookup(seq + 999);
    script.push(callTool("request_booking_cancellation", { booking_id: 501, reason: "Weather" }), say("I couldn't find it."));
    const res = await send({ message: "cancel 501" }, { token: await userToken(seq) });
    expect(names(res.events)).not.toContain("action");
    expect(JSON.stringify(modelCalls[1].messages.at(-1).content)).toContain("not_found");
  });

  const pendingAction = (over: Record<string, unknown> = {}) => ({
    id: 3,
    public_id: "actPUBLIC123",
    chat_id: 11,
    tool_name: "request_booking_cancellation",
    args_json: JSON.stringify({ booking_id: 501, reason: "Weather" }),
    status: "pending",
    result_json: null,
    created_at: new Date().toISOString(),
    ...over,
  });

  it("confirming runs the request exactly once and tells the model", async () => {
    asGuest(seq);
    existingChat();
    bookingLookup(seq);
    db.on(/SELECT \* FROM support_chat_actions WHERE public_id = \?/, [pendingAction()]);
    script.push(say("Done, the marina has your request."));
    const res = await send({ chat_id: "chatPUBLICid12345", action: { id: "actPUBLIC123", decision: "confirm" } }, { token: await userToken(seq) });

    const claim = db.find(/UPDATE support_chat_actions SET status = \?, decided_at = NOW\(\) WHERE id = \? AND status = 'pending'/)[0];
    expect(claim.values).toEqual(["confirmed", 3]);
    const insert = db.find(/INSERT INTO cancellation_requests/);
    expect(insert).toHaveLength(1);
    expect(insert[0].values).toEqual([501, seq, "Weather"]);
    const update = res.events.find((e) => e.event === "action_update");
    expect(update?.data).toMatchObject({ id: "actPUBLIC123", status: "confirmed", result: { requested: true, booking_id: 501 } });
    expect(JSON.stringify(insertedMessages().map((m) => m.api_content))).toContain("<action_update");
    expect(modelCalls).toHaveLength(1);
  });

  it("declining records the decision and runs nothing", async () => {
    asGuest(seq);
    existingChat();
    db.on(/SELECT \* FROM support_chat_actions WHERE public_id = \?/, [pendingAction()]);
    const res = await send({ chat_id: "chatPUBLICid12345", action: { id: "actPUBLIC123", decision: "decline" } }, { token: await userToken(seq) });
    expect(res.events.find((e) => e.event === "action_update")?.data.status).toBe("declined");
    expect(db.find(/INSERT INTO cancellation_requests/)).toHaveLength(0);
  });

  it("a double tap cannot run the action twice", async () => {
    asGuest(seq);
    existingChat();
    db.on(/SELECT \* FROM support_chat_actions WHERE public_id = \?/, [pendingAction()]);
    db.on(/UPDATE support_chat_actions SET status = \?, decided_at = NOW\(\) WHERE id = \? AND status = 'pending'/, { affectedRows: 0 });
    const res = await send({ chat_id: "chatPUBLICid12345", action: { id: "actPUBLIC123", decision: "confirm" } }, { token: await userToken(seq) });
    expect(res.events.find((e) => e.event === "error")?.data.code).toBe("support_action_not_found");
    expect(db.find(/INSERT INTO cancellation_requests/)).toHaveLength(0);
    expect(modelCalls).toHaveLength(0);
  });

  it("an expired card is reported, not run", async () => {
    asGuest(seq);
    existingChat();
    db.on(/SELECT \* FROM support_chat_actions WHERE public_id = \?/, [pendingAction({ created_at: new Date(Date.now() - 31 * 60_000).toISOString() })]);
    const res = await send({ chat_id: "chatPUBLICid12345", action: { id: "actPUBLIC123", decision: "confirm" } }, { token: await userToken(seq) });
    expect(res.events.find((e) => e.event === "action_update")?.data.status).toBe("expired");
    expect(db.find(/INSERT INTO cancellation_requests/)).toHaveLength(0);
  });
});

// ── Hand-off to the team ────────────────────────────────────────────────────
describe("support assistant: hand-off", () => {
  const escalation = {
    subject: "Refund question",
    category: "payment",
    priority: "medium",
    summary: "Guest asks why the refund has not arrived yet after 10 days.",
  };

  it("the bot opens an assistant-sourced ticket and hands off", async () => {
    asGuest(seq);
    newChat();
    db.on(/INSERT INTO support_tickets/, { insertId: 42, affectedRows: 1 });
    script.push(callTool("escalate_to_team", escalation), say("I've passed this to the team."));
    const res = await send({ message: "where is my refund" }, { token: await userToken(seq) });

    const ticket = db.find(/INSERT INTO support_tickets/)[0];
    expect(ticket.sql).toContain("'assistant'");
    expect(ticket.values[1]).toBe(seq);
    expect(ticket.values.at(-1)).toBe(11);
    expect(db.find(/UPDATE support_chats SET status = 'handed_off', ticket_id = \?/)[0].values).toEqual([42, 11]);
    expect(res.events.find((e) => e.event === "handoff")?.data).toMatchObject({ kind: "ticket" });
    expect(sent.some((m) => m.to === `user${seq}@test.dev`)).toBe(true);
  });

  it("a visitor must leave a name and email first", async () => {
    newChat({ actor_type: "visitor" });
    script.push(callTool("escalate_to_team", escalation), say("What's your name and email?"));
    const res = await send({ message: "talk to a human" }, { visitor: visitorKey() });
    expect(db.find(/INSERT INTO support_tickets/)).toHaveLength(0);
    expect(names(res.events)).not.toContain("handoff");
    expect(JSON.stringify(modelCalls[1].messages.at(-1).content)).toContain("contact_required");
  });

  it("while handed off, messages go to the ticket and the bot stays quiet", async () => {
    asGuest(seq);
    existingChat({ status: "handed_off", ticket_id: 42, ticket_number: "TKT-1" });
    const res = await send({ chat_id: "chatPUBLICid12345", message: "any news?" }, { token: await userToken(seq) });
    const msg = db.find(/INSERT INTO support_ticket_messages/)[0];
    expect(msg.values).toEqual([42, "user", seq, "Ana Sol", "any news?"]);
    expect(res.events.find((e) => e.event === "handoff")?.data).toMatchObject({ queued: true, ticket_number: "TKT-1" });
    expect(modelCalls).toHaveLength(0);
  });

  it("resume hands the chat back to the assistant", async () => {
    asGuest(seq);
    existingChat({ status: "handed_off" });
    const res = await api.request("POST", "/api/support/assistant/chats/chatPUBLICid12345/resume", { token: await userToken(seq) });
    expect(res.body.data.chat.status).toBe("active");
    expect(db.find(/UPDATE support_chats SET status = 'active' WHERE id = \?/)).toHaveLength(1);
  });
});

// ── Ticket routes: ownership + staff gate ───────────────────────────────────
describe("support tickets: owner-only detail + staff-only admin", () => {
  const ticket = (over: Record<string, unknown> = {}) => ({
    id: 9,
    ticket_number: "TKT-9",
    user_id: 5,
    name: "Ana",
    email: "ana@test.dev",
    subject: "Help",
    status: "open",
    support_chat_id: 11,
    ...over,
  });

  it("ticket detail needs a session", async () => {
    const res = await api.request("GET", "/api/support/tickets/TKT-9");
    expect(res.status).toBe(401);
  });

  it("ticket detail is 403 for another guest", async () => {
    asGuest(6);
    db.on(/FROM support_tickets t WHERE t\.ticket_number = \?/, [ticket()]);
    const res = await api.request("GET", "/api/support/tickets/TKT-9", { token: await userToken(6) });
    expect(res.status).toBe(403);
  });

  it("the owner sees the thread without internal notes", async () => {
    asGuest(5);
    db.on(/FROM support_tickets t WHERE t\.ticket_number = \?/, [ticket()]);
    const res = await api.request("GET", "/api/support/tickets/TKT-9", { token: await userToken(5) });
    expect(res.status).toBe(200);
    expect(db.find(/FROM support_ticket_messages/)[0].sql).toContain("is_internal_note = 0");
  });

  it("the owner's reply lands in the ticket and their chat", async () => {
    asGuest(5);
    db.on(/FROM support_tickets WHERE ticket_number = \?/, [ticket()]);
    const res = await api.request("POST", "/api/support/tickets/TKT-9/messages", { token: await userToken(5), body: { message: "Thanks!" } });
    expect(res.status).toBe(200);
    expect(db.find(/INSERT INTO support_ticket_messages/)[0].values).toEqual([9, 5, "Ana", "Thanks!"]);
    expect(insertedMessages()[0]).toMatchObject({ chat_id: 11, role: "user", body: "Thanks!" });
  });

  it("another guest cannot reply on the ticket", async () => {
    asGuest(6);
    db.on(/FROM support_tickets WHERE ticket_number = \?/, [ticket()]);
    const res = await api.request("POST", "/api/support/tickets/TKT-9/messages", { token: await userToken(6), body: { message: "hi" } });
    expect(res.status).toBe(404);
    expect(db.find(/INSERT INTO support_ticket_messages/)).toHaveLength(0);
  });

  it("admin ticket routes are closed to ordinary hosts", async () => {
    asHost(30, false);
    const token = await hostToken(30);
    expect((await api.request("GET", "/api/support/admin/tickets", { token })).status).toBe(403);
    expect((await api.request("GET", "/api/support/admin/tickets/TKT-9/thread", { token })).status).toBe(403);
    const reply = await api.request("POST", "/api/support/admin/tickets/TKT-9/messages", { token, body: { message: "hi" } });
    expect(reply.status).toBe(403);
    expect(reply.body.code).toBe("platform_admin_required");
    expect(db.find(/INSERT INTO support_ticket_messages/)).toHaveLength(0);
  });

  it("legacy waiting_customer is stored as waiting_response", async () => {
    asHost(31, true);
    const res = await api.request("PATCH", "/api/support/admin/tickets/TKT-9/status", {
      token: await hostToken(31),
      body: { status: "waiting_customer" },
    });
    expect(res.status).toBe(200);
    expect(db.find(/UPDATE support_tickets SET status = \?/)[0].values[0]).toBe("waiting_response");
  });

  it("a staff reply reaches the person's chat and inbox", async () => {
    asHost(31, true);
    db.on(/SELECT \* FROM support_tickets WHERE ticket_number = \?/, [ticket()]);
    const res = await api.request("POST", "/api/support/admin/tickets/TKT-9/messages", {
      token: await hostToken(31),
      body: { message: "Your refund was sent today." },
    });
    expect(res.status).toBe(200);
    const msg = db.find(/INSERT INTO support_ticket_messages/)[0];
    expect(msg.values).toEqual([9, 31, "Marta · DockNow", "Your refund was sent today.", 0]);
    expect(insertedMessages()[0]).toMatchObject({ chat_id: 11, role: "staff", body: "Your refund was sent today." });
    expect(db.find(/SET status = IF\(status IN \('open', 'in_progress'\), 'waiting_response', status\)/)).toHaveLength(1);
    expect(sent.some((m) => m.to === "ana@test.dev")).toBe(true);
  });

  it("an internal note stays internal", async () => {
    asHost(31, true);
    db.on(/SELECT \* FROM support_tickets WHERE ticket_number = \?/, [ticket()]);
    await api.request("POST", "/api/support/admin/tickets/TKT-9/messages", {
      token: await hostToken(31),
      body: { message: "Check Stripe first", is_internal_note: true },
    });
    expect(db.find(/INSERT INTO support_ticket_messages/)[0].values.at(-1)).toBe(1);
    expect(db.find(/INSERT INTO support_chat_messages/)).toHaveLength(0);
    expect(sent).toHaveLength(0);
  });
});
