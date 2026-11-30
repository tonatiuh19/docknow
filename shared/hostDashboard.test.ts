import { describe, expect, it } from "vitest";
import {
  bookingStatusTone,
  formatDashboardCurrency,
  revenueChangePercent,
  statusCount,
} from "./hostDashboard";

describe("hostDashboard helpers", () => {
  it("formats currency without cents", () => {
    expect(formatDashboardCurrency(1234.56)).toBe("$1,235");
  });

  it("computes revenue change percent", () => {
    expect(revenueChangePercent(120, 100)).toBe(20);
    expect(revenueChangePercent(0, 0)).toBeNull();
    expect(revenueChangePercent(50, 0)).toBe(100);
  });

  it("reads status counts safely", () => {
    expect(
      statusCount(
        [
          { status: "confirmed", count: 3 },
          { status: "pending", count: 2 },
        ],
        "pending",
      ),
    ).toBe(2);
    expect(statusCount(undefined, "pending")).toBe(0);
  });

  it("maps booking status tones", () => {
    expect(bookingStatusTone("confirmed")).toContain("primary");
    expect(bookingStatusTone("cancelled")).toContain("muted");
  });
});
