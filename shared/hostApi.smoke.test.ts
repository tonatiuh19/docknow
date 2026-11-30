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

const PROTECTED_HOST_ROUTES: Array<{
  method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
  path: string;
  body?: unknown;
}> = [
  { method: "GET", path: "/api/host/me" },
  { method: "PATCH", path: "/api/host/me/locale", body: { locale: "es" } },
  { method: "GET", path: "/api/host/notifications" },
  { method: "GET", path: "/api/host/bookings" },
  { method: "POST", path: "/api/host/bookings", body: {} },
  { method: "GET", path: "/api/host/blocked-dates" },
  { method: "POST", path: "/api/host/blocked-dates", body: {} },
  { method: "GET", path: "/api/host/marinas" },
  { method: "GET", path: "/api/host/portal-branding/1" },
  {
    method: "PUT",
    path: "/api/host/portal-branding/1",
    body: { portal_logo_url: null },
  },
  { method: "GET", path: "/api/host/slips" },
  { method: "GET", path: "/api/host/guests" },
  { method: "GET", path: "/api/host/clients" },
  { method: "POST", path: "/api/host/clients", body: {} },
  { method: "GET", path: "/api/host/payments" },
  { method: "GET", path: "/api/host/reports" },
  { method: "GET", path: "/api/host/marketing/networks" },
  { method: "GET", path: "/api/host/marketing/posts?marinaId=1" },
  {
    method: "POST",
    path: "/api/host/reports/bookings/query",
    body: { marinaId: 1 },
  },
  {
    method: "POST",
    path: "/api/host/reports/bookings/export",
    body: { marinaId: 1 },
  },
  { method: "GET", path: "/api/host/dashboard/stats" },
  { method: "GET", path: "/api/host/marina-conditions?marinaId=1" },
  { method: "GET", path: "/api/host/pre-checkout-steps" },
  { method: "POST", path: "/api/host/pre-checkout-steps", body: {} },
  { method: "GET", path: "/api/host/submissions" },
  { method: "GET", path: "/api/host/bookings/1/review-items" },
  {
    method: "POST",
    path: "/api/host/bookings/1/review-item",
    body: { itemType: "file", itemId: 1, action: "approve" },
  },
  { method: "POST", path: "/api/host/bookings/1/document-reminder" },
  { method: "POST", path: "/api/host/bookings/1/confirm-and-charge" },
  { method: "PATCH", path: "/api/host/bookings/1/slip", body: { slipId: 1 } },
  {
    method: "POST",
    path: "/api/host/bookings/1/revise-pricing",
    body: { lengthMeters: 12, widthMeters: 4, draftMeters: 1.5 },
  },
  {
    method: "GET",
    path: "/api/host/bookings/1/post-stay-charges",
  },
  {
    method: "POST",
    path: "/api/host/bookings/1/post-stay-charges",
    body: { description: "Electricity", amountUsd: 10, chargeType: "electricity" },
  },
  {
    method: "GET",
    path: "/api/host/marina-management/pricing-config/1",
  },
  {
    method: "PUT",
    path: "/api/host/marina-management/pricing-config/1",
    body: { pricing_model: "flat_slip" },
  },
  {
    method: "GET",
    path: "/api/host/marina-management/slip-layout?marinaId=1",
  },
  {
    method: "PUT",
    path: "/api/host/marina-management/slip-layout",
    body: { marinaId: 1, layout: { schemaVersion: 3, viewport: { x: 0, y: 0, scale: 1 }, nodes: [], lanes: [] } },
  },
  {
    method: "GET",
    path: "/api/host/marina-management/slip-studio-ops?marinaId=1",
  },
  {
    method: "GET",
    path: "/api/host/marina-management/slip-planner?marinaId=1&checkIn=2026-10-10&checkOut=2026-10-12&lengthFt=35&beamFt=12",
  },
  {
    method: "GET",
    path: "/api/host/marina-management/slip-addons?marinaId=1",
  },
  {
    method: "POST",
    path: "/api/host/marina-management/slip-addons",
    body: { marinaId: 1, addonKey: "pump_out", name: "Pump-out", category: "service" },
  },
  {
    method: "PUT",
    path: "/api/host/marina-management/slip-addons/1",
    body: { name: "Pump-out", isActive: true },
  },
  {
    method: "POST",
    path: "/api/host/marina-management/slip-devices",
    body: { marinaId: 1, slipId: 1, label: "Meter 1", deviceType: "energy_meter" },
  },
  {
    method: "POST",
    path: "/api/host/marina-management/slip-devices/1/readings",
    body: { source: "simulated" },
  },
  {
    method: "POST",
    path: "/api/host/marina-management/slip-devices/1/charge-to-booking",
    body: { bookingId: 1 },
  },
  {
    method: "PATCH",
    path: "/api/host/bookings/1/boat-insurance",
    body: { insuranceExpiresOn: "2027-01-01" },
  },
  { method: "POST", path: "/api/host/approve-booking", body: {} },
  { method: "GET", path: "/api/host/visitor-analytics" },
];

describe("Host API smoke", () => {
  it.each(PROTECTED_HOST_ROUTES)(
    "$method $path requires host session",
    async ({ method, path, body }) => {
      await withHttpServer(async (baseUrl) => {
        const res = await fetch(`${baseUrl}${path}`, {
          method,
          headers: body ? { "Content-Type": "application/json" } : undefined,
          body: body ? JSON.stringify(body) : undefined,
        });
        const payload = await res.json();
        expect(res.status).toBe(401);
        expect(payload.message).toMatch(/session token/i);
      });
    },
  );

  it("POST /api/host/send-code rejects missing email", async () => {
    await withHttpServer(async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/host/send-code`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const body = await res.json();
      expect(res.status).toBe(400);
      expect(body.error).toMatch(/email/i);
    });
  });

  it("POST /api/host/verify-code rejects missing email", async () => {
    await withHttpServer(async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/host/verify-code`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: "123456" }),
      });
      const body = await res.json();
      expect(res.status).toBe(400);
      expect(body.error).toMatch(/email/i);
    });
  });

  it("POST /api/host/bookings/:bookingId/document-reminder rejects invalid host token", async () => {
    await withHttpServer(async (baseUrl) => {
      const res = await fetch(
        `${baseUrl}/api/host/bookings/1/document-reminder`,
        {
          method: "POST",
          headers: { Authorization: "Bearer not-a-host-jwt" },
        },
      );
      expect(res.status).toBe(401);
    });
  });
});
