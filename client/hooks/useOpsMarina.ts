import { useCallback } from "react";
import { usePortalMarinaManagement } from "@/hooks/usePortalMarinaManagement";
import { useAppLocale } from "@/i18n/useAppLocale";

/**
 * Selected portal marina for operations pages (vessels, requests,
 * invoicing, planner, staff, contracts) plus currency-aware formatting.
 */
export function useOpsMarina() {
  const { portalMarina, marina, isLoading, refresh } = usePortalMarinaManagement();
  const { appLocale } = useAppLocale();
  const currency = marina?.currency_code || "USD";

  const money = useCallback(
    (value: number | null | undefined, code?: string) => {
      const amount = Number(value) || 0;
      try {
        return new Intl.NumberFormat(appLocale, {
          style: "currency",
          currency: code || currency,
          maximumFractionDigits: 2,
        }).format(amount);
      } catch {
        return `${code || currency} ${amount.toFixed(2)}`;
      }
    },
    [appLocale, currency],
  );

  return {
    marinaId: portalMarina?.id ?? null,
    marinaName: portalMarina?.name ?? "",
    hostRole: portalMarina?.host_role ?? null,
    marina,
    slips: marina?.slips ?? [],
    docks: marina?.docks ?? [],
    currency,
    money,
    isLoading,
    refresh,
  };
}
