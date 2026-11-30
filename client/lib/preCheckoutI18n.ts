import type { TFunction } from "i18next";
import type { ArrivalDocsStatus } from "@shared/preCheckout";

export function translateArrivalDocsStatus(
  status: ArrivalDocsStatus | null,
  t: TFunction,
): string {
  if (status === "complete") return t("guest.reservations.arrivalDocs.status.complete");
  if (status === "in_progress") return t("guest.reservations.arrivalDocs.status.inProgress");
  return t("guest.reservations.arrivalDocs.status.notStarted");
}

export function translateArrivalDocsCta(
  status: ArrivalDocsStatus | null,
  t: TFunction,
): string {
  if (status === "complete") return t("guest.reservations.arrivalDocs.cta.view");
  if (status === "in_progress") return t("guest.reservations.arrivalDocs.cta.continue");
  return t("guest.reservations.arrivalDocs.cta.complete");
}

export function translateArrivalDocsSubtitle(t: TFunction): string {
  return t("guest.reservations.arrivalDocs.subtitle");
}
