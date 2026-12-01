import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./locales/en/index";
import es from "./locales/es/index";
import {
  browserAppLocale,
  normalizeAppLocale,
  readStoredGuestLocale,
  readStoredHostLocale,
  resolveGuestAppLocale,
  type AppLocale,
} from "./localeStorage";

export function resolveAppLocale(hostPreferred?: string | null): AppLocale {
  return normalizeAppLocale(
    hostPreferred ?? readStoredHostLocale() ?? resolveGuestAppLocale(),
  );
}

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    es: { translation: es },
  },
  lng: resolveGuestAppLocale(),
  fallbackLng: "en",
  interpolation: { escapeValue: false },
});

// <html lang> follows the site language (screen readers pronounce Spanish correctly; search engines index it right).
const syncHtmlLang = (lng: string) => {
  if (typeof document !== "undefined") document.documentElement.lang = String(lng || "en").startsWith("es") ? "es" : "en";
};
syncHtmlLang(i18n.language);
i18n.on("languageChanged", syncHtmlLang);

export default i18n;
