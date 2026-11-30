import { format as dateFnsFormat } from "date-fns";
import { enUS, es } from "date-fns/locale";
import type { AppLocale } from "./localeStorage";

const DATE_FNS_LOCALES = { en: enUS, es } as const;

export function dateFnsLocaleFor(appLocale: AppLocale) {
  return DATE_FNS_LOCALES[appLocale] ?? enUS;
}

export function formatAdminDate(
  value: string | null | undefined,
  appLocale: AppLocale,
  pattern = "MMM d, yyyy",
): string {
  if (!value) return "—";
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return dateFnsFormat(date, pattern, {
    locale: dateFnsLocaleFor(appLocale),
  });
}

export function formatAdminDateTime(
  value: string | null | undefined,
  appLocale: AppLocale,
): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return dateFnsFormat(date, "PPP p", { locale: dateFnsLocaleFor(appLocale) });
}

export function formatDashboardCurrency(
  value: number | null | undefined,
  appLocale: AppLocale,
  currencyCode = "USD",
): string {
  const amount = Number(value || 0);
  const intlLocale = appLocale === "es" ? "es-MX" : "en-US";
  const currency = /^[A-Z]{3}$/i.test(currencyCode)
    ? currencyCode.toUpperCase()
    : "USD";
  return new Intl.NumberFormat(intlLocale, {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDashboardCurrencyPrecise(
  value: number | null | undefined,
  appLocale: AppLocale,
  currencyCode = "USD",
): string {
  const amount = Number(value || 0);
  const intlLocale = appLocale === "es" ? "es-MX" : "en-US";
  const currency = /^[A-Z]{3}$/i.test(currencyCode)
    ? currencyCode.toUpperCase()
    : "USD";
  return new Intl.NumberFormat(intlLocale, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDashboardPercent(
  value: number | null | undefined,
): string {
  return `${Math.round(Number(value || 0))}%`;
}
