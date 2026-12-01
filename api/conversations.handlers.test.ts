import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db, fakeMysqlModule, hostToken, startApi, userToken, type ApiClient } from "./testHarness";

const ably = vi.hoisted(() => ({ published: [] as { channel: string; event: any }[] }));
vi.mock("mysql2/promise", () => fakeMysqlModule());
vi.mock("resend", () => ({ Resend: class { emails = { send: async () => ({ id: "test" }) }; } }));
vi.mock("@ably/pubsub-server", () => ({
  createHttpClient: () => ({
    channels: { get: (channel: string) => ({ publish: async (_n: string, event: any) => void ably.published.push({ channel, event }) }) },
    auth: { createTokenRequest: async (p: any) => ({ keyName: "k", ...p }) },
  }),
}));

let api: ApiClient;
beforeAll(async () => {
  api = await startApi();
}, 60_000);
afterAll(async () => api?.close());
beforeEach(() => {
  db.reset();
  ably.published.length = 0;
});

const CONV = /FROM marina_conversations c JOIN marinas m ON m\.id = c\.marina_id JOIN users u .* WHERE c\.id = \? LIMIT 1/;
const conv = (over: Record<string, unknown> = {}) => ({
  id: 10, marina_id: 31, user_id: 5, booking_id: 45, status: "open", marina_name: "El Cid", guest_name: "Gina Guest",
  guest_email: "gina@test.dev", guest_locale: "en", assigned_host_id: null, ...over,
});
const asUser = (id: number) => db.on(/SELECT \* FROM users WHERE id = \? AND is_active = TRUE/, [{ id, email: `u${id}@test.dev`, is_active: 1 }]);
const asHost = (id: number, platform = false) =>
  db.on(/SELECT \* FROM hosts WHERE id = \? AND is_active = TRUE/, [{ id, email: `h${id}@test.dev`, is_active: 1, is_platform_admin: platform ? 1 : 0 }]);
const hostOfMarina = (marinaId: number, hostId: number) => db.on(/FROM marina_hosts/, [{ host_id: hostId, marina_id: marinaId, role: "primary" }]);

describe("guest conversations", () => {
  it("a guest can't open another guest's conversation (404, no message read)", async () => {
    asUser(6);
    db.on(CONV, [conv({ user_id: 5 })]);
    const res = await api.request("GET", "/api/conversations/10", { token: await userToken(6) });
    expect(res.status).toBe(404);
    // The conversation WAS found (fixture matched): the 404 comes from the ownership check, not a missing row.
    expect(db.find(CONV)).toHaveLength(1);
    expect(db.find(/FROM marina_conversation_messages mm/)).toHaveLength(0);
  });

  it("guest thread never loads internal notes", async () => {
    asUser(5);
    db.on(CONV, [conv()]);
    const res = await api.request("GET", "/api/conversations/10", { token: await userToken(5) });
    expect(res.status).toBe(200);
    expect(db.find(/FROM marina_conversation_messages mm/)[0].sql).toMatch(/mm\.kind <> 'note'/);
    expect(res.body.data.conversation).toMatchObject({ assignedHostId: null, assignedHostName: null, guestEmail: null });
  });

  it("blocked guest: 403 code=blocked, nothing stored or published", async () => {
    asUser(5);
    db.on(CONV, [conv()]).on(/FROM marina_conversation_blocks WHERE marina_id = \? AND user_id = \?/, [{ 1: 1 }]);
    const res = await api.request("POST", "/api/conversations/10/messages", { token: await userToken(5), body: { body: "hi" } });
    expect(res.status).toBe(403);
    expect(res.body.code).toBe("blocked");
    expect(db.find(/INSERT INTO marina_conversation_messages/)).toHaveLength(0);
    expect(ably.published).toHaveLength(0);
  });

  it("rate limit: 20 messages/minute → 429", async () => {
    asUser(5);
    db.on(CONV, [conv()]).on(/COUNT\(\*\) AS n FROM marina_conversation_messages WHERE sender_user_id = \?/, [{ n: 20 }]);
    const res = await api.request("POST", "/api/conversations/10/messages", { token: await userToken(5), body: { body: "hi" } });
    expect(res.status).toBe(429);
    expect(res.body.code).toBe("rate_limited");
  });

  it("empty and oversized messages are rejected", async () => {
    asUser(5);
    db.on(CONV, [conv()]);
    const token = await userToken(5);
    expect((await api.request("POST", "/api/conversations/10/messages", { token, body: { body: "   " } })).status).toBe(400);
    expect((await api.request("POST", "/api/conversations/10/messages", { token, body: { body: "x".repeat(4001) } })).status).toBe(400);
  });

  it("attachments: only DockNow CDN images/PDFs, MIME from the extension, never reused from another thread", async () => {
    asUser(5);
    db.on(CONV, [conv()]);
    const token = await userToken(5);
    const send = (attachments: unknown) => api.request("POST", "/api/conversations/10/messages", { token, body: { body: "", attachments } });
    expect((await send([{ url: "https://evil.example/x.png" }])).status).toBe(400);
    expect((await send([{ url: "https://disruptinglabs.com/data/api/data/docknow/x/run.exe" }])).status).toBe(400);
    expect((await send(Array.from({ length: 7 }, () => ({ url: "https://disruptinglabs.com/data/a.png" })))).status).toBe(400);
    db.on(/FROM marina_conversation_attachments a JOIN marina_conversation_messages mm/, [{ 1: 1 }]);
    const reused = await send([{ url: "https://disruptinglabs.com/data/api/data/docknow/conversations/99/photo.jpg" }]);
    expect(reused.status).toBe(400);
    expect(reused.body.error).toMatch(/another conversation/);
  });

  it("retried send with the same clientNonce returns the original message (no duplicate insert)", async () => {
    asUser(5);
    db.on(CONV, [conv()])
      .on(/SELECT id FROM marina_conversation_messages WHERE conversation_id = \? AND client_nonce = \?/, [{ id: 77 }])
      .on(/FROM marina_conversation_messages mm .*mm\.id IN/, [{ id: 77, conversation_id: 10, sender_type: "guest", kind: "text", body: "hi", created_at: "2026-11-30 10:00:00.000" }]);
    const res = await api.request("POST", "/api/conversations/10/messages", { token: await userToken(5), body: { body: "hi", clientNonce: "n-1" } });
    expect(res.status).toBe(201);
    expect(res.body.data.id).toBe(77);
    expect(db.find(/INSERT INTO marina_conversation_messages/)).toHaveLength(0);
  });

  it("report: invalid reason → 400; valid → stored", async () => {
    asUser(5);
    db.on(CONV, [conv()]).on(/FROM marina_conversation_reports WHERE reporter_user_id/, [{ n: 0 }]);
    const token = await userToken(5);
    expect((await api.request("POST", "/api/conversations/10/report", { token, body: { reason: "meh" } })).status).toBe(400);
    expect((await api.request("POST", "/api/conversations/10/report", { token, body: { reason: "scam", details: "asked for wire" } })).status).toBe(201);
    expect(db.find(/INSERT INTO marina_conversation_reports/)[0].values).toContain("scam");
  });
});

describe("host conversations", () => {
  it("a host without access to the marina gets 403 and reads nothing", async () => {
    asHost(8);
    db.on(CONV, [conv()]).on(/FROM marina_hosts/, []);
    const res = await api.request("GET", "/api/host/conversations/10", { token: await hostToken(8) });
    expect(res.status).toBe(403);
    expect(db.find(CONV)).toHaveLength(1);
    expect(db.find(/FROM marina_conversation_messages mm/)).toHaveLength(0);
  });

  it("unknown {{variables}} are rejected before anything is stored", async () => {
    asHost(8);
    hostOfMarina(31, 8);
    db.on(CONV, [conv()]);
    const res = await api.request("POST", "/api/host/conversations/10/messages", { token: await hostToken(8), body: { body: "Hi {{gust_name}}" } });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/gust_name/);
    expect(db.find(/INSERT INTO marina_conversation_messages/)).toHaveLength(0);
  });

  it("internal notes are published to hosts only, never to the guest channel", async () => {
    asHost(8);
    hostOfMarina(31, 8);
    db.on(CONV, [conv()])
      .on(/INSERT INTO marina_conversation_messages/, { affectedRows: 1, insertId: 90 })
      .on(/FROM marina_conversation_messages mm .*mm\.id IN/, [{ id: 90, conversation_id: 10, sender_type: "host", kind: "note", body: "VIP", created_at: "2026-11-30 10:00:00.000" }])
      .on(/SELECT DISTINCT mh\.host_id FROM marina_hosts mh/, [{ host_id: 8 }]);
    const res = await api.request("POST", "/api/host/conversations/10/messages", { token: await hostToken(8), body: { body: "VIP", kind: "note" } });
    expect(res.status).toBe(201);
    expect(ably.published.map((p) => p.channel)).toEqual(["docknow:host:8"]);
  });
});

describe("platform (DockNow Chat) + cron", () => {
  it("platform endpoints reject regular hosts", async () => {
    asHost(8, false);
    const token = await hostToken(8);
    expect((await api.request("GET", "/api/platform/conversations", { token })).status).toBe(403);
    expect((await api.request("POST", "/api/platform/conversations/10/messages", { token, body: { body: "hi" } })).status).toBe(403);
  });

  it("platform admin posts as sender_type 'admin' and the view is audited", async () => {
    asHost(99, true);
    db.on(CONV, [conv()])
      .on(/INSERT INTO marina_conversation_messages/, { affectedRows: 1, insertId: 91 })
      .on(/FROM marina_conversation_messages mm .*mm\.id IN/, [{ id: 91, conversation_id: 10, sender_type: "admin", kind: "text", body: "Hello", created_at: "2026-11-30 10:00:00.000" }]);
    const res = await api.request("POST", "/api/platform/conversations/10/messages", { token: await hostToken(99), body: { body: "Hello" } });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ senderType: "admin", senderName: "DockNow Chat" });
    expect(db.find(/INSERT INTO marina_conversation_messages/)[0].values).toContain("admin");
    expect(db.find(/INSERT INTO platform_conversation_audit/)[0].values).toContain("message");
  });

  it("cron: 401 with a wrong secret, runs every step with the right one", async () => {
    expect((await api.request("GET", "/api/cron/conversations")).status).toBe(401);
    expect((await api.request("GET", "/api/cron/conversations", { headers: { authorization: "Bearer wrong" } })).status).toBe(401);
    const ok = await api.request("GET", "/api/cron/conversations", { headers: { authorization: `Bearer ${process.env.CRON_SECRET}` } });
    expect(ok.status).toBe(200);
    expect(Object.keys(ok.body.data)).toEqual(["scheduled", "automations", "bookingEvents", "woken", "autoClosed", "emails", "marinasLive"]);
  });
});
