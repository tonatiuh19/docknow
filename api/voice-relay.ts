/**
 * Natural voice relay (Twilio ConversationRelay ⇄ DockNow), a Vercel Function with WebSockets.
 *
 * Twilio holds one WebSocket per call here (wss://www.docknow.com/api/webhooks/twilio/relay,
 * routed in vercel.json). This file only moves text: every caller turn is POSTed to
 * /api/support/voice/relay in api/index.ts (all of Sofía's logic, tools and tickets live there)
 * and the streamed sentences are forwarded to Twilio for text-to-speech.
 *
 * Self-contained on purpose (only `ws` + Node built-ins): Vercel bundles each api/*.ts on its
 * own, and api/index.ts must not be imported at runtime.
 *
 * Robustness:
 * - The session must present the per-call token from our TwiML (HMAC, bound to CallSid + chat);
 *   Twilio's X-Twilio-Signature on the handshake is checked too and logged when it doesn't match.
 * - Twilio reconnects (applicationReconnect) on close codes 1001/1006/1011/1012/1013: the relay
 *   closes with 1012 before the function's max duration and on shutdown; call state lives in the
 *   DB, so any instance can continue the call.
 * - Silence timer (Twilio has none): "are you still there?", then a polite goodbye.
 * - Interruptions abort the in-flight turn; the API records what the caller actually heard.
 * - Any API failure ends the session with reason "fallback" → the call continues on the classic flow.
 */
import http from "http";
import crypto from "crypto";
import { WebSocketServer, type WebSocket, type RawData } from "ws";

export type RelayEnd = "person" | "handoff" | "end_call" | "silence" | "fallback";

export interface VoiceRelayOptions {
  /** Base URL of the DockNow API the relay calls (no trailing slash). */
  apiOrigin?: () => string;
  /** Twilio auth token (signature check + derived relay key). */
  authToken?: () => string | null;
  /** Silence before "are you still there?" (after the reply finished playing). */
  silenceMs?: number;
  /** Close with 1012 (Twilio reconnects) before the platform's function limit. */
  maxSessionMs?: number;
  /** Time allowed for Twilio's `setup` message after the handshake. */
  setupTimeoutMs?: number;
  /** How long Twilio takes to say `text` (silence and goodbyes wait for it). */
  speechMs?: (text: string) => number;
  /** How long the welcome greeting plays before the first silence check. */
  greetingMs?: number;
  fetchImpl?: typeof fetch;
  log?: (msg: string, data?: Record<string, unknown>) => void;
}

const env = (k: string) => String(process.env[k] || "").trim();

function defaultApiOrigin(): string {
  if (env("SUPPORT_RELAY_API_ORIGIN")) return env("SUPPORT_RELAY_API_ORIGIN").replace(/\/+$/, "");
  if (env("VERCEL_ENV") === "production") return "https://www.docknow.com";
  if (env("VERCEL_URL")) return `https://${env("VERCEL_URL")}`;
  return "http://localhost:8080";
}

export function relayKeyFromAuthToken(token: string): string {
  return crypto.createHash("sha256").update(`docknow-voice-relay:${token}`, "utf8").digest("hex");
}

function hmac(key: string, data: string): string {
  return crypto.createHmac("sha256", key).update(data, "utf8").digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

function tokenValid(key: string, token: string, callSid: string, chat: string): boolean {
  const [expRaw, mac] = String(token || "").split(".");
  const exp = Number(expRaw);
  if (!mac || !Number.isFinite(exp) || exp < Date.now()) return false;
  return safeEqual(mac, hmac(key, `${callSid}.${chat}.${exp}`));
}

/** X-Twilio-Signature for a handshake (no body): HMAC-SHA1 of the URL; scheme undocumented, so try both. */
function twilioHandshakeValid(authToken: string, req: http.IncomingMessage): boolean {
  const sig = String(req.headers["x-twilio-signature"] || "");
  if (!sig) return false;
  const host = String(req.headers["x-forwarded-host"] || req.headers.host || "").split(",")[0].trim();
  const paths = new Set([String(req.url || "/"), "/api/webhooks/twilio/relay"]);
  for (const scheme of ["wss", "https"]) {
    for (const p of paths) {
      const want = crypto.createHmac("sha1", authToken).update(`${scheme}://${host}${p}`, "utf8").digest("base64");
      if (safeEqual(want, sig)) return true;
    }
  }
  return false;
}

/** Rough speaking time for a line (TTS ≈ 15 chars/s) so goodbyes finish before the session ends. */
const defaultSpeechMs = (text: string) => Math.min(20_000, 600 + Math.round((text.length / 15) * 1000));

type Session = {
  callSid: string;
  chat: string;
  token: string;
  lang: "en" | "es";
  turn: AbortController | null;
  silenceTimer: NodeJS.Timeout | null;
  silenceCount: number;
  ending: boolean;
};

export function createVoiceRelay(opts: VoiceRelayOptions = {}): http.Server {
  const apiOrigin = opts.apiOrigin ?? defaultApiOrigin;
  const authToken = opts.authToken ?? (() => env("TWILIO_AUTH_TOKEN") || null);
  const silenceMs = opts.silenceMs ?? 10_000;
  const maxSessionMs = opts.maxSessionMs ?? Number(env("SUPPORT_RELAY_MAX_SESSION_MS") || 25 * 60 * 1000);
  const setupTimeoutMs = opts.setupTimeoutMs ?? 10_000;
  const speechMs = opts.speechMs ?? defaultSpeechMs;
  const greetingMs = opts.greetingMs ?? 9_000;
  const doFetch = opts.fetchImpl ?? fetch;
  const log = opts.log ?? ((msg, data) => console.log(`[voice-relay] ${msg}`, data ?? ""));

  const server = http.createServer((req, res) => {
    // Plain HTTP: health check only.
    res.writeHead(req.method === "GET" ? 200 : 426, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, service: "docknow-voice-relay" }));
  });
  const wss = new WebSocketServer({ server, maxPayload: 256 * 1024 });
  const sockets = new Set<WebSocket>();

  const shutdown = () => {
    for (const ws of sockets) ws.close(1012, "relay restarting");
  };
  process.once("SIGTERM", shutdown);
  // Closing the server also ends live sessions (Twilio reconnects on 1012); otherwise close() waits forever.
  const closeServer = server.close.bind(server);
  server.close = ((callback?: (error?: Error) => void) => {
    process.removeListener("SIGTERM", shutdown);
    shutdown();
    wss.close();
    return closeServer(callback);
  }) as typeof server.close;

  wss.on("connection", (ws, req) => {
    sockets.add(ws);
    const token = authToken();
    const key = token ? relayKeyFromAuthToken(token) : null;
    const signed = token ? twilioHandshakeValid(token, req) : false;
    if (!signed) log("handshake without a matching X-Twilio-Signature (session token still required)");
    let session: Session | null = null;

    const send = (msg: Record<string, unknown>) => {
      if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg));
    };
    const clearSilence = () => {
      if (session?.silenceTimer) clearTimeout(session.silenceTimer);
      if (session) session.silenceTimer = null;
    };
    const armSilence = (afterMs: number) => {
      if (!session || session.ending) return;
      clearSilence();
      session.silenceTimer = setTimeout(() => void step({ kind: "silence", n: session!.silenceCount++ }), afterMs + silenceMs);
    };
    const end = (reason: RelayEnd, afterMs = 0) => {
      if (!session || session.ending) return;
      session.ending = true;
      clearSilence();
      setTimeout(() => {
        send({ type: "end", handoffData: JSON.stringify({ reason, lang: session?.lang }) });
      }, afterMs);
    };

    /** One API step; forwards sentences to Twilio as they arrive. */
    const step = async (body: Record<string, unknown>) => {
      if (!session || session.ending || !key) return;
      session.turn?.abort();
      const controller = new AbortController();
      session.turn = controller;
      const payload = { ...body, callSid: session.callSid, chat: session.chat, token: session.token, lang: session.lang };
      const json = JSON.stringify(payload);
      const ts = Date.now();
      let spoken = "";
      let endReason: string | undefined;
      try {
        const res = await doFetch(`${apiOrigin()}/api/support/voice/relay`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-relay-ts": String(ts), "x-relay-signature": hmac(key, `${ts}.${json}`) },
          body: json,
          signal: controller.signal,
        });
        if (!res.ok || !res.body) throw new Error(`API ${res.status}`);
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buf = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += decoder.decode(value, { stream: true });
          let nl: number;
          while ((nl = buf.indexOf("\n")) >= 0) {
            const line = buf.slice(0, nl).trim();
            buf = buf.slice(nl + 1);
            if (!line) continue;
            const msg = JSON.parse(line) as { t: string; text?: string; lang?: string; end?: string };
            if (msg.t === "text" && msg.text) {
              spoken += `${msg.text} `;
              send({ type: "text", token: `${msg.text} `, last: false });
            } else if (msg.t === "lang" && (msg.lang === "en" || msg.lang === "es")) {
              session.lang = msg.lang;
              const code = msg.lang === "es" ? "es-US" : "en-US";
              send({ type: "language", ttsLanguage: code, transcriptionLanguage: code });
            } else if (msg.t === "done") {
              endReason = msg.end;
            }
          }
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        log("API step failed, falling back to classic", { error: (error as Error)?.message });
        return end("fallback");
      } finally {
        if (session.turn === controller) session.turn = null;
      }
      if (spoken) send({ type: "text", token: "", last: true });
      if (endReason) return end(endReason as RelayEnd, speechMs(spoken));
      armSilence(speechMs(spoken));
    };

    const setupTimer = setTimeout(() => {
      if (!session) ws.close(1008, "no setup");
    }, setupTimeoutMs);
    const lifeTimer = setTimeout(() => ws.close(1012, "relay restarting"), maxSessionMs);

    ws.on("message", (data: RawData) => {
      let msg: any;
      try {
        msg = JSON.parse(data.toString());
      } catch {
        return;
      }
      if (msg?.type === "setup") {
        const p = msg.customParameters || {};
        const callSid = String(msg.callSid || "");
        const chat = String(p.chat || "");
        if (!key || !tokenValid(key, String(p.token || ""), callSid, chat)) {
          log("rejected session: bad or expired token");
          return ws.close(1008, "forbidden");
        }
        clearTimeout(setupTimer);
        session = {
          callSid,
          chat,
          token: String(p.token),
          lang: p.lang === "es" ? "es" : "en",
          turn: null,
          silenceTimer: null,
          silenceCount: 0,
          ending: false,
        };
        // The welcome greeting (TwiML) plays first; give it time before the silence check.
        armSilence(msg.connectionType === "reconnect" ? 0 : greetingMs);
        return;
      }
      if (!session) return;
      if (msg?.type === "prompt" && msg.last !== false) {
        clearSilence();
        session.silenceCount = 0;
        const text = String(msg.voicePrompt || "").trim();
        if (text) void step({ kind: "prompt", text });
        else armSilence(0);
      } else if (msg?.type === "dtmf") {
        clearSilence();
        void step({ kind: "digit", digit: String(msg.digit || "") });
      } else if (msg?.type === "interrupt") {
        session.turn?.abort();
        session.turn = null;
        const spoken = String(msg.utteranceUntilInterrupt || "");
        void (async () => {
          if (!key) return;
          const json = JSON.stringify({ kind: "interrupt", spoken, callSid: session!.callSid, chat: session!.chat, token: session!.token, lang: session!.lang });
          const ts = Date.now();
          await doFetch(`${apiOrigin()}/api/support/voice/relay`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-relay-ts": String(ts), "x-relay-signature": hmac(key, `${ts}.${json}`) },
            body: json,
          }).catch(() => {});
        })();
        armSilence(0);
      } else if (msg?.type === "error") {
        log("Twilio reported an error", { description: msg.description });
      }
    });

    ws.on("close", () => {
      sockets.delete(ws);
      clearTimeout(setupTimer);
      clearTimeout(lifeTimer);
      clearSilence();
      session?.turn?.abort();
    });
    ws.on("error", (error) => log("socket error", { error: error.message }));
  });

  return server;
}

// Vercel: a Function that exports an http.Server gets WebSocket upgrades (Fluid compute).
export default createVoiceRelay();
