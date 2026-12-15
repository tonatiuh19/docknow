import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  signInHref,
  stashPendingAuthAction,
  stashReturnScroll,
  takePendingAuthAction,
  takeReturnScroll,
} from "./authReturn";

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  vi.stubGlobal("sessionStorage", {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const book = { type: "book" as const, serviceType: "slip", checkIn: "2027-03-10", checkOut: "2027-03-14", slipId: 7 };

describe("signInHref", () => {
  it("carries a safe returnTo (query + hash kept)", () => {
    expect(signInHref("/discover?sort=name#map")).toBe("/sign-in?returnTo=%2Fdiscover%3Fsort%3Dname%23map");
    expect(signInHref("/reservations", "signup")).toBe("/sign-up?returnTo=%2Freservations");
  });
  it("drops unsafe or auth-page returnTo", () => {
    expect(signInHref("//evil.example")).toBe("/sign-in");
    expect(signInHref("/sign-in?returnTo=%2Fx")).toBe("/sign-in");
    expect(signInHref(null)).toBe("/sign-in");
  });
});

describe("pending action", () => {
  it("is taken once, only on the page it was left on (query ignored)", () => {
    stashPendingAuthAction("/discover/marina-x?tab=slips", book);
    expect(takePendingAuthAction("/discover/other")).toBeNull();
    expect(takePendingAuthAction("/discover/marina-x")).toEqual(book);
    expect(takePendingAuthAction("/discover/marina-x")).toBeNull();
  });
  it("expires after 30 minutes", () => {
    vi.useFakeTimers();
    stashPendingAuthAction("/discover/marina-x", { type: "message" });
    vi.advanceTimersByTime(31 * 60 * 1000);
    expect(takePendingAuthAction("/discover/marina-x")).toBeNull();
  });
  it("never throws when storage is unavailable", () => {
    vi.stubGlobal("sessionStorage", {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("denied");
      },
      removeItem: () => undefined,
    });
    expect(() => stashPendingAuthAction("/x", book)).not.toThrow();
    expect(takePendingAuthAction("/x")).toBeNull();
  });
});

describe("return scroll", () => {
  it("matches the exact URL (path + query) and is taken once", () => {
    stashReturnScroll("/discover?sort=name", 1834.6);
    expect(takeReturnScroll("/discover")).toBeNull();
    expect(takeReturnScroll("/discover?sort=name")).toBe(1835);
    expect(takeReturnScroll("/discover?sort=name")).toBeNull();
  });
});
