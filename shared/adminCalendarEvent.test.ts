import { describe, expect, it } from "vitest";
import {
  canReviewDocReviewItemId,
  parseDocReviewItemNumericId,
} from "./bookingReview";
import {
  formatAdminCalendarEventMeta,
  formatAdminCalendarEventTooltip,
} from "./adminCalendarEvent";

describe("adminCalendarEvent", () => {
  const booking = {
    type: "booking" as const,
    guestName: "Alex Gomez",
    marinaName: "Marina El Cid",
    slipNumber: "Muelle1-2",
    boatLength: 6,
    boatType: "Catamaran",
    totalDays: 4,
    isCheckIn: true,
    status: "confirmed",
  };

  it("formats compact month meta with length and slip", () => {
    expect(formatAdminCalendarEventMeta(booking, "compact")).toBe(
      "Arrival · 6m · Muelle1-2",
    );
  });

  it("formats comfortable week meta with type and nights", () => {
    expect(formatAdminCalendarEventMeta(booking, "comfortable")).toContain(
      "Catamaran",
    );
    expect(formatAdminCalendarEventMeta(booking, "comfortable")).toContain("4n");
  });

  it("builds hover tooltip with harbor-master fields", () => {
    const tip = formatAdminCalendarEventTooltip(booking);
    expect(tip).toContain("Alex Gomez");
    expect(tip).toContain("6m");
    expect(tip).toContain("Slip Muelle1-2");
  });

  it("rejects missing review item ids", () => {
    expect(canReviewDocReviewItemId("file:missing:9")).toBe(false);
    expect(parseDocReviewItemNumericId("file:missing:9")).toBeNaN();
    expect(canReviewDocReviewItemId("file:12")).toBe(true);
    expect(parseDocReviewItemNumericId("file:12")).toBe(12);
  });
});
