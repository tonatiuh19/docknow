import { describe, expect, it, beforeEach, afterEach } from "vitest";
import {
  clerkAuthorizedParties,
  mergeClerkAuthorizedParties,
  resolvePublicAppUrl,
} from "../api/_lib/clerkConfig";

describe("clerkConfig", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env.NODE_ENV = "development";
    delete process.env.PUBLIC_APP_URL;
    delete process.env.CLERK_AUTHORIZED_PARTIES;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("includes localhost parties in development", () => {
    const parties = clerkAuthorizedParties({ isProd: false });
    expect(parties).toContain("http://localhost:8080");
  });

  it("merges request-origin parties without duplicates", () => {
    const merged = mergeClerkAuthorizedParties(
      ["http://localhost:8080"],
      ["http://localhost:8080", "https://docknow.app"],
    );
    expect(merged).toEqual(["http://localhost:8080", "https://docknow.app"]);
  });

  it("resolvePublicAppUrl prefers PUBLIC_APP_URL", () => {
    process.env.PUBLIC_APP_URL = "https://docknow.app";
    expect(resolvePublicAppUrl()).toBe("https://docknow.app");
  });
});
