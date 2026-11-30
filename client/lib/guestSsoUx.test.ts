import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  SSO_OAUTH_STARTED_KEY,
  guestSsoCallbackPathWithCurrentQuery,
  isGuestOauthCompleting,
  shouldRedirectClerkAuthRouteToCallback,
} from "@/utils/guestSsoUx";

function mockLocation(url: string) {
  const parsed = new URL(url);
  const location = {
    pathname: parsed.pathname,
    search: parsed.search,
    hash: parsed.hash,
    href: parsed.href,
  };
  vi.stubGlobal("location", location);
  vi.stubGlobal("window", { location });
}

describe("guestSsoUx", () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal("sessionStorage", {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
      clear: () => store.clear(),
    });
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => store.get(`ls:${key}`) ?? null,
      setItem: (key: string, value: string) => {
        store.set(`ls:${key}`, value);
      },
      removeItem: (key: string) => {
        store.delete(`ls:${key}`);
      },
      clear: () => {
        for (const key of [...store.keys()]) {
          if (key.startsWith("ls:")) store.delete(key);
        }
      },
    });
    mockLocation("http://localhost:8080/sso-callback?__clerk_handshake=abc");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("detects oauth in progress on callback route", () => {
    expect(isGuestOauthCompleting()).toBe(true);
  });

  it("detects oauth in progress via session flag on other routes", () => {
    mockLocation("http://localhost:8080/sign-in");
    sessionStorage.setItem(SSO_OAUTH_STARTED_KEY, String(Date.now()));
    expect(isGuestOauthCompleting()).toBe(true);
  });

  it("redirects clerk navigation to sign-in during oauth", () => {
    sessionStorage.setItem(SSO_OAUTH_STARTED_KEY, String(Date.now()));
    expect(shouldRedirectClerkAuthRouteToCallback("/sign-in")).toBe(true);
    expect(
      shouldRedirectClerkAuthRouteToCallback("http://localhost:8080/sign-in"),
    ).toBe(true);
    expect(shouldRedirectClerkAuthRouteToCallback("/discover")).toBe(false);
  });

  it("builds callback path preserving clerk query params", () => {
    expect(guestSsoCallbackPathWithCurrentQuery()).toBe(
      "/sso-callback?__clerk_handshake=abc",
    );
  });

  it("clears stale oauth flag after timeout", () => {
    mockLocation("http://localhost:8080/sign-in");
    sessionStorage.setItem(SSO_OAUTH_STARTED_KEY, String(Date.now() - 6 * 60_000));
    expect(isGuestOauthCompleting()).toBe(false);
    expect(sessionStorage.getItem(SSO_OAUTH_STARTED_KEY)).toBeNull();
  });

  it("is false when docknow auth token exists", () => {
    localStorage.setItem("authToken", "jwt");
    expect(isGuestOauthCompleting()).toBe(false);
  });
});
