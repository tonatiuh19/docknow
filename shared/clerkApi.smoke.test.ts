/**
 * @vitest-environment node
 */
import { describe, expect, it } from "vitest";
import type { AddressInfo } from "node:net";
import { createServer } from "../api/index";

async function withHttpServer<T>(
  fn: (baseUrl: string) => Promise<T>,
): Promise<T> {
  const app = createServer();
  const server = app.listen(0);

  try {
    await new Promise<void>((resolve, reject) => {
      server.once("listening", () => resolve());
      server.once("error", reject);
    });
    const address = server.address() as AddressInfo;
    const baseUrl = `http://127.0.0.1:${address.port}`;
    return await fn(baseUrl);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

describe("Clerk auth API smoke", () => {
  it("GET /api/config/auth reports clerk configuration", async () => {
    await withHttpServer(async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/config/auth`);
      const body = await res.json();
      expect(res.status).toBe(200);
      expect(body.success).toBe(true);
      expect(typeof body.clerkConfigured).toBe("boolean");
      expect(Array.isArray(body.warnings)).toBe(true);
    });
  });

  it("POST /api/auth/clerk/guest rejects missing sessionToken", async () => {
    await withHttpServer(async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/auth/clerk/guest`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const body = await res.json();
      expect(res.status).toBe(400);
      expect(body.error).toMatch(/sessionToken/i);
    });
  });

  it("POST /api/auth/clerk/guest rejects invalid sessionToken", async () => {
    await withHttpServer(async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/auth/clerk/guest`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionToken: "not-a-real-clerk-jwt" }),
      });
      const body = await res.json();
      expect(res.status).toBe(401);
      expect(body.error).toMatch(/Invalid or expired social session/i);
    });
  });

  it("POST /api/bookings/quote requires guest session", async () => {
    await withHttpServer(async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/bookings/quote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          marinaId: 1,
          boatId: 1,
          checkIn: "2026-09-01",
          checkOut: "2026-09-10",
        }),
      });
      const body = await res.json();
      expect(res.status).toBe(401);
      expect(body.message ?? body.error).toMatch(/session token|Unauthorized/i);
    });
  });

  it("POST /api/bookings/:id/pricing-revision/respond requires guest session", async () => {
    await withHttpServer(async (baseUrl) => {
      const res = await fetch(
        `${baseUrl}/api/bookings/1/pricing-revision/respond`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "accept" }),
        },
      );
      const body = await res.json();
      expect(res.status).toBe(401);
      expect(body.message ?? body.error).toMatch(/session token|Unauthorized/i);
    });
  });
});
