import { describe, expect, it } from "vitest";
import {
  guestNeedsProfileCompletion,
  guestPostAuthPath,
  guestNeedsAuthProfile,
  normalizeSsoReturnTo,
  parseClerkOAuthProviderIds,
} from "./clerkAuth";

describe("ssoReturnStorage parity", () => {
  it("normalizeSsoReturnTo rejects auth callback paths", () => {
    expect(normalizeSsoReturnTo("/sso-callback")).toBeNull();
    expect(normalizeSsoReturnTo("/sign-in")).toBeNull();
    expect(normalizeSsoReturnTo("/discover")).toBe("/discover");
  });
});

describe("clerkOAuth provider parsing", () => {
  it("defaults to google only", () => {
    expect(parseClerkOAuthProviderIds(undefined)).toEqual(["google"]);
  });
});

describe("guestPostAuthPath after Google SSO", () => {
  it("missing phone → the sign-in page's profile step, keeping returnTo", () => {
    expect(guestPostAuthPath({ full_name: "Ana Ríos", phone: null }, "/discover/slug?sort=name")).toBe(
      "/sign-in?complete=1&returnTo=%2Fdiscover%2Fslug%3Fsort%3Dname",
    );
  });

  it("missing name → profile step; no returnTo → none added", () => {
    expect(guestPostAuthPath({ full_name: " ", phone: "555" })).toBe("/sign-in?complete=1");
  });

  it("name + phone is enough: birth date and country no longer block sign-in", () => {
    expect(guestPostAuthPath({ full_name: "Ana Ríos", phone: "555", date_of_birth: null, country_code: null }, "/messages")).toBe(
      "/messages",
    );
    expect(guestPostAuthPath({ full_name: "Ana Ríos", phone: "555" })).toBe("/discover");
  });

  it("unsafe returnTo is dropped", () => {
    expect(guestPostAuthPath({ full_name: "Ana Ríos", phone: "555" }, "//evil.example")).toBe("/discover");
    expect(guestPostAuthPath({ full_name: "Ana", phone: null }, "/sign-in")).toBe("/sign-in?complete=1");
  });
});

describe("guestNeedsProfileCompletion edge cases", () => {
  it("treats whitespace-only phone as missing", () => {
    expect(
      guestNeedsProfileCompletion({
        phone: "   ",
        date_of_birth: "1990-01-01",
        country_code: "US",
      }),
    ).toBe(true);
  });
});

describe("guestNeedsAuthProfile", () => {
  it("only name and phone matter", () => {
    expect(guestNeedsAuthProfile(null)).toBe(false);
    expect(guestNeedsAuthProfile({ full_name: "Ana Ríos", phone: "   " })).toBe(true);
    expect(guestNeedsAuthProfile({ full_name: "A", phone: "555" })).toBe(true);
    expect(guestNeedsAuthProfile({ full_name: "Ana Ríos", phone: "555" })).toBe(false);
  });
});

describe("normalizeSsoReturnTo", () => {
  it("keeps in-site paths with query and hash", () => {
    expect(normalizeSsoReturnTo("/discover?sort=name#map")).toBe("/discover?sort=name#map");
  });
  it("rejects other sites and auth pages", () => {
    for (const bad of ["//evil.example", "/\\evil.example", "https://evil.example", "/sign-in?x=1", "/sign-up", "/sso-callback", "/a\nb"]) {
      expect(normalizeSsoReturnTo(bad), bad).toBeNull();
    }
  });
});
