import type { TFunction } from "i18next";
import type { HostDashboardActionItem } from "@shared/hostDashboard";

const ACTION_ITEM_KEY_BY_TYPE: Record<
  HostDashboardActionItem["type"],
  string
> = {
  approval: "pendingApproval",
  documents: "pendingDocuments",
  pre_checkout: "precheckoutArrivals",
  arrival: "arrivalsToday",
  support: "openSupport",
};

export function translateActionItem(
  type: HostDashboardActionItem["type"],
  count: number | undefined,
  t: TFunction,
): { title: string; description: string } {
  const itemKey = ACTION_ITEM_KEY_BY_TYPE[type];
  const countVal = count ?? 0;
  return {
    title: t(`admin.dashboard.actionItems.${itemKey}.title`),
    description: t(`admin.dashboard.actionItems.${itemKey}.description`, {
      count: countVal,
    }),
  };
}

export function translateBookingStatus(status: string, t: TFunction): string {
  const key = `status.booking.${status}`;
  const translated = t(key);
  return translated === key ? status.replace(/_/g, " ") : translated;
}
