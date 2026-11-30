import { describe, expect, it } from "vitest";
import {
  formatDashboardCurrency,
  formatDashboardCurrencyPrecise,
} from "./format";

describe("formatDashboardCurrency", () => {
  it("defaults to USD", () => {
    const out = formatDashboardCurrency(1200, "en");
    expect(out).toContain("1,200");
    expect(out).toMatch(/\$|USD/);
  });

  it("formats MXN when currency is provided", () => {
    const out = formatDashboardCurrencyPrecise(99.5, "es", "MXN");
    expect(out).toMatch(/99/);
    expect(out.toUpperCase()).toMatch(/MXN|\$/);
  });

  it("falls back to USD on invalid currency codes", () => {
    const out = formatDashboardCurrency(10, "en", "nope");
    expect(out).toMatch(/\$|USD/);
  });
});
