import type { TFunction } from "i18next";
import type { DocReviewStatus, DocReviewSummary } from "@shared/bookingReview";

export function translateDocReviewStatus(
  status: DocReviewStatus,
  missing: boolean,
  t: TFunction,
): string {
  if (missing) return t("status.docReview.awaitingUpload");
  if (status === "approved") return t("status.docReview.approved");
  if (status === "rejected") return t("status.docReview.needsUpdate");
  return t("status.docReview.pendingReview");
}

export function translateDocReviewListSummary(
  summary: DocReviewSummary,
  bookingStatus: string,
  t: TFunction,
): string | null {
  if (bookingStatus === "pending_approval") {
    if (summary.rejected > 0) {
      return t("guest.reservations.docReview.itemsNeedUpdates", {
        count: summary.rejected,
      });
    }
    if (summary.pending > 0) {
      return t("guest.reservations.docReview.marinaReviewing");
    }
    return t("guest.reservations.docReview.awaitingMarinaApproval");
  }
  if (summary.rejected > 0) {
    return t("guest.reservations.docReview.documentsNeedUpdates", {
      count: summary.rejected,
    });
  }
  return null;
}

export function translateBookingRequestStatus(
  status: string,
  t: TFunction,
): string {
  const key = `guest.reservations.bookingStatus.${status}`;
  const translated = t(key);
  if (translated !== key) return translated;
  return status.replace(/_/g, " ");
}
