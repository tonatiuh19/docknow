import i18n from "@/i18n";

/**
 * Language to request translated catalogue content in (`?lang=`): FAQs, amenity and business type names.
 * The API returns Spanish in the same fields with an English fallback; omitting it means English.
 */
export const apiContentLang = (): "en" | "es" =>
  String(i18n.language || "en").startsWith("es") ? "es" : "en";
