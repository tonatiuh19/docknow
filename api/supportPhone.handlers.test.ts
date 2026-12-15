import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import axios from "axios";
import crypto from "crypto";
import { db, fakeMysqlModule, hostToken, startApi, type ApiClient } from "./testHarness";
import { callTool, createFakeAnthropic, say, twilioSign } from "./supportTestKit";

vi.mock("mysql2/promise", () => fakeMysqlModule());
const emails: { to: string; subject: string }[] = [];
vi.mock("resend", () => ({
  Resend: class {
    emails = {
      send: vi.fn(async (m: { to: string; subject: string }) => {
        emails.push(m);
        return { id: "test" };
      }),
    };
  },
}));

const TOKEN = "twilio-test-token";
const DOCKNOW = "+19498765484";
process.env.SUPPORT_AI_API_KEY = "test-key";
process.env.TWILIO_ACCOUNT_SID = "ACtest";
process.env.TWILIO_AUTH_TOKEN = TOKEN;
delete process.env.SUPPORT_PHONE_NUMBER; // numbers come from support_phone_lines
const SECOND = "+525512345678";
const lineRow = (over: Record<string, unknown> = {}) => ({
  id: 1,
  phone_e164: DOCKNOW,
  twilio_sid: "PN" + "a".repeat(32),
  label: "DockNow support (US)",
  default_locale: null,
  sms_enabled: 1,
  voice_enabled: 1,
  is_active: 1,
  is_primary: 1,
  webhooks_connected_at: null,
  created_at: "2026-12-01T00:00:00.000Z",
  ...over,
});
/** Replace the support lines the API sees (cache cleared). */
function lines(rows: Record<string, unknown>[]) {
  mod.__clearSupportLinesCacheForTests();
  db.on(/SELECT \* FROM support_phone_lines ORDER BY is_primary DESC, id ASC/, rows);
}
delete process.env.SUPPORT_PHONE_ENABLED;
delete process.env.SUPPORT_AI_ENABLED;
delete process.env.APP_URL;

const fake = createFakeAnthropic();

// Outgoing texts: Twilio's Messages API is the only axios.post we intercept.
const texts: { to: string; from: string; body: string }[] = [];
const realPost = axios.post.bind(axios);
vi.spyOn(axios, "post").mockImplementation(async (url: string, data?: any, config?: any) => {
  if (String(url).startsWith("https://api.twilio.com/")) {
    const form = new URLSearchParams(String(data));
    texts.push({ to: form.get("To")!, from: form.get("From")!, body: form.get("Body")! });
    return { data: { sid: `SM${texts.length}` } } as any;
  }
  return realPost(url, data, config);
});

// Twilio REST (admin phone-line endpoints) goes through axios.request: a small in-memory account.
type FakeNumber = { sid: string; phone_number: string; friendly_name: string; sms_url: string; voice_url: string; capabilities: Record<string, boolean> };
const twilioAccount: { numbers: FakeNumber[]; services: { sid: string; friendly_name: string; use_inbound_webhook_on_number: boolean; numbers: string[] }[]; updates: { sid: string; form: Record<string, string> }[] } = {
  numbers: [],
  services: [],
  updates: [],
};
const realRequest = axios.request.bind(axios);
vi.spyOn(axios, "request").mockImplementation(async (config: any) => {
  const url = String(config?.url || "");
  if (url.startsWith("https://messaging.twilio.com/v1/Services")) {
    const m = url.match(/Services\/([^/]+)\/PhoneNumbers/);
    if (m) {
      const svc = twilioAccount.services.find((x) => x.sid === m[1]);
      return { data: { phone_numbers: (svc?.numbers || []).map((sid) => ({ sid })) } } as any;
    }
    return { data: { services: twilioAccount.services } } as any;
  }
  if (url.startsWith("https://api.twilio.com/")) {
    const one = url.match(/IncomingPhoneNumbers\/(PN[0-9a-zA-Z]+)\.json/);
    if (one) {
      const n = twilioAccount.numbers.find((x) => x.sid === one[1]);
      if (!n) throw Object.assign(new Error("not found"), { response: { status: 404, data: {} } });
      if (config.method === "POST") {
        const form = Object.fromEntries(new URLSearchParams(String(config.data)));
        twilioAccount.updates.push({ sid: n.sid, form });
        if ("SmsUrl" in form) n.sms_url = form.SmsUrl;
        if ("VoiceUrl" in form) n.voice_url = form.VoiceUrl;
      }
      return { data: n } as any;
    }
    const byPhone = url.match(/PhoneNumber=([^&]+)/);
    const list = byPhone ? twilioAccount.numbers.filter((n) => n.phone_number === decodeURIComponent(byPhone[1])) : twilioAccount.numbers;
    return { data: { incoming_phone_numbers: list, next_page_uri: null } } as any;
  }
  return realRequest(config);
});
const twilioNumber = (phone: string, over: Partial<FakeNumber> = {}): FakeNumber => ({
  sid: "PN" + crypto.createHash("md5").update(phone).digest("hex"),
  phone_number: phone,
  friendly_name: phone,
  sms_url: "",
  voice_url: "",
  capabilities: { sms: true, voice: true, mms: true },
  ...over,
});
const OURS_SMS = "https://www.docknow.com/api/webhooks/twilio/sms";
const OURS_VOICE = "https://www.docknow.com/api/webhooks/twilio/voice";

let api: ApiClient;
let mod: any;
beforeAll(async () => {
  api = await startApi();
  mod = await import("./index");
  mod.__setSupportAiClientForTests(fake.client);
}, 60_000);
afterAll(async () => api?.close());

let seq = 0;
beforeEach(() => {
  db.reset();
  fake.reset();
  texts.length = 0;
  emails.length = 0;
  seq += 1;
  lines([lineRow()]);
  twilioAccount.numbers = [];
  twilioAccount.services = [];
  twilioAccount.updates = [];
});

// ── Helpers ─────────────────────────────────────────────────────────────────
const caller = () => `+1555${String(1000000 + seq).slice(-7)}`;

async function twilio(path: string, form: Record<string, string>, opts: { sign?: boolean | string } = {}) {
  const url = `${api.url}${path}`;
  const headers: Record<string, string> = {};
  if (opts.sign !== false) headers["x-twilio-signature"] = typeof opts.sign === "string" ? opts.sign : twilioSign(TOKEN, url, form);
  const res = await api.postForm(path, form, headers);
  await mod.__flushSupportPhoneJobsForTests();
  return res;
}

const sms = (from: string, body: string, extra: Record<string, string> = {}) =>
  twilio("/api/webhooks/twilio/sms", { From: from, To: DOCKNOW, Body: body, MessageSid: `SM${crypto.randomBytes(8).toString("hex")}`, NumMedia: "0", ...extra });

const call = (path: string, form: Record<string, string>) =>
  twilio(`/api/webhooks/twilio/voice${path}`, { CallSid: `CA${seq}`, From: caller(), To: DOCKNOW, ...form });

const chatRow = (over: Record<string, unknown> = {}) => ({
  id: 21,
  public_id: "phoneCHATpublic01",
  actor_type: "visitor",
  channel: "sms",
  phone_e164: caller(),
  call_sid: null,
  status: "active",
  locale: null,
  user_message_count: 0,
  ticket_id: null,
  ticket_number: null,
  ticket_status: null,
  last_message_at: new Date().toISOString(),
  created_at: new Date().toISOString(),
  ...over,
});

/** New phone chats: INSERT then the re-read by id. */
function newPhoneChat(over: Record<string, unknown> = {}) {
  db.on(/INSERT INTO support_chats/, { insertId: 21, affectedRows: 1 });
  db.on(/FROM support_chats c LEFT JOIN support_tickets t ON t\.id = c\.ticket_id WHERE c\.id = \?/, [chatRow(over)]);
}

/** The phone number belongs to exactly one guest. */
function knownGuest(id: number) {
  db.on(/FROM users WHERE is_active = TRUE AND phone IS NOT NULL/, [
    { id, email: `user${id}@test.dev`, full_name: "Ana Sol", phone: "5551234", phone_code: "+1", preferred_locale: "en" },
  ]);
}

const messages = () =>
  db.find(/INSERT INTO support_chat_messages/).map((c) => ({
    external_id: c.values[1],
    role: c.values[2],
    body: c.values[3],
    api_content: c.values[4],
    meta: c.values[5],
  }));

/** The transcript replays what was inserted (so the model sees the stored turns). */
function replayHistory() {
  db.on(/SELECT role, body, api_content, meta_json FROM support_chat_messages/, () =>
    messages().map((m) => ({ role: m.role, body: m.body, api_content: m.api_content, meta_json: m.meta })),
  );
}

// ── Webhook security ────────────────────────────────────────────────────────
describe("Twilio webhooks: signature", () => {
  it("rejects unsigned and forged requests", async () => {
    const form = { From: caller(), To: DOCKNOW, Body: "hi", MessageSid: "SMx" };
    expect((await twilio("/api/webhooks/twilio/sms", form, { sign: false })).status).toBe(403);
    expect((await twilio("/api/webhooks/twilio/sms", form, { sign: "bm9wZQ==" })).status).toBe(403);
    expect((await twilio("/api/webhooks/twilio/voice", { CallSid: "CA1" }, { sign: false })).status).toBe(403);
    expect(fake.calls).toHaveLength(0);
    expect(texts).toHaveLength(0);
  });

  it("acks a signed text with empty TwiML at once", async () => {
    newPhoneChat();
    const res = await sms(caller(), "hello");
    expect(res.status).toBe(200);
    expect(res.text).toBe('<?xml version="1.0" encoding="UTF-8"?><Response></Response>');
  });

  it("ignores texts to other numbers", async () => {
    await twilio("/api/webhooks/twilio/sms", { From: caller(), To: "+15550000000", Body: "hi", MessageSid: "SMy" });
    expect(fake.calls).toHaveLength(0);
  });
});

// ── SMS ─────────────────────────────────────────────────────────────────────
describe("SMS assistant", () => {
  it("a known guest gets account tools and a plain-text reply", async () => {
    const from = caller();
    knownGuest(77);
    newPhoneChat({ actor_type: "guest", phone_e164: from });
    replayHistory();
    fake.script.push(say("Your booking at **Marina Costa** is confirmed. See [your reservations](/reservations)."));
    await sms(from, "is my booking confirmed?");

    const insert = db.find(/INSERT INTO support_chats/)[0];
    expect(insert.values.slice(1, 4)).toEqual(["guest", "sms", 77]);
    const call = fake.calls[0];
    expect(call.system[0].text).toContain("Channel: SMS");
    expect(call.tools.map((t: any) => t.name)).toEqual(expect.arrayContaining(["list_my_bookings", "start_marina_onboarding"]));
    expect(call.messages[0].content[0].text).toContain(`channel: sms from ${from}`);
    expect(texts).toEqual([
      {
        to: from,
        from: DOCKNOW,
        body: "Your booking at Marina Costa is confirmed. See your reservations: https://www.docknow.com/reservations.",
      },
    ]);
  });

  it("an unknown number is a visitor: no account data", async () => {
    newPhoneChat();
    fake.script.push(callTool("list_my_bookings", {}), say("I can't see an account for this number."));
    await sms(caller(), "my bookings?");
    const toolResult = JSON.stringify(fake.calls[1].messages.at(-1).content);
    expect(toolResult).toContain("sign_in_required");
    expect(toolResult).toContain("isn't on a DockNow guest account");
  });

  it("a number shared by two accounts never guesses", async () => {
    db.on(/FROM users WHERE is_active = TRUE AND phone IS NOT NULL/, [{ id: 1 }, { id: 2 }]);
    newPhoneChat();
    await sms(caller(), "hi");
    expect(db.find(/INSERT INTO support_chats/)[0].values[1]).toBe("visitor");
  });

  it("a retried webhook (same MessageSid) is ignored", async () => {
    newPhoneChat();
    db.on(/INSERT INTO support_chat_messages/, () => {
      throw Object.assign(new Error("dup"), { code: "ER_DUP_ENTRY", errno: 1062 });
    });
    await sms(caller(), "hello again");
    expect(fake.calls).toHaveLength(0);
    expect(texts).toHaveLength(0);
  });

  it("carrier keywords are left to Twilio", async () => {
    await sms(caller(), "STOP");
    await sms(caller(), "help");
    expect(db.find(/INSERT INTO support_chats/)).toHaveLength(0);
    expect(fake.calls).toHaveLength(0);
  });

  it("an action is confirmed by replying CONFIRM", async () => {
    const from = caller();
    knownGuest(78);
    newPhoneChat({ actor_type: "guest", phone_e164: from });
    db.on(/FROM bookings b INNER JOIN marinas m ON m\.id = b\.marina_id WHERE b\.id = \?/, [
      { id: 501, user_id: 78, marina_id: 7, status: "confirmed", check_in_date: "2027-01-10", check_out_date: "2027-01-14", total_amount: 820, marina_name: "Marina Costa", currency_code: "USD" },
    ]);
    fake.script.push(callTool("request_booking_cancellation", { booking_id: 501, reason: "Weather" }), say("I'll ask Marina Costa to cancel #501."));
    await sms(from, "cancel booking 501");
    expect(texts[0].body).toBe("I'll ask Marina Costa to cancel #501.\n\nReply CONFIRM to send it, or SKIP.");
    expect(db.find(/INSERT INTO cancellation_requests/)).toHaveLength(0);

    // Reply CONFIRM.
    texts.length = 0;
    fake.reset();
    db.on(/FROM support_chat_actions WHERE chat_id = \? AND status = 'pending'/, [{ public_id: "actSMS1", tool_name: "request_booking_cancellation" }]);
    db.on(/SELECT \* FROM support_chat_actions WHERE public_id = \?/, [
      { id: 9, public_id: "actSMS1", chat_id: 21, tool_name: "request_booking_cancellation", args_json: JSON.stringify({ booking_id: 501, reason: "Weather" }), status: "pending", created_at: new Date().toISOString() },
    ]);
    fake.script.push(say("Done, Marina Costa has your request."));
    await sms(from, "Confirm");
    expect(db.find(/INSERT INTO cancellation_requests/)).toHaveLength(1);
    const stored = messages().find((m) => m.body === "Confirm");
    expect(JSON.parse(String(stored?.meta))).toMatchObject({ history: false, sms_decision: "confirm" });
    expect(texts[0].body).toBe("Done, Marina Costa has your request.");
  });

  it("while handed off, texts go to the ticket and the team answers", async () => {
    const from = caller();
    db.on(/WHERE c\.phone_e164 = \? AND c\.channel = 'sms'/, [chatRow({ phone_e164: from, status: "handed_off", ticket_id: 42, ticket_number: "TKT-42" })]);
    await sms(from, "any news?");
    const msg = db.find(/INSERT INTO support_ticket_messages/)[0];
    expect(msg.values).toEqual([42, "user", null, `Caller ${from}`, "any news?"]);
    expect(fake.calls).toHaveLength(0);
    expect(texts[0].body).toContain("TKT-42");
  });

  it("onboarding: the bot texts a prefilled sign-up link", async () => {
    const from = caller();
    newPhoneChat({ phone_e164: from, locale: "es" });
    db.on(/SELECT COUNT\(\*\) AS n FROM marina_onboarding_invites/, [{ n: 0 }]);
    fake.script.push(
      callTool("start_marina_onboarding", { contact_name: "Luis Mar", contact_email: "luis@marina.mx", marina_name: "Marina Sol", city: "La Paz", country: "Mexico" }),
      say("¡Listo! Te mandé el enlace."),
    );
    await sms(from, "quiero registrar mi marina");
    const invite = db.find(/INSERT INTO marina_onboarding_invites/)[0];
    expect(invite.values.slice(1, 2)).toEqual(["new"]);
    expect(invite.values[6]).toBe(from);
    const link = texts.find((t) => t.body.includes("/become-a-member?invite="));
    expect(link?.body).toMatch(/^Hola Luis! Este es tu enlace de DockNow para registrar Marina Sol: https:\/\/www\.docknow\.com\/become-a-member\?invite=[A-Za-z0-9_-]{32}/);
    // Only the hash is stored.
    const token = link!.body.match(/invite=([A-Za-z0-9_-]+)/)![1];
    expect(invite.values[0]).toBe(crypto.createHash("sha256").update(token).digest("hex"));
    expect(JSON.stringify(invite.values)).not.toContain(token);
  });

  it("onboarding: a listed, unclaimed marina gets the claim link", async () => {
    const from = caller();
    newPhoneChat({ phone_e164: from });
    db.on(/SELECT COUNT\(\*\) AS n FROM marina_onboarding_invites/, [{ n: 0 }]);
    db.on(/FROM marinas WHERE slug = \? AND is_active = 1/, [{ id: 5, name: "Marina Vieja", slug: "marina-vieja", is_directory_only: 1, claim_status: "unclaimed" }]);
    fake.script.push(
      callTool("start_marina_onboarding", { contact_name: "Eva", marina_name: "Marina Vieja", country: "Mexico", marina_slug: "marina-vieja" }),
      say("Sent!"),
    );
    await sms(from, "I manage Marina Vieja");
    expect(db.find(/INSERT INTO marina_onboarding_invites/)[0].values.slice(1, 3)).toEqual(["claim", 5]);
    expect(texts.some((t) => /\/discover\/marina-vieja\?claim=/.test(t.body))).toBe(true);
  });

  it("onboarding: an owned marina is not re-offered", async () => {
    newPhoneChat();
    db.on(/SELECT COUNT\(\*\) AS n FROM marina_onboarding_invites/, [{ n: 0 }]);
    db.on(/FROM marinas WHERE slug = \? AND is_active = 1/, [{ id: 6, name: "Live Marina", slug: "live", is_directory_only: 0, claim_status: "claimed" }]);
    fake.script.push(callTool("start_marina_onboarding", { contact_name: "Eva", marina_name: "Live", country: "Mexico", marina_slug: "live" }), say("It already has an owner."));
    await sms(caller(), "list Live Marina");
    expect(db.find(/INSERT INTO marina_onboarding_invites/)).toHaveLength(0);
    expect(JSON.stringify(fake.calls[1].messages.at(-1).content)).toContain("already_on_docknow");
  });
});

// ── Voice ───────────────────────────────────────────────────────────────────
describe("voice assistant", () => {
  it("answers with a language prompt", async () => {
    const res = await call("", {});
    expect(res.text).toContain('<Gather input="dtmf speech" action="/api/webhooks/twilio/voice/language?tries=0"');
    expect(res.text).toContain('hints="español, espanol, Spanish, English, inglés"');
    expect(res.text).toContain("For English, press 1 or say English.");
    expect(res.text).toContain('<Say voice="Polly.Mia-Neural" language="es-MX">Para español, oprima 2 o diga español.</Say>');
  });

  it("saying \"español\" picks Spanish even when the keypress never arrives", async () => {
    newPhoneChat({ channel: "voice" });
    const res = await call("/language?tries=0", { SpeechResult: "Español." });
    expect(res.text).toContain("Soy Sofía");
    expect(res.text).toContain('<Say voice="Polly.Joanna-Neural" language="en-US">For English, press 9.</Say>');
  });

  it("silence asks once more, then a Mexican number defaults to Spanish", async () => {
    newPhoneChat({ channel: "voice" });
    const again = await call("/language?tries=0&silent=1", {});
    expect(again.text).toContain("/api/webhooks/twilio/voice/language?tries=1");
    expect(again.text).not.toContain("Hi, thanks for calling");
    const res = await twilio("/api/webhooks/twilio/voice/language?tries=1&silent=1", { CallSid: `CA${seq}`, From: "+525512340000", To: DOCKNOW });
    expect(res.text).toContain("Soy Sofía");
    const us = await call("/language?tries=1&silent=1", {});
    expect(us.text).toContain("I&apos;m Sofía");
  });

  it("pressing 9 in the menu switches the language", async () => {
    newPhoneChat({ channel: "voice", call_sid: `CA${seq}` });
    const res = await call("/menu?lang=en", { Digits: "9" });
    expect(res.text).toContain("Soy Sofía");
    expect(res.text).toContain("/api/webhooks/twilio/voice/menu?lang=es");
    expect(db.find(/INSERT INTO support_chats/)[0].values[10]).toBe("es"); // the call continues in Spanish
  });

  it("Spanish menu discloses the AI and offers the options", async () => {
    newPhoneChat({ channel: "voice" });
    const res = await call("/language", { Digits: "2" });
    expect(res.text).toContain("Soy Sofía, la asistente con inteligencia artificial de DockNow.");
    expect(res.text).toContain("Oprima 2 para registrar su marina");
    expect(res.text).toContain('language="es-MX"');
    expect(db.find(/INSERT INTO support_chats/)[0].values.slice(1, 3)).toEqual(["visitor", "voice"]);
  });

  it("press 3: ticket, text-back from DockNow's number, goodbye", async () => {
    newPhoneChat({ channel: "voice", call_sid: `CA${seq}` });
    db.on(/INSERT INTO support_tickets/, { insertId: 55, affectedRows: 1 });
    const res = await call("/menu?lang=en", { Digits: "3" });
    expect(res.text).toContain("A person from our team will text you at this number shortly.");
    expect(res.text).toContain("<Hangup/>");
    const ticket = db.find(/INSERT INTO support_tickets/)[0];
    expect(ticket.values[5]).toBe(caller());
    expect(texts[0]).toMatchObject({ to: caller(), from: DOCKNOW });
    expect(texts[0].body).toMatch(/^DockNow: thanks for calling! A person from our team will text you here shortly\. Ticket TKT-/);
    expect(fake.calls).toHaveLength(0);
  });

  it("speech starts a turn that answers Twilio at once, then the poll speaks the reply", async () => {
    newPhoneChat({ channel: "voice", call_sid: `CA${seq}` });
    db.on(/INSERT INTO support_phone_turns/, { insertId: 7, affectedRows: 1 });
    fake.script.push(say("La Paz has three marinas with space next weekend. Want me to text you the links?"));
    const res = await call("/menu?lang=en", { SpeechResult: "Any marinas in La Paz next weekend?" });
    expect(res.text).toMatch(/<Say [^>]+>(One moment\.|Let me check\.|Okay, one second\.|Sure, let me look\.)<\/Say>/);
    expect(res.text).toContain('<Redirect method="POST">/api/webhooks/twilio/voice/wait?lang=en&amp;turn=7&amp;n=0</Redirect>');

    // The background job stored the spoken answer.
    const done = db.find(/UPDATE support_phone_turns SET status = \?/)[0];
    expect(done.values.slice(0, 3)).toEqual(["done", "La Paz has three marinas with space next weekend. Want me to text you the links?", 0]);
    // Calls only get the identity-free tools.
    const tools = fake.calls[0].tools.map((t: any) => t.name);
    expect(tools).toContain("continue_by_text");
    expect(tools).not.toContain("list_my_bookings");
    expect(tools).not.toContain("message_marina");
    expect(fake.calls[0].system[0].text).toContain("live PHONE CALL");

    db.on(/FROM support_phone_turns WHERE id = \? AND call_sid = \?/, (v) =>
      v[1] === `CA${seq}` ? [{ id: 7, chat_id: 21, status: "done", reply_text: done.values[1], end_call: 0 }] : [],
    );
    const spoken = await call("/wait?lang=en&turn=7&n=0", {});
    expect(spoken.text).toContain(">La Paz has three marinas with space next weekend. Want me to text you the links?</Say>");
    expect(spoken.text).toContain('action="/api/webhooks/twilio/voice/turn?lang=en"');
  });

  it("the poll waits while the assistant is still working", async () => {
    db.on(/FROM support_phone_turns WHERE id = \? AND call_sid = \?/, [{ id: 8, status: "pending" }]);
    const res = await call("/wait?lang=es&turn=8&n=3", {});
    expect(res.text).toContain('<Pause length="1"/>');
    expect(res.text).toContain("turn=8&amp;n=4");
  });

  it("another call can't read this call's turn", async () => {
    db.on(/FROM support_phone_turns WHERE id = \? AND call_sid = \?/, (v) => (v[1] === "CA-other" ? [{ id: 8, status: "done", reply_text: "secret" }] : []));
    const res = await call("/wait?lang=en&turn=8&n=0", {});
    expect(res.text).not.toContain("secret");
    expect(res.text).toContain("<Hangup/>");
  });

  it("[END_CALL] ends the call after the goodbye", async () => {
    db.on(/FROM support_phone_turns WHERE id = \? AND call_sid = \?/, [{ id: 9, status: "done", reply_text: "Happy sailing, goodbye!", end_call: 1 }]);
    const res = await call("/wait?lang=en&turn=9&n=0", {});
    expect(res.text).toMatch(/Happy sailing, goodbye!<\/Say><Hangup\/>/);
  });

  it("continue_by_text moves the caller to SMS", async () => {
    newPhoneChat({ channel: "voice", call_sid: `CA${seq}`, locale: "en" });
    db.on(/INSERT INTO support_phone_turns/, { insertId: 10, affectedRows: 1 });
    fake.script.push(callTool("continue_by_text", { summary: "Wants to change booking dates" }), say("I just texted you. Talk soon! [END_CALL]"));
    await call("/menu?lang=en", { SpeechResult: "I need to change my booking" });
    expect(texts[0].body).toBe("Hi, it's Sofía from DockNow 👋 Let's continue here from your call. Reply anytime.");
    // The SMS chat starts with a hidden note (history must open with a user turn), then the welcome text.
    const all = messages();
    const note = all.findIndex((m) => m.role === "event" && String(m.api_content).includes("Continued from a phone call. What the caller needs: Wants to change booking dates"));
    const welcome = all.findIndex((m) => m.role === "assistant" && String(m.body).startsWith("Hi, it's Sofía"));
    expect(note).toBeGreaterThan(-1);
    expect(welcome).toBe(note + 1);
    expect(db.find(/UPDATE support_phone_turns SET status = \?/)[0].values.slice(0, 3)).toEqual(["done", "I just texted you. Talk soon!", 1]);
  });
});

// ── Staff replies + onboarding links ────────────────────────────────────────
describe("staff replies and invite links", () => {
  it("a staff reply on an SMS ticket is texted back", async () => {
    const from = caller();
    db.on(/FROM hosts WHERE id = \? AND is_active = TRUE/, [{ id: 31, full_name: "Marta Ríos", is_platform_admin: 1, is_active: 1 }]);
    db.on(/SELECT \* FROM support_tickets WHERE ticket_number = \?/, [{ id: 42, ticket_number: "TKT-42", email: "", name: `Caller ${from}`, subject: "Help", support_chat_id: 21 }]);
    db.on(/SELECT id, channel, phone_e164, phone_line_id, status FROM support_chats WHERE id = \?/, [{ id: 21, channel: "sms", phone_e164: from, phone_line_id: 1, status: "handed_off" }]);
    const res = await api.request("POST", "/api/support/admin/tickets/TKT-42/messages", { token: await hostToken(31), body: { message: "Refund sent today." } });
    expect(res.status).toBe(200);
    expect(texts).toEqual([{ to: from, from: DOCKNOW, body: "Marta · DockNow: Refund sent today." }]);
    expect(emails).toHaveLength(0);
  });

  it("the invite link returns the prefill and marks it opened", async () => {
    const token = crypto.randomBytes(24).toString("base64url");
    const hash = crypto.createHash("sha256").update(token).digest("hex");
    db.on(/FROM marina_onboarding_invites i LEFT JOIN marinas m/, (v) =>
      v[0] === hash
        ? [{ id: 3, kind: "new", status: "sent", contact_name: "Luis Mar", contact_email: "luis@marina.mx", contact_phone: "+5215550001", marina_name: "Marina Sol", city: "La Paz", state: null, country: "Mexico", expires_at: new Date(Date.now() + 86400000).toISOString() }]
        : [],
    );
    const res = await api.request("GET", `/api/marina-onboarding-invites/${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ kind: "new", contact_name: "Luis Mar", marina_name: "Marina Sol", city: "La Paz", country: "Mexico", marina: null });
    expect(db.find(/UPDATE marina_onboarding_invites SET status = 'opened'/)).toHaveLength(1);

    const missing = await api.request("GET", `/api/marina-onboarding-invites/${crypto.randomBytes(24).toString("base64url")}`);
    expect(missing.status).toBe(404);
    expect(missing.body.code).toBe("onboarding_invite_not_found");
  });

  it("an expired invite is a 404", async () => {
    db.on(/FROM marina_onboarding_invites i LEFT JOIN marinas m/, [{ id: 4, kind: "new", status: "sent", expires_at: new Date(Date.now() - 1000).toISOString() }]);
    const res = await api.request("GET", `/api/marina-onboarding-invites/${crypto.randomBytes(24).toString("base64url")}`);
    expect(res.status).toBe(404);
  });
});

// ── Several lines (numbers live in support_phone_lines) ─────────────────────
describe("support phone lines", () => {
  const second = (over: Record<string, unknown> = {}) => lineRow({ id: 2, phone_e164: SECOND, label: "MX", is_primary: 0, ...over });

  it("a text to a second line is answered from that line, and the chat remembers it", async () => {
    lines([lineRow(), second()]);
    newPhoneChat({ phone_line_id: 2 });
    fake.script.push(say("Hola, ¿en qué te ayudo?"));
    const from = caller();
    await twilio("/api/webhooks/twilio/sms", { From: from, To: SECOND, Body: "hola", MessageSid: "SMline2", NumMedia: "0" });
    expect(db.find(/INSERT INTO support_chats/)[0].values[8]).toBe(2);
    expect(db.find(/FROM support_chats c LEFT JOIN support_tickets t ON t\.id = c\.ticket_id WHERE c\.phone_e164 = \?/)[0].values.slice(0, 2)).toEqual([from, 2]);
    expect(texts).toEqual([{ to: from, from: SECOND, body: "Hola, ¿en qué te ayudo?" }]);
    expect(fake.calls[0].system[0].text).toContain(SECOND);
  });

  it("texts to a line that is off, or has SMS off, get no answer", async () => {
    lines([lineRow({ is_active: 0 }), second({ sms_enabled: 0 })]);
    await sms(caller(), "hi");
    await twilio("/api/webhooks/twilio/sms", { From: caller(), To: SECOND, Body: "hi", MessageSid: "SMoff2", NumMedia: "0" });
    expect(fake.calls).toHaveLength(0);
    expect(texts).toHaveLength(0);
    expect(db.find(/INSERT INTO support_chat/)).toHaveLength(0);
  });

  it("a text from one of DockNow's own lines is never answered (no loops)", async () => {
    lines([lineRow(), second()]);
    await sms(SECOND, "ping");
    expect(fake.calls).toHaveLength(0);
    expect(texts).toHaveLength(0);
  });

  it("a call to a line with a fixed language skips the language prompt", async () => {
    lines([lineRow(), second({ default_locale: "es" })]);
    newPhoneChat({ channel: "voice" });
    const res = await twilio("/api/webhooks/twilio/voice", { CallSid: `CA${seq}`, From: caller(), To: SECOND });
    expect(res.text).not.toContain("For English, press 1.");
    expect(res.text).toContain("Hola, gracias por llamar a DockNow.");
    expect(res.text).toContain("Soy Sofía, la asistente con inteligencia artificial de DockNow.");
    const insert = db.find(/INSERT INTO support_chats/)[0];
    expect(insert.values[2]).toBe("voice");
    expect(insert.values[8]).toBe(2);
  });

  it("a call to a line with calls off (or an unknown number) hears the short closed message", async () => {
    lines([lineRow({ voice_enabled: 0 })]);
    const off = await call("", {});
    expect(off.text).toContain("Please text this number or visit docknow dot com");
    expect(off.text).toContain("<Hangup/>");
    const unknown = await twilio("/api/webhooks/twilio/voice", { CallSid: "CAx", From: caller(), To: "+15550001111" });
    expect(unknown.text).toContain("<Hangup/>");
    expect(fake.calls).toHaveLength(0);
  });

  it("a staff reply goes out from the primary line when the person's line was turned off", async () => {
    const from = caller();
    lines([lineRow(), second({ is_active: 0 })]);
    db.on(/FROM hosts WHERE id = \? AND is_active = TRUE/, [{ id: 31, full_name: "Marta Ríos", is_platform_admin: 1, is_active: 1 }]);
    db.on(/SELECT \* FROM support_tickets WHERE ticket_number = \?/, [{ id: 42, ticket_number: "TKT-42", email: "", name: `Caller ${from}`, subject: "Help", support_chat_id: 21 }]);
    db.on(/SELECT id, channel, phone_e164, phone_line_id, status FROM support_chats WHERE id = \?/, [{ id: 21, channel: "sms", phone_e164: from, phone_line_id: 2, status: "handed_off" }]);
    const res = await api.request("POST", "/api/support/admin/tickets/TKT-42/messages", { token: await hostToken(31), body: { message: "Done!" } });
    expect(res.status).toBe(200);
    expect(texts).toEqual([{ to: from, from: DOCKNOW, body: "Marta · DockNow: Done!" }]);
  });

  it("no active line at all: nothing is sent, nothing breaks", async () => {
    lines([]);
    await sms(caller(), "hello");
    expect(texts).toHaveLength(0);
    const res = await call("", {});
    expect(res.text).toContain("<Hangup/>");
  });
});

// ── Admin: /api/support/admin/phone-lines ───────────────────────────────────
describe("admin phone-lines endpoints", () => {
  const admin = async (isPlatformAdmin = true) => {
    db.on(/FROM hosts WHERE id = \? AND is_active = TRUE/, [{ id: 31, full_name: "Marta Ríos", is_platform_admin: isPlatformAdmin ? 1 : 0, is_active: 1 }]);
    return hostToken(31);
  };
  /** support_phone_lines rows the handlers read directly (SELECT * … WHERE id = ?) */
  function lineTable(rows: Record<string, any>[]) {
    db.on(/FROM support_phone_lines ORDER BY is_primary DESC, is_active DESC, id ASC/, () => rows);
    db.on(/SELECT \* FROM support_phone_lines WHERE id = \?/, (v) => rows.filter((r) => r.id === Number(v[0])));
    db.on(/SELECT COUNT\(\*\) AS n FROM support_phone_lines WHERE is_active = 1 AND id <> \?/, (v) => [
      { n: rows.filter((r) => r.is_active && r.id !== Number(v[0])).length },
    ]);
    db.on(/SELECT COUNT\(\*\) AS n FROM support_phone_lines WHERE is_active = 1$/, () => [{ n: rows.filter((r) => r.is_active).length }]);
    db.on(/SELECT id FROM support_phone_lines WHERE phone_e164 = \?/, (v) => rows.filter((r) => r.phone_e164 === v[0]));
  }

  it("is for platform admins only", async () => {
    const token = await admin(false);
    for (const [method, path] of [
      ["GET", "/api/support/admin/phone-lines"],
      ["POST", "/api/support/admin/phone-lines"],
      ["PATCH", "/api/support/admin/phone-lines/1"],
      ["POST", "/api/support/admin/phone-lines/1/connect"],
    ] as const) {
      const res = await api.request(method, path, method === "GET" ? { token } : { token, body: {} });
      expect(res.status).toBe(403);
      expect(res.body.code).toBe("platform_admin_required");
    }
    expect((await api.request("GET", "/api/support/admin/phone-lines")).status).toBe(401);
    expect(twilioAccount.updates).toHaveLength(0);
  });

  it("lists lines with live Twilio status, and numbers other apps use are not addable", async () => {
    const token = await admin();
    const ours = twilioNumber(DOCKNOW, { sms_url: OURS_SMS, voice_url: OURS_VOICE });
    twilioAccount.numbers = [ours, twilioNumber("+19497365644", { sms_url: "https://www.ofgllc.com/api/sms", voice_url: "https://www.ofgllc.com/api/voice" }), twilioNumber("+15550002222")];
    twilioAccount.services = [{ sid: "MG1", friendly_name: "Other app", use_inbound_webhook_on_number: false, numbers: [ours.sid] }];
    lineTable([lineRow()]);
    db.on(/GROUP BY c\.phone_line_id/, [{ line_id: 1, sms_chats: 4, calls: 2, open_tickets: 1, last_activity_at: "2026-12-14T10:00:00.000Z" }]);
    const res = await api.request("GET", "/api/support/admin/phone-lines", { token });
    expect(res.status).toBe(200);
    expect(res.body.data.lines[0]).toMatchObject({
      phone_e164: DOCKNOW,
      webhook_status: "connected",
      is_primary: true,
      sms_routed_by_service: "Other app",
      stats: { sms_chats_30d: 4, calls_30d: 2, open_tickets: 1 },
    });
    expect(res.body.data.available).toEqual([
      expect.objectContaining({ phone_e164: "+19497365644", used_by: "www.ofgllc.com" }),
      expect.objectContaining({ phone_e164: "+15550002222", used_by: null }),
    ]);
    expect(res.body.data.webhooks).toEqual({ sms: OURS_SMS, voice: OURS_VOICE });
  });

  it("adding: refuses another app's number and duplicates, adds a free one", async () => {
    const token = await admin();
    const taken = twilioNumber("+19497365644", { sms_url: "https://www.ofgllc.com/api/sms" });
    const free = twilioNumber("+15550002222", { capabilities: { sms: true, voice: false, mms: false } });
    twilioAccount.numbers = [twilioNumber(DOCKNOW), taken, free];
    const rows = [lineRow()];
    lineTable(rows);
    db.on(/INSERT INTO support_phone_lines/, (v) => {
      rows.push({ ...lineRow({ id: 2, is_primary: v[6] }), phone_e164: v[0], twilio_sid: v[1], label: v[2], default_locale: v[3], sms_enabled: v[4], voice_enabled: v[5] } as any);
      return { insertId: 2, affectedRows: 1 };
    });

    const inUse = await api.request("POST", "/api/support/admin/phone-lines", { token, body: { twilio_sid: taken.sid } });
    expect(inUse.status).toBe(409);
    expect(inUse.body).toMatchObject({ code: "twilio_number_in_use", used_by: "www.ofgllc.com" });

    const bad = await api.request("POST", "/api/support/admin/phone-lines", { token, body: { twilio_sid: "nope" } });
    expect(bad.status).toBe(400);

    const ok = await api.request("POST", "/api/support/admin/phone-lines", { token, body: { twilio_sid: free.sid, label: "Backup", default_locale: "es" } });
    expect(ok.status).toBe(201);
    expect(ok.body.data).toMatchObject({ phone_e164: "+15550002222", label: "Backup", default_locale: "es", sms_enabled: true, voice_enabled: false, is_primary: false });

    const dupe = await api.request("POST", "/api/support/admin/phone-lines", { token, body: { twilio_sid: free.sid } });
    expect(dupe.status).toBe(409);
    expect(dupe.body.code).toBe("phone_line_exists");
    expect(twilioAccount.updates).toHaveLength(0); // adding never touches Twilio
  });

  it("updates: primary moves, the primary can't be switched off while others run, a line keeps a channel", async () => {
    const token = await admin();
    lineTable([lineRow(), lineRow({ id: 2, phone_e164: SECOND, is_primary: 0 })]);
    const off = await api.request("PATCH", "/api/support/admin/phone-lines/1", { token, body: { is_active: false } });
    expect(off.status).toBe(409);
    expect(off.body.code).toBe("phone_line_primary");

    const none = await api.request("PATCH", "/api/support/admin/phone-lines/2", { token, body: { sms_enabled: false, voice_enabled: false } });
    expect(none.status).toBe(400);
    expect(none.body.code).toBe("phone_line_no_channel");

    const extra = await api.request("PATCH", "/api/support/admin/phone-lines/2", { token, body: { twilio_sid: "PNx" } });
    expect(extra.status).toBe(400);

    const primary = await api.request("PATCH", "/api/support/admin/phone-lines/2", { token, body: { is_primary: true, label: "MX", default_locale: "es" } });
    expect(primary.status).toBe(200);
    expect(db.find(/UPDATE support_phone_lines SET is_primary = 0 WHERE id <> \?/)[0].values).toEqual([2]);
    const upd = db.find(/UPDATE support_phone_lines SET label = \?/)[0];
    expect(upd.sql).toContain("is_primary = 1");
    expect(upd.values).toEqual(["MX", "es", 2]);

    const missing = await api.request("PATCH", "/api/support/admin/phone-lines/99", { token, body: { label: "x" } });
    expect(missing.status).toBe(404);
  });

  it("connect points both webhooks at DockNow; another app's number needs an explicit takeover", async () => {
    const token = await admin();
    const n = twilioNumber(DOCKNOW, { sms_url: "https://www.ofgllc.com/api/sms" });
    twilioAccount.numbers = [n];
    lineTable([lineRow({ twilio_sid: n.sid })]);

    const blocked = await api.request("POST", "/api/support/admin/phone-lines/1/connect", { token, body: {} });
    expect(blocked.status).toBe(409);
    expect(blocked.body).toMatchObject({ code: "twilio_number_in_use", used_by: "www.ofgllc.com" });
    expect(twilioAccount.updates).toHaveLength(0);

    const forced = await api.request("POST", "/api/support/admin/phone-lines/1/connect", { token, body: { force: true } });
    expect(forced.status).toBe(200);
    expect(twilioAccount.updates[0].form).toEqual({ SmsUrl: OURS_SMS, SmsMethod: "POST", VoiceUrl: OURS_VOICE, VoiceMethod: "POST" });
    expect(db.find(/SET webhooks_connected_at = NOW\(\)/)).toHaveLength(1);
  });

  it("disconnect only clears webhooks that point at DockNow", async () => {
    const token = await admin();
    const n = twilioNumber(DOCKNOW, { sms_url: OURS_SMS, voice_url: "https://voice.example.com/x" });
    twilioAccount.numbers = [n];
    lineTable([lineRow({ twilio_sid: n.sid })]);
    const res = await api.request("POST", "/api/support/admin/phone-lines/1/disconnect", { token, body: {} });
    expect(res.status).toBe(200);
    expect(twilioAccount.updates).toEqual([{ sid: n.sid, form: { SmsUrl: "" } }]);
  });
});
