export type DocReviewStatus = "pending" | "approved" | "rejected";

export type DocReviewItemType = "file" | "field";

export interface DocReviewItem {
  id: string;
  type: DocReviewItemType;
  fieldId: number;
  fieldLabel: string;
  fieldName?: string | null;
  stepId: number;
  stepTitle?: string | null;
  fileName?: string | null;
  filePath?: string | null;
  fieldValue?: string | null;
  isRequired: boolean;
  reviewStatus: DocReviewStatus;
  reviewNote?: string | null;
  rejectionReason?: string | null;
  reviewedAt?: string | null;
}

export interface DocReviewSummary {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  requiredTotal: number;
  requiredApproved: number;
}

export function summarizeDocReviews(items: DocReviewItem[]): DocReviewSummary {
  const required = items.filter((item) => item.isRequired);
  const approved = items.filter((item) => item.reviewStatus === "approved");
  const requiredApproved = required.filter(
    (item) => item.reviewStatus === "approved",
  );
  return {
    total: items.length,
    pending: items.filter((item) => item.reviewStatus === "pending").length,
    approved: approved.length,
    rejected: items.filter((item) => item.reviewStatus === "rejected").length,
    requiredTotal: required.length,
    requiredApproved: requiredApproved.length,
  };
}

/** Marina may charge when every required item is uploaded and approved. */
export function canConfirmPreconfirmBooking(
  items: DocReviewItem[],
): boolean {
  const required = items.filter((item) => item.isRequired);
  if (required.length === 0) return true;
  return required.every(
    (item) =>
      isDocReviewItemSubmitted(item) && item.reviewStatus === "approved",
  );
}

export function isDocReviewItemMissing(
  item: Pick<
    DocReviewItem,
    "id" | "type" | "filePath" | "fieldValue" | "fileName"
  >,
): boolean {
  if (item.id.includes(":missing:")) return true;
  if (item.type === "file") {
    return !String(item.filePath || item.fileName || "").trim();
  }
  return !String(item.fieldValue || "").trim();
}

export function isDocReviewItemSubmitted(
  item: Pick<
    DocReviewItem,
    "id" | "type" | "filePath" | "fieldValue" | "fileName"
  >,
): boolean {
  return !isDocReviewItemMissing(item);
}

export function docReviewStatusLabel(
  status: DocReviewStatus,
  options?: { missing?: boolean },
): string {
  if (options?.missing) return "Awaiting upload";
  if (status === "approved") return "Approved";
  if (status === "rejected") return "Needs update";
  return "Pending review";
}

export function countMissingDocReviewItems(items: DocReviewItem[]): number {
  return items.filter((item) => isDocReviewItemMissing(item)).length;
}

export function countSubmittedPendingDocReviewItems(
  items: DocReviewItem[],
): number {
  return items.filter(
    (item) =>
      isDocReviewItemSubmitted(item) && item.reviewStatus === "pending",
  ).length;
}

/** Parse numeric review item id; missing placeholders return NaN. */
export function parseDocReviewItemNumericId(id: string): number {
  const token = id.split(":")[1];
  return Number(token);
}

export function canReviewDocReviewItemId(id: string): boolean {
  if (id.includes(":missing:")) return false;
  const numericId = parseDocReviewItemNumericId(id);
  return Number.isInteger(numericId) && numericId > 0;
}

export function docReviewListSummaryLabel(
  summary: DocReviewSummary,
  bookingStatus: string,
): string | null {
  if (bookingStatus === "pending_approval") {
    if (summary.rejected > 0) {
      return `${summary.rejected} item${summary.rejected === 1 ? "" : "s"} need updates`;
    }
    if (summary.pending > 0) {
      return "Marina is reviewing your documents";
    }
    return "Awaiting marina approval";
  }
  if (summary.rejected > 0) {
    return `${summary.rejected} document${summary.rejected === 1 ? "" : "s"} need updates`;
  }
  return null;
}

export function bookingRequestStatusLabel(status: string): string {
  if (status === "pending_approval") return "Awaiting marina review";
  if (status === "confirmed") return "Confirmed";
  if (status === "cancelled") return "Cancelled";
  return status.replace(/_/g, " ");
}
