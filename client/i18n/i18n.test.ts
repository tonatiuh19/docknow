import { describe, expect, it } from "vitest";
import en from "./locales/en/index";
import es from "./locales/es/index";
import { resolveAppLocale } from "./index";
import { translateActionItem } from "@/lib/adminDashboardLabels";
import i18n from "./index";

function flatten(obj: Record<string, unknown>, prefix = ""): string[] {
  const keys: string[] = [];
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === "object" && !Array.isArray(value)) {
      keys.push(...flatten(value as Record<string, unknown>, path));
    } else {
      keys.push(path);
    }
  }
  return keys;
}

describe("admin i18n locales", () => {
  it("EN and ES locale trees have matching keys", () => {
    const enKeys = new Set(flatten(en as Record<string, unknown>));
    const esKeys = new Set(flatten(es as Record<string, unknown>));

    const missingInEs = [...enKeys].filter((key) => !esKeys.has(key));
    const missingInEn = [...esKeys].filter((key) => !enKeys.has(key));

    expect(missingInEs).toEqual([]);
    expect(missingInEn).toEqual([]);
  });

  it("resolveAppLocale prefers host DB value, then stored, then browser default", () => {
    expect(resolveAppLocale("es")).toBe("es");
    expect(resolveAppLocale("en")).toBe("en");
    expect(resolveAppLocale("fr")).toBe("en");
    expect(resolveAppLocale(null)).toMatch(/^(en|es)$/);
  });

  it("translateActionItem returns localized dashboard action copy", () => {
    const t = i18n.getFixedT("en");
    const { title, description } = translateActionItem("approval", 3, t);
    expect(title).toBe("Bookings awaiting approval");
    expect(description).toBe("3 reservations need your review");
  });

  it("translateActionItem pluralizes singular counts in English", () => {
    const t = i18n.getFixedT("en");
    const { description } = translateActionItem("documents", 1, t);
    expect(description).toBe("1 guest upload waiting for review");
  });

  it("common.* prefixed keys resolve for migrated components", () => {
    const t = i18n.getFixedT("en");
    expect(t("common.save")).toBe("Save");
    expect(t("common.cancel")).toBe("Cancel");
    expect(t("common.status")).toBe("Status");
  });

  it("translateActionItem works in Spanish", () => {
    const t = i18n.getFixedT("es");
    const { title, description } = translateActionItem("support", 2, t);
    expect(title).toBe("Tickets de soporte abiertos");
    expect(description).toBe("2 incidencias de huésped requieren atención");
  });

  it("weather ops notes resolve in Spanish", () => {
    const t = i18n.getFixedT("es");
    expect(t("weather.ops.favorable")).toContain("favorables");
    expect(t("weather.codes.clearSky")).toBe("Cielo despejado");
  });

  it("guest reservation keys resolve in Spanish", () => {
    const t = i18n.getFixedT("es");
    expect(t("guest.reservations.pageTitle")).toBe("Mis reservas");
    expect(t("guest.arrival.backToReservations")).toBe("Volver a reservas");
  });
});
