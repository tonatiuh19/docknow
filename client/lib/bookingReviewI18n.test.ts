import { describe, expect, it } from "vitest";
import i18n from "@/i18n";
import {
  translateDocReviewListSummary,
  translateDocReviewStatus,
  translateBookingRequestStatus,
} from "@/lib/bookingReviewI18n";

describe("bookingReviewI18n", () => {
  it("translates doc review status in Spanish", () => {
    const t = i18n.getFixedT("es");
    expect(translateDocReviewStatus("approved", false, t)).toBe("Aprobado");
    expect(translateDocReviewStatus("pending", true, t)).toBe(
      "Esperando carga",
    );
  });

  it("translates list summary for pending approval", () => {
    const t = i18n.getFixedT("en");
    expect(
      translateDocReviewListSummary(
        { total: 2, pending: 1, approved: 0, rejected: 0, requiredTotal: 2, requiredApproved: 0 },
        "pending_approval",
        t,
      ),
    ).toBe("Marina is reviewing your documents");
  });

  it("translates booking request status", () => {
    const t = i18n.getFixedT("es");
    expect(translateBookingRequestStatus("pending_approval", t)).toBe(
      "En revisión por la marina",
    );
  });
});
