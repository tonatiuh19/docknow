import { describe, expect, it } from "vitest";
import i18n from "@/i18n";
import { translateApiError } from "@/lib/translateApiError";

describe("translateApiError", () => {
  it("maps known thunk errors to localized strings", () => {
    const t = i18n.getFixedT("en");
    expect(translateApiError("Failed to fetch bookings", t)).toBe(
      "Failed to load bookings",
    );
  });

  it("maps known API auth errors in Spanish", () => {
    const t = i18n.getFixedT("es");
    expect(translateApiError("Invalid verification code", t)).toBe(
      "Código de verificación inválido",
    );
  });

  it("maps session token middleware errors", () => {
    const t = i18n.getFixedT("en");
    expect(translateApiError("Missing session token", t)).toBe("Unauthorized");
  });

  it("falls back to generic error for unknown messages", () => {
    const t = i18n.getFixedT("en");
    expect(translateApiError("Some unexpected server failure", t)).toBe(
      "Something went wrong. Please try again.",
    );
  });

  it("returns null for empty input", () => {
    const t = i18n.getFixedT("en");
    expect(translateApiError(null, t)).toBeNull();
    expect(translateApiError("   ", t)).toBeNull();
  });

  it("maps report export cap and marina-required errors", () => {
    const t = i18n.getFixedT("en");
    expect(
      translateApiError(
        "Export exceeds the maximum of 5000 rows. Narrow your filters.",
        t,
      ),
    ).toBe("Export exceeds the maximum of 5000 rows. Narrow your filters.");
    expect(translateApiError("Select a marina to run reports", t)).toBe(
      "Select a marina in the sidebar to run reports",
    );
  });
});
