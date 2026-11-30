import { useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { updateHostLocale } from "@/store/slices/hostAuthSlice";
import i18n, { resolveAppLocale } from "@/i18n";
import {
  type AppLocale,
  writeStoredHostLocale,
} from "@/i18n/localeStorage";
import {
  formatAdminDate,
  formatAdminDateTime,
  formatDashboardCurrency,
  formatDashboardCurrencyPrecise,
  formatDashboardPercent,
} from "@/i18n/format";
import { translateApiError } from "@/lib/translateApiError";

export function useAppLocale() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const hostPreferred = useAppSelector(
    (state) => state.hostAuth.host?.preferred_locale,
  );

  const appLocale = useMemo(
    () => resolveAppLocale(hostPreferred),
    [hostPreferred],
  );

  const setAppLocale = useCallback(
    async (locale: AppLocale) => {
      const previous = resolveAppLocale(hostPreferred);
      if (locale === previous) return;

      i18n.changeLanguage(locale);
      writeStoredHostLocale(locale);
      try {
        await dispatch(updateHostLocale(locale)).unwrap();
      } catch {
        i18n.changeLanguage(previous);
        writeStoredHostLocale(previous);
        throw new Error("Failed to update locale");
      }
    },
    [dispatch, hostPreferred],
  );

  return {
    t,
    appLocale,
    setAppLocale,
    translateError: (message: string | null | undefined) =>
      translateApiError(message, t),
    formatAdminDate: (value: string | null | undefined, pattern?: string) =>
      formatAdminDate(value, appLocale, pattern),
    formatAdminDateTime: (value: string | null | undefined) =>
      formatAdminDateTime(value, appLocale),
    formatDashboardCurrency: (
      value: number | null | undefined,
      currencyCode?: string,
    ) => formatDashboardCurrency(value, appLocale, currencyCode),
    formatDashboardCurrencyPrecise: (
      value: number | null | undefined,
      currencyCode?: string,
    ) => formatDashboardCurrencyPrecise(value, appLocale, currencyCode),
    formatDashboardPercent,
  };
}
