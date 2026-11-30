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

export default i18n;
