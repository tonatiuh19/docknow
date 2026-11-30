import { describe, expect, it } from "vitest";
import {
  quoteBooking,
  resolveSeasonAdjustment,
  resolveTierRate,
  type MarinaPricingConfig,
  type MarinaPricingTier,
} from "./marinaPricing";

const EL_CID_TIERS: MarinaPricingTier[] = [
  { lengthMinFt: 0, lengthMaxFt: 59.99, durationMinDays: 1, durationMaxDays: 30, ratePerFootUsd: 1.25 },
  { lengthMinFt: 0, lengthMaxFt: 59.99, durationMinDays: 31, durationMaxDays: 90, ratePerFootUsd: 0.85 },
  { lengthMinFt: 0, lengthMaxFt: 59.99, durationMinDays: 91, durationMaxDays: null, ratePerFootUsd: 0.7 },
  { lengthMinFt: 60, lengthMaxFt: null, durationMinDays: 1, durationMaxDays: 30, ratePerFootUsd: 1.7 },
  { lengthMinFt: 60, lengthMaxFt: null, durationMinDays: 31, durationMaxDays: 90, ratePerFootUsd: 1.3 },
  { lengthMinFt: 60, lengthMaxFt: null, durationMinDays: 91, durationMaxDays: null, ratePerFootUsd: 0.85 },
];

const elCidConfig = (): MarinaPricingConfig => ({
  pricingModel: "per_foot_tiered",
  dimensionUnit: "feet",
  waivePlatformFee: true,
  taxRate: 0.16,
  taxLabel: "IVA",
  slipSelection: "host_assigns",
  electricityRatePerKwh: 0.35,
  electricityBillingMode: "post_stay_metered",
  tiers: EL_CID_TIERS,
});

describe("resolveTierRate", () => {
  it("uses <60 ft band for 59.9 ft", () => {
    const r = resolveTierRate(59.9, 15, EL_CID_TIERS);
    expect(r?.ratePerFootUsd).toBe(1.25);
    expect(r?.lengthTierLabel).toBe("up_to_59ft");
  });

  it("uses 60+ ft band at exactly 60 ft", () => {
    const r = resolveTierRate(60, 15, EL_CID_TIERS);
    expect(r?.ratePerFootUsd).toBe(1.7);
    expect(r?.lengthTierLabel).toBe("60ft_and_above");
  });

  it("uses 31-90 day tier for 60 nights", () => {
    const r = resolveTierRate(40, 60, EL_CID_TIERS);
    expect(r?.ratePerFootUsd).toBe(0.85);
    expect(r?.durationTierLabel).toBe("31_90_days");
  });
});

describe("quoteBooking — El Cid PDF examples", () => {
  it("40 ft × 60 nights → $2,366.40 total", () => {
    const q = quoteBooking({
      lengthFeet: 40,
      nights: 60,
      config: elCidConfig(),
    });
    expect(q.marinaSubtotal).toBe(2040);
    expect(q.taxAmount).toBe(326.4);
    expect(q.serviceFee).toBe(0);
    expect(q.totalAmount).toBe(2366.4);
    expect(q.nightlyWithTax).toBe(39.44);
  });

  it("70 ft × 15 nights → $2,070.60 total", () => {
    const q = quoteBooking({
      lengthFeet: 70,
      nights: 15,
      config: elCidConfig(),
    });
    expect(q.ratePerFootUsd).toBe(1.7);
    expect(q.marinaSubtotal).toBe(1785);
    expect(q.taxAmount).toBe(285.6);
    expect(q.totalAmount).toBe(2070.6);
    expect(q.nightlyWithTax).toBe(138.04);
  });

  it("45 ft × 360 nights (annual) → $13,154.40 total", () => {
    const q = quoteBooking({
      lengthFeet: 45,
      nights: 360,
      config: elCidConfig(),
    });
    expect(q.ratePerFootUsd).toBe(0.7);
    expect(q.marinaSubtotal).toBe(11340);
    expect(q.taxAmount).toBe(1814.4);
    expect(q.totalAmount).toBe(13154.4);
  });
});

describe("resolveTierRate edge cases", () => {
  it("returns null when no tier matches", () => {
    expect(resolveTierRate(0, 10, EL_CID_TIERS)).toBeNull();
  });

  it("uses 30-night boundary as short tier", () => {
    expect(resolveTierRate(40, 30, EL_CID_TIERS)?.ratePerFootUsd).toBe(1.25);
  });

  it("uses 31-night boundary as mid tier", () => {
    expect(resolveTierRate(40, 31, EL_CID_TIERS)?.ratePerFootUsd).toBe(0.85);
  });

  it("uses 91-night boundary as long tier", () => {
    expect(resolveTierRate(40, 91, EL_CID_TIERS)?.ratePerFootUsd).toBe(0.7);
  });
});

describe("quoteBooking — flat slip unchanged path", () => {
  it("applies 10% platform fee when not waived", () => {
    const q = quoteBooking({
      lengthFeet: 0,
      nights: 3,
      config: {
        pricingModel: "flat_slip",
        dimensionUnit: "feet",
        waivePlatformFee: false,
        taxRate: null,
        taxLabel: null,
        slipSelection: "guest_required",
        electricityRatePerKwh: null,
        electricityBillingMode: "none",
      },
      flatPricePerDay: 185,
    });
    expect(q.marinaSubtotal).toBe(555);
    expect(q.serviceFee).toBe(55.5);
    expect(q.totalAmount).toBe(610.5);
  });

  it("applies seasonal percent on check-in date", () => {
    const q = quoteBooking({
      lengthFeet: 0,
      nights: 2,
      config: {
        pricingModel: "flat_slip",
        dimensionUnit: "feet",
        waivePlatformFee: true,
        taxRate: null,
        taxLabel: null,
        slipSelection: "guest_required",
        electricityRatePerKwh: null,
        electricityBillingMode: "none",
        seasons: [
          {
            name: "High",
            startMonth: 12,
            startDay: 1,
            endMonth: 3,
            endDay: 31,
            percentAdjustment: 20,
          },
        ],
      },
      flatPricePerDay: 100,
      stayStartDate: "2026-12-15",
    });
    expect(q.pricePerDay).toBe(120);
    expect(q.marinaSubtotal).toBe(240);
    expect(q.seasonName).toBe("High");
    expect(q.seasonPercentAdjustment).toBe(20);
  });

  it("ignores seasons outside the window", () => {
    const q = quoteBooking({
      lengthFeet: 0,
      nights: 1,
      config: {
        pricingModel: "flat_slip",
        dimensionUnit: "feet",
        waivePlatformFee: true,
        taxRate: null,
        taxLabel: null,
        slipSelection: "guest_required",
        electricityRatePerKwh: null,
        electricityBillingMode: "none",
        seasons: [
          {
            name: "High",
            startMonth: 12,
            startDay: 1,
            endMonth: 3,
            endDay: 31,
            percentAdjustment: 20,
          },
        ],
      },
      flatPricePerDay: 100,
      stayStartDate: "2026-06-01",
    });
    expect(q.pricePerDay).toBe(100);
    expect(q.seasonName).toBeNull();
  });
});

describe("season windows", () => {
  it("handles year-wrap and priority order", () => {
    expect(
      resolveSeasonAdjustment(
        [
          {
            name: "Peak",
            startMonth: 12,
            startDay: 20,
            endMonth: 1,
            endDay: 5,
            percentAdjustment: 30,
            sortOrder: 0,
          },
          {
            name: "High",
            startMonth: 12,
            startDay: 1,
            endMonth: 3,
            endDay: 31,
            percentAdjustment: 10,
            sortOrder: 1,
          },
        ],
        "2026-12-25",
      )?.name,
    ).toBe("Peak");
  });
});
