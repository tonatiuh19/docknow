import { describe, expect, it } from "vitest";
import {
  buildPricingRevisionSnapshot,
  parsePricingRevisionSnapshot,
  pricingRevisionBlocksConfirm,
  pricingTotalsDiffer,
} from "./bookingPricingRevision";

describe("pricingTotalsDiffer", () => {
  it("treats amounts within epsilon as equal", () => {
    expect(pricingTotalsDiffer(100, 100.005)).toBe(false);
  });

  it("detects meaningful total changes", () => {
    expect(pricingTotalsDiffer(2366.4, 2500)).toBe(true);
  });
});

describe("parsePricingRevisionSnapshot", () => {
  it("parses valid JSON snapshot", () => {
    const snap = buildPricingRevisionSnapshot({
      totalAmount: 2366.4,
      subtotal: 2040,
      taxAmount: 326.4,
      serviceFee: 0,
      discountAmount: 0,
      pricePerDay: 39.44,
      ratePerFootUsd: 0.85,
      boatLengthFt: 40,
      pricingModel: "per_foot_tiered",
      lengthMeters: 12.2,
      widthMeters: 4,
      draftMeters: 1.5,
    });
    const parsed = parsePricingRevisionSnapshot(JSON.stringify(snap));
    expect(parsed?.totalAmount).toBe(2366.4);
    expect(parsed?.lengthMeters).toBe(12.2);
  });

  it("returns null for invalid payload", () => {
    expect(parsePricingRevisionSnapshot({ foo: 1 })).toBeNull();
  });
});

describe("pricingRevisionBlocksConfirm", () => {
  it("blocks confirm when guest approval pending", () => {
    expect(pricingRevisionBlocksConfirm("pending_guest")).toBe(true);
  });

  it("allows confirm when none or accepted", () => {
    expect(pricingRevisionBlocksConfirm("none")).toBe(false);
    expect(pricingRevisionBlocksConfirm("accepted")).toBe(false);
  });
});
