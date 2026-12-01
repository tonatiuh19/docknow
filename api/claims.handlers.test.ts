import crypto from "crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db, fakeMysqlModule, hostToken, startApi, type ApiClient } from "./testHarness";

const sent = vi.hoisted(() => ({ emails: [] as any[] }));
vi.mock("mysql2/promise", () => fakeMysqlModule());
vi.mock("resend", () => ({
  Resend: class {
    emails = { send: async (m: any) => (sent.emails.push(m), { id: "test" }) };
  },
}));
vi.mock("@ably/pubsub-server", () => ({ createHttpClient: () => ({ channels: { get: () => ({ publish: async () => {} }) } }) }));

let api: ApiClient;
beforeAll(async () => {
  api = await startApi();
}, 60_000);
afterAll(async () => api?.close());
beforeEach(() => {
  db.reset();
  sent.emails.length = 0;
});

const sha = (v: string) => crypto.createHash("sha256").update(v, "utf8").digest("hex");
const MARINA = /SELECT id, name, slug, website_url, contact_phone, is_directory_only, claim_status, is_active FROM marinas WHERE id = \?/;
const marina = (over: Record<string, unknown> = {}) => ({
  id: 7, name: "Lamb's Marina", slug: "lambs-marina", website_url: "https://www.lambsmarina.com/", contact_phone: "+1 252-338-1957",
  is_directory_only: 1, claim_status: "unclaimed", is_active: 1, ...over,
});
const future = () => new Date(Date.now() + 10 * 60_000).toISOString().slice(0, 19).replace("T", " ");
const past = () => new Date(Date.now() - 60_000).toISOString().slice(0, 19).replace("T", " ");
const claimRow = (over: Record<string, unknown> = {}) => ({
  id: 3, public_id: "11111111-2222-3333-4444-555555555555", marina_id: 7, kind: "claim", status: "email_pending",
  full_name: "Ana Owner", email: "ana@lambsmarina.com", email_code_hash: sha("11111111-2222-3333-4444-555555555555:123456"),
  email_code_expires_at: future(), email_code_attempts: 0, email_domain_match: 1, marina_name: "Lamb's Marina", ...over,
});
const asPlatformAdmin = (isAdmin: boolean) =>
  db.on(/SELECT \* FROM hosts WHERE id = \? AND is_active = TRUE/, [{ id: 99, email: "staff@docknow.com", is_active: 1, is_platform_admin: isAdmin ? 1 : 0 }]);

describe("POST /api/marinas/:id/claims (start)", () => {
  const body = { fullName: "Ana Owner", email: "Ana@LambsMarina.com", jobTitle: "Owner" };

  it("404 for an unknown or inactive marina", async () => {
    expect((await api.request("POST", "/api/marinas/7/claims", { body })).status).toBe(404);
    db.on(MARINA, [marina({ is_active: 0 })]);
    expect((await api.request("POST", "/api/marinas/7/claims", { body })).status).toBe(404);
  });

  it("400 without a name or with an invalid email", async () => {
    db.on(MARINA, [marina()]);
    expect((await api.request("POST", "/api/marinas/7/claims", { body: { ...body, email: "nope" } })).status).toBe(400);
    expect((await api.request("POST", "/api/marinas/7/claims", { body: { ...body, fullName: "" } })).status).toBe(400);
  });

  it("409 not_claimable for a marina already managed on DockNow", async () => {
    db.on(MARINA, [marina({ is_directory_only: 0 })]);
    const res = await api.request("POST", "/api/marinas/7/claims", { body });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe("not_claimable");
  });

  it("429 after 5 attempts per email per hour", async () => {
    db.on(MARINA, [marina()]).on(/AS by_email/, [{ by_email: 5, by_ip: 0 }]);
    const res = await api.request("POST", "/api/marinas/7/claims", { body });
    expect(res.status).toBe(429);
    expect(sent.emails).toHaveLength(0);
  });

  it("201: stores a hashed code (never the code), lowercases the email, flags the website domain match, emails the code", async () => {
    db.on(MARINA, [marina()]).on(/AS by_email/, [{ by_email: 0, by_ip: 0 }]);
    const res = await api.request("POST", "/api/marinas/7/claims", { body });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ kind: "claim", codeExpiresInMinutes: 15 });
    const insert = db.find(/INSERT INTO marina_claims/)[0];
    expect(insert.values).toContain("ana@lambsmarina.com");
    const hash = insert.values.find((v) => typeof v === "string" && /^[0-9a-f]{64}$/.test(v));
    expect(hash).toBeTruthy();
    expect(insert.values).toContain(1); // email_domain_match
    expect(sent.emails).toHaveLength(1);
    const code = /(\d{6})/.exec(sent.emails[0].subject)![1];
    expect(insert.values.some((v) => v === code)).toBe(false);
    expect(hash).toBe(sha(`${res.body.data.claimId}:${code}`));
  });

  it("free-mail addresses never count as a website domain match", async () => {
    db.on(MARINA, [marina({ website_url: "https://gmail.com" })]).on(/AS by_email/, [{ by_email: 0, by_ip: 0 }]);
    await api.request("POST", "/api/marinas/7/claims", { body: { ...body, email: "ana@gmail.com" } });
    const insert = db.find(/INSERT INTO marina_claims/)[0];
    expect(insert.values.at(-2)).toBe(0);
  });

  it("an already claimed marina files an ownership dispute instead", async () => {
    db.on(MARINA, [marina({ claim_status: "claimed", is_directory_only: 0 })]).on(/AS by_email/, [{ by_email: 0, by_ip: 0 }]);
    const res = await api.request("POST", "/api/marinas/7/claims", { body });
    expect(res.status).toBe(201);
    expect(res.body.data.kind).toBe("ownership_dispute");
  });
});

describe("POST /api/marinas/:id/claims/:claimId/verify", () => {
  const CLAIM = /FROM marina_claims c JOIN marinas m ON m.id = c.marina_id WHERE c.public_id = \?/;
  const path = "/api/marinas/7/claims/11111111-2222-3333-4444-555555555555/verify";

  it("404 for an unknown claim (or a claim of another marina)", async () => {
    expect((await api.request("POST", path, { body: { code: "123456" } })).status).toBe(404);
  });

  it("wrong code → 400 invalid_code and the attempt is counted", async () => {
    db.on(CLAIM, [claimRow()]);
    const res = await api.request("POST", path, { body: { code: "000000" } });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe("invalid_code");
    expect(db.find(/email_code_attempts = email_code_attempts \+ 1/)).toHaveLength(1);
  });

  it("expired code → 400 expired", async () => {
    db.on(CLAIM, [claimRow({ email_code_expires_at: past() })]);
    const res = await api.request("POST", path, { body: { code: "123456" } });
    expect(res.body.code).toBe("expired");
  });

  it("5 failed attempts lock the code even if the next guess is right", async () => {
    db.on(CLAIM, [claimRow({ email_code_attempts: 5 })]);
    const res = await api.request("POST", path, { body: { code: "123456" } });
    expect(res.status).toBe(429);
    expect(db.find(/status = 'pending_review'/)).toHaveLength(0);
  });

  it("right code → pending_review, code hash wiped, claimant emailed", async () => {
    db.on(CLAIM, [claimRow()]);
    const res = await api.request("POST", path, { body: { code: "123 456" } });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ status: "pending_review", emailDomainMatch: true });
    expect(db.find(/SET status = 'pending_review', email_verified_at = UTC_TIMESTAMP\(\), email_code_hash = NULL/)).toHaveLength(1);
    expect(sent.emails.some((m) => /We received your claim/.test(m.subject))).toBe(true);
  });

  it("an already verified claim is not re-verified", async () => {
    db.on(CLAIM, [claimRow({ status: "pending_review" })]);
    const res = await api.request("POST", path, { body: { code: "999999" } });
    expect(res.body.data.status).toBe("pending_review");
    expect(db.find(/UPDATE marina_claims/)).toHaveLength(0);
  });
});

describe("platform review (hosts.is_platform_admin)", () => {
  const REVIEW = /FROM marina_claims c JOIN marinas m ON m\.id = c\.marina_id WHERE c\.id = \?/;

  it("rejects non-platform hosts on every review endpoint", async () => {
    asPlatformAdmin(false);
    const token = await hostToken(99);
    for (const [m, p] of [
      ["GET", "/api/platform/marina-claims"],
      ["POST", "/api/platform/marina-claims/3/approve"],
      ["POST", "/api/platform/marina-claims/3/reject"],
      ["POST", "/api/platform/marina-claims/3/phone-check"],
    ] as const) {
      expect((await api.request(m, p, { token, body: m === "GET" ? undefined : {} })).status).toBe(403);
    }
    expect(db.find(/UPDATE marina_claims|INSERT INTO hosts/)).toHaveLength(0);
  });

  it("401 without a session", async () => {
    expect((await api.request("GET", "/api/platform/marina-claims")).status).toBe(401);
  });

  it("approve requires both email and phone verification", async () => {
    asPlatformAdmin(true);
    db.on(REVIEW, [claimRow({ status: "pending_review", email_verified_at: past(), phone_verified_at: null })]);
    const res = await api.request("POST", "/api/platform/marina-claims/3/approve", { token: await hostToken(99), body: {} });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe("not_verified");
    expect(db.find(/INSERT INTO hosts|claim_status = 'claimed'/)).toHaveLength(0);
  });

  it("approve: creates an active host, links it as primary, marks the marina claimed, rejects competing claims", async () => {
    asPlatformAdmin(true);
    db.on(REVIEW, [claimRow({ status: "pending_review", email_verified_at: past(), phone_verified_at: past() })])
      .on(/SELECT id FROM hosts WHERE LOWER\(email\) = LOWER\(\?\)/, [])
      .on(/INSERT INTO hosts/, { affectedRows: 1, insertId: 555 });
    const res = await api.request("POST", "/api/platform/marina-claims/3/approve", { token: await hostToken(99), body: { note: "Called" } });
    expect(res.status).toBe(200);
    const host = db.find(/INSERT INTO hosts/)[0];
    expect(host.sql).toMatch(/is_active, email_verified\) VALUES \(\?, 'primary', \?, \?, \?, 1, 1\)/);
    expect(db.find(/INSERT INTO marina_hosts .* 'primary'/)[0].values).toEqual([555, 7]);
    expect(db.find(/claim_status = 'claimed'/)[0].values).toContain(555);
    expect(db.find(/review_note = 'Another claim for this marina was approved'/)).toHaveLength(1);
    expect(db.find(/DELETE mh FROM marina_hosts/)).toHaveLength(0); // only disputes transfer ownership
    expect(sent.emails.some((m) => /You're approved/.test(m.subject))).toBe(true);
  });

  it("approving an ownership dispute unlinks previous (non-staff) hosts", async () => {
    asPlatformAdmin(true);
    db.on(REVIEW, [claimRow({ kind: "ownership_dispute", status: "pending_review", email_verified_at: past(), phone_verified_at: past() })])
      .on(/SELECT id FROM hosts WHERE LOWER\(email\) = LOWER\(\?\)/, [{ id: 42 }]);
    await api.request("POST", "/api/platform/marina-claims/3/approve", { token: await hostToken(99), body: {} });
    const del = db.find(/DELETE mh FROM marina_hosts/)[0];
    expect(del.sql).toMatch(/IFNULL\(h\.is_platform_admin, 0\) = 0/);
    expect(del.values).toEqual([7, 42]);
  });

  it("decided claims can't be approved or rejected again", async () => {
    asPlatformAdmin(true);
    db.on(REVIEW, [claimRow({ status: "approved" })]);
    const token = await hostToken(99);
    expect((await api.request("POST", "/api/platform/marina-claims/3/approve", { token, body: {} })).status).toBe(409);
    expect((await api.request("POST", "/api/platform/marina-claims/3/reject", { token, body: {} })).status).toBe(409);
  });
});

describe("go-live checklist", () => {
  it("a claimed directory marina with a priced available slip turns bookable", async () => {
    db.on(/SELECT \* FROM hosts WHERE id = \? AND is_active = TRUE/, [{ id: 555, is_active: 1, is_platform_admin: 0 }])
      .on(/FROM marina_hosts/, [{ marina_id: 7, host_id: 555, role: "primary" }])
      .on(/AS priced_slips/, [{ id: 7, name: "Lamb's Marina", is_directory_only: 1, claim_status: "claimed", listing_source: "directory_import", slips: 2, priced_slips: 1, cover_image_url: null }])
      .on(/UPDATE marinas SET is_directory_only = 0/, { affectedRows: 1 })
      .on(/SELECT name, slug FROM marinas WHERE id = \?/, [{ name: "Lamb's Marina", slug: "lambs-marina" }])
      .on(/FROM marina_listing_watchers WHERE marina_id = \? AND notified_at IS NULL/, [{ id: 1, email: "boater@test.dev" }]);
    const res = await api.request("GET", "/api/host/marinas/7/go-live", { token: await hostToken(555) });
    expect(res.status).toBe(200);
    expect(db.find(/UPDATE marinas SET is_directory_only = 0 WHERE id = \? AND is_directory_only = 1 AND claim_status = 'claimed'/)).toHaveLength(1);
    expect(sent.emails.some((m) => m.to?.includes?.("boater@test.dev") || m.to === "boater@test.dev")).toBe(true);
  });

  it("an unclaimed or unpriced marina stays a directory listing", async () => {
    db.on(/SELECT \* FROM hosts WHERE id = \? AND is_active = TRUE/, [{ id: 555, is_active: 1 }])
      .on(/FROM marina_hosts/, [{ marina_id: 7, host_id: 555, role: "primary" }])
      .on(/AS priced_slips/, [{ id: 7, name: "X", is_directory_only: 1, claim_status: "claimed", listing_source: "directory_import", slips: 2, priced_slips: 0 }]);
    const res = await api.request("GET", "/api/host/marinas/7/go-live", { token: await hostToken(555) });
    expect(res.body.data.canGoLive).toBe(false);
    expect(db.find(/UPDATE marinas SET is_directory_only = 0/)).toHaveLength(0);
  });
});
