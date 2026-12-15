import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import axios from "axios";
import crypto from "crypto";
import type { AddressInfo } from "net";
import type http from "http";
import { WebSocket } from "ws";
import { db, fakeMysqlModule, startApi, type ApiClient } from "./testHarness";
import { callTool, createFakeAnthropic, hang, say, twilioSign } from "./supportTestKit";
import { createVoiceRelay, relayKeyFromAuthToken } from "./voice-relay";

/**
 * Natural voice end to end: a real WebSocket client plays Twilio ConversationRelay against the real
 * relay (api/voice-relay.ts), which calls the real API (/api/support/voice/relay) with a fake DB
 * and a scripted model.
 */
vi.mock("mysql2/promise", () => fakeMysqlModule());
vi.mock("resend", () => ({ Resend: class { emails = { send: vi.fn(async () => ({ id: "test" })) }; } }));

const TOKEN = "twilio-test-token";
const DOCKNOW = "+19498765484";
process.env.SUPPORT_AI_API_KEY = "test-key";
process.env.TWILIO_ACCOUNT_SID = "ACtest";
process.env.TWILIO_AUTH_TOKEN = TOKEN;
delete process.env.SUPPORT_PHONE_ENABLED;
delete process.env.SUPPORT_AI_ENABLED;
delete process.env.APP_URL;
delete process.env.SUPPORT_RELAY_URL;

const fake = createFakeAnthropic();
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

let api: ApiClient;
let mod: any;
let relay: http.Server;
let relayPort = 0;
let apiDown = false;
beforeAll(async () => {
  api = await startApi();
  mod = await import("./index");
  mod.__setSupportAiClientForTests(fake.client);
  relay = createVoiceRelay({
    apiOrigin: () => (apiDown ? "http://127.0.0.1:9" : api.url),
    authToken: () => TOKEN,
    silenceMs: 150,
    setupTimeoutMs: 300,
    speechMs: () => 50,
    greetingMs: 0,
    log: () => {},
  });
  await new Promise<void>((r) => relay.listen(0, "127.0.0.1", () => r()));
  relayPort = (relay.address() as AddressInfo).port;
}, 60_000);
afterAll(async () => {
  await new Promise((r) => relay?.close(r));
  await api?.close();
});

let seq = 0;
beforeEach(() => {
  db.reset();
  fake.reset();
  texts.length = 0;
  apiDown = false;
  seq += 1;
  mod.__clearSupportLinesCacheForTests();
  db.on(/SELECT \* FROM support_phone_lines ORDER BY is_primary DESC, id ASC/, [line()]);
});

// ── Helpers ─────────────────────────────────────────────────────────────────
const line = (over: Record<string, unknown> = {}) => ({
  id: 1, phone_e164: DOCKNOW, twilio_sid: "PN1", label: "US", default_locale: null, sms_enabled: 1, voice_enabled: 1,
  voice_engine: "natural", is_active: 1, is_primary: 1, webhooks_connected_at: null, created_at: "2026-12-01",
  ...over,
});
const callSid = () => `CA${String(seq).padStart(32, "0")}`;
const caller = () => `+1555${String(1000000 + seq).slice(-7)}`;
const CHAT = () => `relayCHAT${seq}`;
const chatRow = (over: Record<string, unknown> = {}) => ({
  id: 40 + seq, public_id: CHAT(), actor_type: "visitor", channel: "voice", phone_e164: caller(), call_sid: callSid(),
  phone_line_id: 1, voice_engine: "natural", status: "active", locale: "en", user_message_count: 0,
  ticket_id: null, ticket_number: null, ticket_status: null, last_message_at: new Date().toISOString(), created_at: new Date().toISOString(),
  ...over,
});
/** The call's chat exists (relay steps look it up by public id + CallSid). */
function existingChat(over: Record<string, unknown> = {}) {
  const row = chatRow(over);
  db.on(/WHERE c\.public_id = \? AND c\.call_sid = \? AND c\.channel = 'voice'/, (v) => (v[0] === row.public_id && v[1] === row.call_sid ? [row] : []));
  db.on(/FROM support_chats c LEFT JOIN support_tickets t ON t\.id = c\.ticket_id WHERE c\.call_sid = \? LIMIT 1/, [row]);
  return row;
}
const messages = () =>
  db.find(/INSERT INTO support_chat_messages/).map((c) => ({ role: c.values[2], body: c.values[3], api_content: c.values[4], meta: c.values[5] }));
function replayHistory() {
  db.on(/SELECT role, body, api_content, meta_json FROM support_chat_messages/, () =>
    messages().map((m) => ({ role: m.role, body: m.body, api_content: m.api_content, meta_json: m.meta })),
  );
}
const relayKey = relayKeyFromAuthToken(TOKEN);
const mint = (sid: string, chat: string, exp = Date.now() + 60_000) =>
  `${exp}.${crypto.createHmac("sha256", relayKey).update(`${sid}.${chat}.${exp}`, "utf8").digest("base64url")}`;

async function twilio(path: string, form: Record<string, string>) {
  const headers = { "x-twilio-signature": twilioSign(TOKEN, `${api.url}${path}`, form) };
  const res = await api.postForm(path, form, headers);
  await mod.__flushSupportPhoneJobsForTests();
  return res;
}

/** A fake ConversationRelay: connects, sends setup, collects what the relay sends back. */
async function twilioRelay(setup: Record<string, unknown> | null = {}) {
  const ws = new WebSocket(`ws://127.0.0.1:${relayPort}/api/webhooks/twilio/relay`);
  const inbox: any[] = [];
  let closed: { code: number } | null = null;
  ws.on("message", (d) => inbox.push(JSON.parse(d.toString())));
  ws.on("close", (code) => (closed = { code }));
  await new Promise((r, j) => (ws.once("open", r), ws.once("error", j)));
  const send = (m: Record<string, unknown>) => ws.send(JSON.stringify(m));
  if (setup) {
    send({
      type: "setup",
      callSid: callSid(),
      from: caller(),
      to: DOCKNOW,
      customParameters: { chat: CHAT(), lang: "en", token: mint(callSid(), CHAT()) },
      ...setup,
    });
  }
  const waitFor = async (pred: (inbox: any[]) => boolean, ms = 4000) => {
    const start = Date.now();
    while (!pred(inbox)) {
      if (Date.now() - start > ms) throw new Error(`timeout; got ${JSON.stringify(inbox)}`);
      await new Promise((r) => setTimeout(r, 15));
    }
  };
  return { ws, inbox, send, waitFor, closed: () => closed };
}
const spoken = (inbox: any[]) => inbox.filter((m) => m.type === "text" && m.token).map((m) => m.token).join("").trim();
const endOf = (inbox: any[]) => {
  const e = inbox.find((m) => m.type === "end");
  return e ? JSON.parse(e.handoffData) : null;
};

// ── Choosing the engine ─────────────────────────────────────────────────────
describe("natural voice: TwiML", () => {
  function newCall() {
    db.on(/INSERT INTO support_chats/, { insertId: 77, affectedRows: 1 });
    db.on(/FROM support_chats c LEFT JOIN support_tickets t ON t\.id = c\.ticket_id WHERE c\.id = \?/, [chatRow({ id: 77, public_id: "PUBchat77" })]);
  }

  it("after the language choice a natural line connects ConversationRelay with a token the relay accepts", async () => {
    newCall();
    const res = await twilio("/api/webhooks/twilio/voice/language?tries=0", { CallSid: callSid(), From: caller(), To: DOCKNOW, Digits: "2" });
    expect(res.text).toContain('<Connect action="/api/webhooks/twilio/voice/relay-end?lang=es&amp;n=0">');
    expect(res.text).toContain('url="wss://www.docknow.com/api/webhooks/twilio/relay"');
    expect(res.text).toContain('language="es-US"');
    expect(res.text).toContain('applicationReconnect="true"');
    expect(res.text).toContain('dtmfDetection="true"');
    expect(res.text).toContain("Soy Sofía, la asistente con inteligencia artificial de DockNow.");
    expect(res.text).toContain('<Language code="en-US"');
    expect(res.text).toContain('<Parameter name="chat" value="PUBchat77"/>');
    expect(db.find(/UPDATE support_chats SET voice_engine = \?/)[0].values[0]).toBe("natural");
    const token = res.text.match(/<Parameter name="token" value="([^"]+)"/)![1];
    expect(token).toMatch(/^\d+\.[A-Za-z0-9_-]+$/);
    // The relay validates it with the same derived key.
    const [exp, mac] = token.split(".");
    expect(crypto.createHmac("sha256", relayKey).update(`${callSid()}.PUBchat77.${exp}`).digest("base64url")).toBe(mac);
  });

  it("a classic line, or a tripped circuit breaker, keeps the classic menu", async () => {
    newCall();
    db.on(/relay_failed_at > DATE_SUB/, [{ n: 3 }]);
    const tripped = await twilio("/api/webhooks/twilio/voice/language?tries=0", { CallSid: callSid(), From: caller(), To: DOCKNOW, Digits: "1" });
    expect(tripped.text).not.toContain("<ConversationRelay");
    expect(tripped.text).toContain("Press 1 for help finding a marina");
    expect(db.find(/UPDATE support_chats SET voice_engine = \?/)[0].values[0]).toBe("classic");

    db.reset();
    mod.__clearSupportLinesCacheForTests();
    db.on(/SELECT \* FROM support_phone_lines ORDER BY is_primary DESC, id ASC/, [line({ voice_engine: "classic" })]);
    newCall();
    const classic = await twilio("/api/webhooks/twilio/voice/language?tries=0", { CallSid: callSid(), From: caller(), To: DOCKNOW, Digits: "1" });
    expect(classic.text).not.toContain("<ConversationRelay");
  });
});

// ── The relay ───────────────────────────────────────────────────────────────
describe("natural voice: relay session", () => {
  it("streams the reply to Twilio sentence by sentence, then ends the turn", async () => {
    existingChat();
    replayHistory();
    fake.script.push(say("La Paz has **three** marinas with space. Want me to text you the links?"));
    const t = await twilioRelay();
    t.send({ type: "prompt", voicePrompt: "Any marinas in La Paz next weekend?", last: true });
    await t.waitFor((i) => i.some((m) => m.type === "text" && m.last === true));
    const tokens = t.inbox.filter((m) => m.type === "text" && m.token).map((m) => m.token.trim());
    expect(tokens).toEqual(["La Paz has three marinas with space.", "Want me to text you the links?"]);
    expect(fake.calls[0].system[0].text).toContain("PHONE CALL");
    expect(fake.calls[0].messages.at(-1).content.at(-1).text).toBe("Any marinas in La Paz next weekend?");
    expect(messages().map((m) => m.role)).toEqual(["user", "assistant"]);
    expect(endOf(t.inbox)).toBeNull();
    t.ws.close();
  });

  it("tools run server-side: the caller hears the lead-in line, then the answer", async () => {
    existingChat();
    replayHistory();
    fake.script.push(callTool("search_marinas", { query: "La Paz" }, "Let me look."), say("I found Marina Costa."));
    const t = await twilioRelay();
    t.send({ type: "prompt", voicePrompt: "marinas in la paz", last: true });
    await t.waitFor((i) => i.some((m) => m.type === "text" && m.last === true));
    expect(spoken(t.inbox)).toBe("Let me look. I found Marina Costa.");
    t.ws.close();
  });

  it("[END_CALL] says goodbye and then ends the session cleanly", async () => {
    existingChat();
    replayHistory();
    fake.script.push(say("Thanks for calling DockNow, goodbye! [END_CALL]"));
    const t = await twilioRelay();
    t.send({ type: "prompt", voicePrompt: "that's all, thanks", last: true });
    await t.waitFor((i) => !!endOf(i), 6000);
    expect(spoken(t.inbox)).toBe("Thanks for calling DockNow, goodbye!");
    expect(endOf(t.inbox)).toEqual({ reason: "end_call", lang: "en" });
  });

  it("pressing 3 ends the session for a person; 9 switches the language", async () => {
    existingChat();
    const t = await twilioRelay();
    t.send({ type: "dtmf", digit: "9" });
    await t.waitFor((i) => i.some((m) => m.type === "language"));
    expect(t.inbox.find((m) => m.type === "language")).toEqual({ type: "language", ttsLanguage: "es-US", transcriptionLanguage: "es-US" });
    expect(spoken(t.inbox)).toBe("Claro, seguimos en español.");
    expect(db.find(/UPDATE support_chats SET locale = \? WHERE id = \?/)[0].values[0]).toBe("es");
    t.send({ type: "dtmf", digit: "3" });
    await t.waitFor((i) => !!endOf(i));
    expect(endOf(t.inbox)).toEqual({ reason: "person", lang: "es" });
  });

  it("an interruption stops the reply and records what the caller heard", async () => {
    existingChat();
    replayHistory();
    fake.script.push(hang("Sure, there are several options and"));
    const t = await twilioRelay();
    t.send({ type: "prompt", voicePrompt: "tell me about slips", last: true });
    await new Promise((r) => setTimeout(r, 150));
    t.send({ type: "interrupt", utteranceUntilInterrupt: "Sure, there are", durationUntilInterruptMs: 900 });
    await t.waitFor(() => messages().some((m) => String(JSON.stringify(m.api_content)).includes("They only heard")), 3000);
    const note = messages().find((m) => String(JSON.stringify(m.api_content)).includes("They only heard"))!;
    expect(String(note.body ?? "") + JSON.stringify(note.api_content)).toContain("Sure, there are");
    // The partial reply was kept as text-only history (no dangling tool calls).
    await t.waitFor(() => messages().some((m) => m.role === "assistant"), 3000);
    expect(messages().find((m) => m.role === "assistant")!.body).toBe("Sure, there are several options and");
    expect(t.inbox.some((m) => m.last === true)).toBe(false);
    t.ws.close();
  });

  it("silence: asks if they're still there, then says goodbye", async () => {
    existingChat();
    const t = await twilioRelay({ connectionType: "reconnect" });
    await t.waitFor((i) => !!endOf(i), 6000);
    expect(spoken(t.inbox)).toBe("Are you still there? Tell me how I can help, or press 3 for a person.");
    expect(endOf(t.inbox)).toEqual({ reason: "silence", lang: "en" });
  });

  it("if the API can't be reached, the session ends with fallback (classic takes over)", async () => {
    existingChat();
    apiDown = true;
    const t = await twilioRelay();
    t.send({ type: "prompt", voicePrompt: "hello?", last: true });
    await t.waitFor((i) => !!endOf(i));
    expect(endOf(t.inbox)).toEqual({ reason: "fallback", lang: "en" });
  });

  it("rejects sessions without a valid token, and handshakes that never send setup", async () => {
    existingChat();
    const forged = await twilioRelay({ customParameters: { chat: CHAT(), lang: "en", token: mint(callSid(), "someOtherChat") } });
    await forged.waitFor(() => forged.closed() !== null);
    expect(forged.closed()!.code).toBe(1008);
    const expired = await twilioRelay({ customParameters: { chat: CHAT(), lang: "en", token: mint(callSid(), CHAT(), Date.now() - 1) } });
    await expired.waitFor(() => expired.closed() !== null);
    expect(expired.closed()!.code).toBe(1008);
    const silent = await twilioRelay(null);
    await silent.waitFor(() => silent.closed() !== null);
    expect(silent.closed()!.code).toBe(1008);
    expect(fake.calls).toHaveLength(0);
  });
});

// ── The API step endpoint ───────────────────────────────────────────────────
describe("natural voice: /api/support/voice/relay", () => {
  it("refuses unsigned, forged or replayed requests", async () => {
    existingChat();
    const body = { kind: "prompt", callSid: callSid(), chat: CHAT(), token: mint(callSid(), CHAT()), lang: "en", text: "hi" };
    expect((await api.request("POST", "/api/support/voice/relay", { body })).status).toBe(403);
    const ts = Date.now() - 10 * 60 * 1000;
    const sig = crypto.createHmac("sha256", relayKey).update(`${ts}.${JSON.stringify(body)}`).digest("base64url");
    const old = await api.request("POST", "/api/support/voice/relay", { body, headers: { "x-relay-ts": String(ts), "x-relay-signature": sig } });
    expect(old.status).toBe(403);
    expect(fake.calls).toHaveLength(0);
  });
});

// ── When ConversationRelay ends ─────────────────────────────────────────────
describe("natural voice: /voice/relay-end", () => {
  const end = (form: Record<string, string>, q = "lang=en&n=0") =>
    twilio(`/api/webhooks/twilio/voice/relay-end?${q}`, { CallSid: callSid(), From: caller(), To: DOCKNOW, CallStatus: "in-progress", ...form });

  it("person → ticket, text-back from the line, goodbye", async () => {
    existingChat();
    db.on(/INSERT INTO support_tickets/, { insertId: 55, affectedRows: 1 });
    const res = await end({ SessionStatus: "ended", HandoffData: JSON.stringify({ reason: "person" }) });
    expect(res.text).toContain("A person from our team will text you at this number shortly.");
    expect(res.text).toContain("<Hangup/>");
    expect(texts[0]).toMatchObject({ to: caller(), from: DOCKNOW });
  });

  it("end_call / handoff hang up; silence says goodbye first", async () => {
    existingChat();
    expect((await end({ HandoffData: JSON.stringify({ reason: "end_call" }) })).text).toContain("<Response><Hangup/></Response>");
    const silence = await end({ HandoffData: JSON.stringify({ reason: "silence" }) });
    expect(silence.text).toContain("Thanks for calling DockNow");
    expect(silence.text).toContain("<Hangup/>");
  });

  it("a relay failure continues the same call on the classic flow and trips the breaker count", async () => {
    existingChat();
    const res = await end({ SessionStatus: "failed", ErrorCode: "64102" });
    expect(res.text).toContain("Sorry about that. What can I help you with?");
    expect(res.text).toContain('action="/api/webhooks/twilio/voice/turn?lang=en"');
    expect(db.find(/SET relay_failed_at = NOW\(\), voice_engine = 'classic'/)).toHaveLength(1);
    const fallback = await end({ HandoffData: JSON.stringify({ reason: "fallback" }) });
    expect(fallback.text).toContain("/api/webhooks/twilio/voice/turn?lang=en");
  });

  it("a session that just stopped (relay restart) reconnects once more, then goes classic", async () => {
    existingChat();
    const again = await end({ SessionStatus: "completed" });
    expect(again.text).toContain("<ConversationRelay");
    expect(again.text).toContain("relay-end?lang=en&amp;n=1");
    expect(again.text).toContain("Sorry about that, I&apos;m back. Go ahead.");
    const last = await end({ SessionStatus: "completed" }, "lang=en&n=2");
    expect(last.text).not.toContain("<ConversationRelay");
  });

  it("does nothing once the caller has hung up", async () => {
    existingChat();
    const res = await end({ CallStatus: "completed", SessionStatus: "ended" });
    expect(res.text).toBe('<?xml version="1.0" encoding="UTF-8"?><Response></Response>');
  });
});
