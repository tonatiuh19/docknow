/**
 * Handler-test harness for api/index.ts: real Express app + real HTTP, fake database.
 *
 * - mysql2's pool is replaced by a scripted fake (`db.on(/regex/, handler)`); every statement is recorded.
 * - Outbound services are mocked by the test file (Resend, Ably). Telegram is a no-op outside production.
 * - Sessions are real JWTs signed with the same JWT_SECRET the API uses.
 *
 * Usage (in a *.test.ts):
 *   vi.mock("mysql2/promise", () => fakeMysqlModule());   // hoisted: import fakeMysqlModule first
 *   const api = await startApi();  ...  await api.close();
 */
import "dotenv/config";
import type { AddressInfo } from "net";
import type { Server } from "http";
import { SignJWT } from "jose";

type Row = Record<string, unknown>;
type Result = Row[] | { affectedRows?: number; insertId?: number };
type Handler = (values: unknown[], sql: string) => Result | Promise<Result>;

export interface FakeDb {
  /** First matching rule wins (most recent registration first, so tests can override defaults). */
  on(pattern: RegExp, handler: Handler | Result): FakeDb;
  /** Every executed statement, in order. */
  calls: { sql: string; values: unknown[] }[];
  /** Statements matching a pattern. */
  find(pattern: RegExp): { sql: string; values: unknown[] }[];
  reset(): void;
}

const norm = (sql: string) => sql.replace(/\s+/g, " ").trim();

const rules: { pattern: RegExp; handler: Handler }[] = [];

export const db: FakeDb = {
  calls: [],
  on(pattern, handler) {
    rules.unshift({ pattern, handler: typeof handler === "function" ? (handler as Handler) : () => handler as Result });
    return db;
  },
  find(pattern) {
    return db.calls.filter((c) => pattern.test(c.sql));
  },
  reset() {
    rules.length = 0;
    db.calls.length = 0;
  },
};

async function execute(sql: string | { sql: string }, values: unknown[] = []): Promise<[Result, unknown]> {
  const s = norm(typeof sql === "string" ? sql : sql.sql);
  db.calls.push({ sql: s, values });
  for (const r of rules) {
    if (r.pattern.test(s)) return [await r.handler(values, s), []];
  }
  // Defaults: reads return nothing, writes "succeed".
  return [/^(SELECT|SHOW|WITH|EXPLAIN)\b/i.test(s) ? [] : { affectedRows: 1, insertId: 1 }, []];
}

/** vi.mock("mysql2/promise", () => fakeMysqlModule()) */
export function fakeMysqlModule() {
  const pool = {
    execute,
    query: execute,
    getConnection: async () => ({ execute, query: execute, release() {}, beginTransaction: async () => {}, commit: async () => {}, rollback: async () => {} }),
    on() {},
    end: async () => {},
  };
  const mod = { createPool: () => pool, createConnection: async () => pool };
  return { ...mod, default: mod };
}

export async function hostToken(id: number): Promise<string> {
  return sign({ host: { id, email: `host${id}@test.dev` } });
}

export async function userToken(id: number): Promise<string> {
  return sign({ user: { id, email: `user${id}@test.dev` } });
}

async function sign(payload: Record<string, unknown>): Promise<string> {
  const secret = new TextEncoder().encode(process.env.JWT_SECRET || "your-secret-key-change-in-production");
  return new SignJWT(payload).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("1h").sign(secret);
}

export interface ApiClient {
  /** Base URL of the running server, e.g. http://127.0.0.1:53211 */
  url: string;
  request(method: string, path: string, opts?: { token?: string; body?: unknown; headers?: Record<string, string> }): Promise<{ status: number; body: any }>;
  /** application/x-www-form-urlencoded POST (webhooks such as Twilio). Returns the raw text body. */
  postForm(path: string, form: Record<string, string>, headers?: Record<string, string>): Promise<{ status: number; text: string }>;
  close(): Promise<void>;
}

/** Boot createServer() on a random local port. */
export async function startApi(): Promise<ApiClient> {
  const mod: any = await import("./index");
  const app = mod.createServer();
  const server: Server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}`,
    async postForm(path, form, headers = {}) {
      const res = await fetch(`http://127.0.0.1:${port}${path}`, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded", ...headers },
        body: new URLSearchParams(form).toString(),
      });
      return { status: res.status, text: await res.text() };
    },
    async request(method, path, opts = {}) {
      const res = await fetch(`http://127.0.0.1:${port}${path}`, {
        method,
        headers: {
          "content-type": "application/json",
          ...(opts.token ? { authorization: `Bearer ${opts.token}` } : {}),
          ...(opts.headers || {}),
        },
        body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      });
      const text = await res.text();
      let body: any = text;
      try {
        body = JSON.parse(text);
      } catch {
        /* non-JSON */
      }
      return { status: res.status, body };
    },
    close: () => new Promise((resolve) => server.close(() => resolve())),
  };
}
