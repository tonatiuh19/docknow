export const HOST_LOCALE_STORAGE_KEY = "docknow_host_locale";
export const GUEST_LOCALE_STORAGE_KEY = "docknow_guest_locale";

export type AppLocale = "en" | "es";

export function normalizeAppLocale(value: string | null | undefined): AppLocale {
  if (!value) return "en";
  const base = value.toLowerCase().split("-")[0];
  return base === "es" ? "es" : "en";
}

export function readStoredHostLocale(): AppLocale | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(HOST_LOCALE_STORAGE_KEY);
  if (!raw) return null;
  return normalizeAppLocale(raw);
}

export function writeStoredHostLocale(locale: AppLocale): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(HOST_LOCALE_STORAGE_KEY, locale);
}

export function readStoredGuestLocale(): AppLocale | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(GUEST_LOCALE_STORAGE_KEY);
  if (!raw) return null;
  return normalizeAppLocale(raw);
}

export function writeStoredGuestLocale(locale: AppLocale): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(GUEST_LOCALE_STORAGE_KEY, locale);
}

export function browserAppLocale(): AppLocale {
  if (typeof navigator === "undefined") return "en";
  return normalizeAppLocale(navigator.language);
}

export function resolveGuestAppLocale(): AppLocale {
  return readStoredGuestLocale() ?? browserAppLocale();
}
