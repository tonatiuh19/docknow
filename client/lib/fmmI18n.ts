import type { TFunction } from "i18next";
import type { FmmConciergeStatus } from "@shared/fmm";

export function translateFmmStatus(
  status: FmmConciergeStatus,
  t: TFunction,
): string {
  const statusKeyMap: Record<FmmConciergeStatus, string> = {
    draft: "status.fmm.inProgress",
    payment_pending: "status.fmm.paymentPending",
    manifest_ready: "status.fmm.manifestReady",
    submitted: "status.fmm.submitted",
    authorized: "status.fmm.authorized",
    fmm_ready: "status.fmm.fmmReady",
    expired: "status.fmm.expired",
  };
  return t(statusKeyMap[status]);
}

export function translateFmmCtaTitle(
  status: FmmConciergeStatus | null | undefined,
  t: TFunction,
): string {
  if (
    status === "fmm_ready" ||
    status === "authorized" ||
    status === "submitted"
  ) {
    return t("guest.reservations.fmm.cta.viewDownloads");
  }
  if (status === "manifest_ready") {
    return t("guest.reservations.fmm.cta.continueKit");
  }
  return t("guest.reservations.fmm.cta.complete");
}

export function translateFmmCtaSubtitle(
  status: FmmConciergeStatus | null | undefined,
  t: TFunction,
): string {
  if (status) {
    return translateFmmStatus(status, t);
  }
  return t("guest.reservations.fmm.subtitleDefault");
}
