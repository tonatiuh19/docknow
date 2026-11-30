import { describe, expect, it } from "vitest";
import {
  canManagePortalBranding,
  DOCKNOW_PORTAL_DEFAULT_ACCENT,
  isValidPortalAccentColor,
  normalizePortalAccentColor,
  resolvePortalBranding,
} from "./hostPortalBranding";

describe("hostPortalBranding", () => {
  it("uses DockNow default accent when unset or invalid", () => {
    expect(normalizePortalAccentColor(null)).toBe(DOCKNOW_PORTAL_DEFAULT_ACCENT);
    expect(normalizePortalAccentColor("")).toBe(DOCKNOW_PORTAL_DEFAULT_ACCENT);
    expect(normalizePortalAccentColor("blue")).toBe(DOCKNOW_PORTAL_DEFAULT_ACCENT);
    expect(normalizePortalAccentColor("#0284c7")).toBe("#0284c7");
  });

  it("validates hex accent colors", () => {
    expect(isValidPortalAccentColor("#0284c7")).toBe(true);
    expect(isValidPortalAccentColor(null)).toBe(true);
    expect(isValidPortalAccentColor("#028")).toBe(false);
  });

  it("resolves custom logo flag", () => {
    expect(
      resolvePortalBranding({ portal_logo_url: "  ", portal_accent_color: "#ff0000" }),
    ).toEqual({
      accentColor: "#ff0000",
      hasCustomLogo: false,
      logoUrl: null,
    });

    expect(
      resolvePortalBranding({
        portal_logo_url: "https://cdn.example/logo.png",
        portal_accent_color: null,
      }),
    ).toEqual({
      accentColor: DOCKNOW_PORTAL_DEFAULT_ACCENT,
      hasCustomLogo: true,
      logoUrl: "https://cdn.example/logo.png",
    });
  });

  it("gates branding management to primary and manager roles", () => {
    expect(canManagePortalBranding("primary")).toBe(true);
    expect(canManagePortalBranding("manager")).toBe(true);
    expect(canManagePortalBranding("staff")).toBe(false);
    expect(canManagePortalBranding(undefined)).toBe(false);
  });
});
