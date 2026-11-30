import { describe, expect, it } from "vitest";
import {
  MARINA_CURRENCY_CODES,
  normalizeMarinaCurrencyCode,
  resolveMarinaCurrencyCode,
} from "./marinaCurrency";

describe("marinaCurrency", () => {
  it("accepts supported ISO codes case-insensitively", () => {
    expect(normalizeMarinaCurrencyCode("usd")).toBe("USD");
    expect(normalizeMarinaCurrencyCode(" MxN ")).toBe("MXN");
    expect(normalizeMarinaCurrencyCode("EUR")).toBe("EUR");
  });

  it("rejects empty, garbage, and unsupported codes", () => {
    expect(normalizeMarinaCurrencyCode(null)).toBeNull();
    expect(normalizeMarinaCurrencyCode("")).toBeNull();
    expect(normalizeMarinaCurrencyCode("US")).toBeNull();
    expect(normalizeMarinaCurrencyCode("USDT")).toBeNull();
    expect(normalizeMarinaCurrencyCode("XYZ")).toBeNull();
  });

  it("resolves with USD fallback", () => {
    expect(resolveMarinaCurrencyCode(undefined)).toBe("USD");
    expect(resolveMarinaCurrencyCode("mxn")).toBe("MXN");
  });

  it("lists common marina markets", () => {
    expect(MARINA_CURRENCY_CODES).toContain("USD");
    expect(MARINA_CURRENCY_CODES).toContain("MXN");
    expect(MARINA_CURRENCY_CODES).toContain("EUR");
  });
});
