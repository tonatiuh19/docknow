import { describe, expect, it } from "vitest";
import {
  guestNeedsProfileCompletion,
  guestPostAuthPath,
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
  it("routes incomplete profiles to profile completion with returnTo", () => {
    expect(
      guestPostAuthPath(
        { phone: null, date_of_birth: "1990-01-01", country_code: "US" },
        "/discover/slug",
      ),
    ).toBe("/profile?completeProfile=1&returnTo=%2Fdiscover%2Fslug");
  });

  it("routes incomplete profiles to profile when no returnTo", () => {
    expect(
      guestPostAuthPath({
        phone: null,
        date_of_birth: "1990-01-01",
        country_code: "US",
      }),
    ).toBe("/profile?completeProfile=1");
  });

  it("returns returnTo when profile is complete", () => {
    expect(
      guestPostAuthPath({
        phone: "555",
        date_of_birth: "1990-01-01",
        country_code: "US",
      }),
    ).toBe("/discover");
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
