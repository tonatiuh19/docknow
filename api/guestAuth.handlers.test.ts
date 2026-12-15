import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import crypto from "crypto";
import { db, fakeMysqlModule, startApi, userToken, type ApiClient } from "./testHarness";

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

let api: ApiClient;
beforeAll(async () => {
  api = await startApi();
}, 60_000);
afterAll(async () => api?.close());
beforeEach(() => {
  db.reset();
  sent.length = 0;
});

const sha = (v: string) => crypto.createHash("sha256").update(v, "utf8").digest("hex");

describe("send-guest-code (live mobile contract + hardening)", () => {
  beforeEach(() => {
    db.on(/SELECT full_name FROM users WHERE id = \?/, [{ full_name: "Ana" }]);
  });

  it("issues a 6-digit crypto code and keeps the success shape", async () => {
    const res = await api.request("POST", "/api/auth/send-guest-code", { body: { userId: 5, email: "ana@test.dev" } });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ success: true, message: "Verification code sent" });
    const insert = db.find(/INSERT INTO user_sessions/)[0];
    expect(String(insert.values[1])).toMatch(/^\d{6}$/);
  });

  it("enforces a cool-down between codes", async () => {
    db.on(/FROM user_sessions WHERE user_id = \? AND created_at > NOW\(\) - INTERVAL 1 HOUR/, [{ total: 1, fresh: 1 }]);
    const res = await api.request("POST", "/api/auth/send-guest-code", { body: { userId: 5, email: "ana@test.dev" } });
    expect(res.status).toBe(429);
    expect(res.body).toMatchObject({ code: "cooldown", retryAfterSeconds: 60 });
    expect(db.find(/INSERT INTO user_sessions/)).toHaveLength(0);
  });

  it("caps codes per hour", async () => {
    db.on(/FROM user_sessions WHERE user_id = \? AND created_at > NOW\(\) - INTERVAL 1 HOUR/, [{ total: 6, fresh: 0 }]);
    const res = await api.request("POST", "/api/auth/send-guest-code", { body: { userId: 5, email: "ana@test.dev" } });
    expect(res.status).toBe(429);
    expect(res.body.code).toBe("rate_limited");
  });

  it("the App Review test account is never rate-limited", async () => {
    db.on(/FROM user_sessions WHERE user_id = \? AND created_at > NOW\(\) - INTERVAL 1 HOUR/, [{ total: 99, fresh: 9 }]);
    const res = await api.request("POST", "/api/auth/send-guest-code", { body: { userId: 5, email: "test@docknow.com" } });
    expect(res.status).toBe(200);
  });
  it("the test account's code expiry fits a TIMESTAMP column (TiDB strict mode rejects > 2038)", async () => {
    db.on(/SELECT full_name FROM users/, [{ full_name: "App Review" }]);
    const res = await api.request("POST", "/api/auth/send-guest-code", { body: { userId: 5, email: "test@docknow.com" } });
    expect(res.status).toBe(200);
    const insert = db.find(/INSERT INTO user_sessions/)[0];
    const expires = new Date(`${String(insert.values[2]).replace(" ", "T")}Z`);
    expect(insert.values[1]).toBe("123456");
    expect(expires.getTime()).toBeGreaterThan(Date.now() + 7 * 24 * 3600_000);
    expect(expires.getUTCFullYear()).toBeLessThan(2038);
  });
});

describe("verify-guest-code: attempt limit", () => {
  const session = (over: Record<string, unknown> = {}) => [
    { id: 9, verification_code: "482913", expires_at: new Date(Date.now() + 600_000), is_verified: 0, failed_attempts: 0, ...over },
  ];

  it("a wrong code counts an attempt without touching the expiry (ON UPDATE column)", async () => {
    db.on(/FROM user_sessions WHERE user_id = \?/, session());
    const res = await api.request("POST", "/api/auth/verify-guest-code", { body: { userId: 5, code: "111111" } });
    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ error: "Invalid verification code", code: "invalid_code" });
    const upd = db.find(/UPDATE user_sessions SET failed_attempts/)[0];
    expect(upd.sql).toMatch(/expires_at = expires_at/);
  });

  it("locks the code after 5 wrong tries, even for the right code", async () => {
    db.on(/FROM user_sessions WHERE user_id = \?/, session({ failed_attempts: 5 }));
    const res = await api.request("POST", "/api/auth/verify-guest-code", { body: { userId: 5, code: "482913" } });
    expect(res.status).toBe(429);
    expect(res.body.code).toBe("too_many_attempts");
  });

  it("the right code signs in and marks the email verified", async () => {
    db.on(/FROM user_sessions WHERE user_id = \?/, session());
    db.on(/SELECT id, email, full_name, user_type, profile_image_url FROM users WHERE id = \?/, [
      { id: 5, email: "ana@test.dev", full_name: "Ana", user_type: "guest", profile_image_url: null },
    ]);
    const res = await api.request("POST", "/api/auth/verify-guest-code", { body: { userId: 5, code: "482913" } });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ success: true, user: { id: 5 } });
    expect(typeof res.body.token).toBe("string");
    expect(db.find(/UPDATE users SET email_verified = 1/)).toHaveLength(1);
  });
});

describe("verify-first sign-up", () => {
  it("send-code: rejects bad and existing emails, stores only a hash", async () => {
    expect((await api.request("POST", "/api/auth/signup/send-code", { body: { email: "nope" } })).body.code).toBe("invalid_email");

    db.on(/SELECT id FROM users WHERE email = \?/, [{ id: 1 }]);
    const taken = await api.request("POST", "/api/auth/signup/send-code", { body: { email: "Ana@Test.dev" } });
    expect(taken.status).toBe(409);
    expect(taken.body.code).toBe("email_exists");

    db.reset();
    const ok = await api.request("POST", "/api/auth/signup/send-code", { body: { email: " New@Test.dev " } });
    expect(ok.status).toBe(200);
    expect(ok.body).toMatchObject({ success: true, expiresInMinutes: 15, resendInSeconds: 60 });
    const insert = db.find(/INSERT INTO guest_signup_codes/)[0];
    expect(insert.values[0]).toBe("new@test.dev");
    expect(String(insert.values[1])).toMatch(/^[a-f0-9]{64}$/);
    expect(db.find(/INSERT INTO users/)).toHaveLength(0);
  });

  it("send-code: cool-down applies per email", async () => {
    db.on(/FROM guest_signup_codes WHERE email = \? AND created_at/, [{ total: 1, fresh: 1 }]);
    const res = await api.request("POST", "/api/auth/signup/send-code", { body: { email: "new@test.dev" } });
    expect(res.status).toBe(429);
    expect(res.body.code).toBe("cooldown");
  });

  it("verify: wrong code counts, lock after 5, right code returns a one-time token", async () => {
    const row = (over: Record<string, unknown> = {}) => [
      { id: 3, code_hash: sha("new@test.dev:123456"), failed_attempts: 0, is_expired: 0, verified_at: null, ...over },
    ];
    db.on(/FROM guest_signup_codes WHERE email = \? AND consumed_at IS NULL/, row());
    const bad = await api.request("POST", "/api/auth/signup/verify", { body: { email: "new@test.dev", code: "654321" } });
    expect(bad.status).toBe(401);
    expect(bad.body.code).toBe("invalid_code");
    expect(db.find(/UPDATE guest_signup_codes SET failed_attempts/)).toHaveLength(1);

    db.on(/FROM guest_signup_codes WHERE email = \? AND consumed_at IS NULL/, row({ failed_attempts: 5 }));
    expect((await api.request("POST", "/api/auth/signup/verify", { body: { email: "new@test.dev", code: "123456" } })).status).toBe(429);

    db.on(/FROM guest_signup_codes WHERE email = \? AND consumed_at IS NULL/, row());
    const good = await api.request("POST", "/api/auth/signup/verify", { body: { email: "new@test.dev", code: "123 456" } });
    expect(good.status).toBe(200);
    expect(good.body.signupToken).toMatch(/^[a-f0-9]{64}$/);
    const upd = db.find(/SET verified_at = UTC_TIMESTAMP\(\), signup_token_hash = \?/)[0];
    expect(upd.values[0]).toBe(sha(good.body.signupToken));
  });

  it("verify: an expired code is rejected", async () => {
    db.on(/FROM guest_signup_codes WHERE email = \? AND consumed_at IS NULL/, [
      { id: 3, code_hash: sha("new@test.dev:123456"), failed_attempts: 0, is_expired: 1, verified_at: null },
    ]);
    const res = await api.request("POST", "/api/auth/signup/verify", { body: { email: "new@test.dev", code: "123456" } });
    expect(res.body.code).toBe("expired");
  });

  describe("complete", () => {
    const token = "a".repeat(64);
    const body = (over: Record<string, unknown> = {}) => ({
      signupToken: token,
      fullName: "  Ana   Ríos ",
      phone: "(612) 555-0101",
      phoneCode: "+52",
      countryCode: "mx",
      adultConfirmed: true,
      locale: "es",
      ...over,
    });

    it("creates a verified guest and signs them in", async () => {
      db.on(/FROM guest_signup_codes WHERE signup_token_hash = \?/, [{ id: 3, email: "new@test.dev" }]);
      db.on(/INSERT INTO users/, { insertId: 77, affectedRows: 1 });
      db.on(/SELECT id, email, full_name, user_type, profile_image_url FROM users WHERE id = \?/, [
        { id: 77, email: "new@test.dev", full_name: "Ana Ríos", user_type: "guest", profile_image_url: null },
      ]);
      const res = await api.request("POST", "/api/auth/signup/complete", { body: body() });
      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ success: true, isNew: true, user: { id: 77 } });
      expect(typeof res.body.token).toBe("string");
      const ins = db.find(/INSERT INTO users/)[0];
      expect(ins.values).toEqual(["new@test.dev", "Ana Ríos", "6125550101", "+52", "MX", "es"]);
      expect(ins.sql).toMatch(/email_verified/);
      expect(db.find(/FROM guest_signup_codes WHERE signup_token_hash = \?/)[0].values[0]).toBe(sha(token));
    });

    it("rejects unknown / expired tokens, missing 18+ confirmation and taken emails", async () => {
      expect((await api.request("POST", "/api/auth/signup/complete", { body: body() })).body.code).toBe("signup_expired");
      expect((await api.request("POST", "/api/auth/signup/complete", { body: body({ signupToken: "x" }) })).body.code).toBe("signup_expired");

      db.on(/FROM guest_signup_codes WHERE signup_token_hash = \?/, [{ id: 3, email: "new@test.dev" }]);
      expect((await api.request("POST", "/api/auth/signup/complete", { body: body({ adultConfirmed: false }) })).body.code).toBe("must_be_adult");
      expect((await api.request("POST", "/api/auth/signup/complete", { body: body({ phoneCode: "52" }) })).body.code).toBe("invalid_phone");

      db.on(/SELECT id FROM users WHERE email = \?/, [{ id: 1 }]);
      const taken = await api.request("POST", "/api/auth/signup/complete", { body: body() });
      expect(taken.status).toBe(409);
      expect(db.find(/INSERT INTO users/)).toHaveLength(0);
    });

    it("a double submit creates only one account", async () => {
      db.on(/FROM guest_signup_codes WHERE signup_token_hash = \?/, [{ id: 3, email: "new@test.dev" }]);
      db.on(/UPDATE guest_signup_codes SET consumed_at/, { affectedRows: 0 });
      const res = await api.request("POST", "/api/auth/signup/complete", { body: body() });
      expect(res.body.code).toBe("signup_expired");
      expect(db.find(/INSERT INTO users/)).toHaveLength(0);
    });
  });
});

describe("complete-profile (Google sign-ups missing name/phone)", () => {
  const ACTIVE_USER = /SELECT \* FROM users WHERE id = \? AND is_active = TRUE/;
  const body = (over: Record<string, unknown> = {}) => ({
    fullName: "  Ana   Ríos ",
    phone: "669 123 4567",
    phoneCode: "+52",
    countryCode: "mx",
    adultConfirmed: true,
    ...over,
  });

  it("requires a guest session", async () => {
    const res = await api.request("POST", "/api/auth/complete-profile", { body: body() });
    expect(res.status).toBe(401);
  });

  it("updates only name, phone and country (never photo, birth date or preferences)", async () => {
    db.on(ACTIVE_USER, [{ id: 5, email: "ana@test.dev", user_type: "guest" }]);
    db.on(/SELECT id, email, full_name, user_type, profile_image_url, phone/, [
      { id: 5, email: "ana@test.dev", full_name: "Ana Ríos", user_type: "guest", phone: "6691234567", phone_code: "+52", country_code: "MX" },
    ]);
    const res = await api.request("POST", "/api/auth/complete-profile", { token: await userToken(5), body: body() });
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ id: 5, phone: "6691234567", country_code: "MX" });
    const upd = db.find(/UPDATE users SET full_name = \?, phone = \?, phone_code = \?, country_code = \?/)[0];
    expect(upd.values).toEqual(["Ana Ríos", "6691234567", "+52", "MX", 5]);
    expect(upd.sql).not.toMatch(/date_of_birth|profile_image_url|notifications/);
  });

  it("same validation codes as sign-up", async () => {
    db.on(ACTIVE_USER, [{ id: 5, email: "ana@test.dev", user_type: "guest" }]);
    const token = await userToken(5);
    expect((await api.request("POST", "/api/auth/complete-profile", { token, body: body({ adultConfirmed: false }) })).body.code).toBe("must_be_adult");
    expect((await api.request("POST", "/api/auth/complete-profile", { token, body: body({ phone: "12" }) })).body.code).toBe("invalid_phone");
    expect((await api.request("POST", "/api/auth/complete-profile", { token, body: body({ fullName: "A" }) })).status).toBe(400);
    expect(db.find(/UPDATE users SET full_name/)).toHaveLength(0);
  });
});
