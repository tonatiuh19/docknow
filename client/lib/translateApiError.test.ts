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

  it("never hides an unknown error: English shows it as is, Spanish adds a localized sentence + the detail", async () => {
    const t = i18n.getFixedT("en");
    await i18n.changeLanguage("en");
    expect(translateApiError("Some unexpected server failure", t)).toBe("Some unexpected server failure");
    await i18n.changeLanguage("es");
    expect(translateApiError("Some unexpected server failure", i18n.getFixedT("es"))).toBe(
      "Algo salió mal. Inténtalo de nuevo. (Some unexpected server failure)",
    );
    await i18n.changeLanguage("en");
  });

  it("translates stable API error codes", async () => {
    const { localizeApiError } = await import("@/lib/translateApiError");
    await i18n.changeLanguage("es");
    expect(localizeApiError("Too many attempts. Request a new code.", "too_many_attempts")).toBe("Demasiados intentos. Solicita un código nuevo.");
    expect(localizeApiError("anything", "unknown_code_xyz")).toBe("Algo salió mal. Inténtalo de nuevo. (anything)");
    await i18n.changeLanguage("en");
    expect(localizeApiError("That code isn't right", "invalid_code")).toBe("That code isn't right. Check the email and try again.");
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
