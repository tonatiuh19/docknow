import { useCallback, useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import i18n, { resolveAppLocale } from "@/i18n";
import {
  type AppLocale,
  resolveGuestAppLocale,
  writeStoredGuestLocale,
} from "@/i18n/localeStorage";
import {
  formatAdminDate,
  formatAdminDateTime,
  formatDashboardCurrency,
  formatDashboardCurrencyPrecise,
  formatDashboardPercent,
} from "@/i18n/format";
import { translateApiError } from "@/lib/translateApiError";
import { dateFnsLocaleFor } from "@/i18n/format";

export function useGuestLocale() {
  const { t } = useTranslation();

  const appLocale = useMemo(() => resolveGuestAppLocale(), []);

  useEffect(() => {
    const guestLocale = resolveGuestAppLocale();
    if (i18n.language !== guestLocale) {
      void i18n.changeLanguage(guestLocale);
    }
  }, []);

  const setGuestLocale = useCallback(async (locale: AppLocale) => {
    writeStoredGuestLocale(locale);
    await i18n.changeLanguage(locale);
  }, []);

  return {
    t,
    appLocale: resolveGuestAppLocale(),
    setGuestLocale,
    dateFnsLocale: dateFnsLocaleFor(resolveGuestAppLocale()),
    translateError: (message: string | null | undefined) =>
      translateApiError(message, t),
    formatAdminDate: (value: string | null | undefined, pattern?: string) =>
      formatAdminDate(value, resolveGuestAppLocale(), pattern),
    formatAdminDateTime: (value: string | null | undefined) =>
      formatAdminDateTime(value, resolveGuestAppLocale()),
    formatDashboardCurrency: (
      value: number | null | undefined,
      currencyCode?: string,
    ) => formatDashboardCurrency(value, resolveGuestAppLocale(), currencyCode),
    formatDashboardCurrencyPrecise: (
      value: number | null | undefined,
      currencyCode?: string,
    ) =>
      formatDashboardCurrencyPrecise(
        value,
        resolveGuestAppLocale(),
        currencyCode,
      ),
    formatDashboardPercent,
  };
}

/** Re-export for host pages — delegates to host preference when available. */
export { useAppLocale } from "@/i18n/useAppLocale";
