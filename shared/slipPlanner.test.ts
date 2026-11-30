import { describe, expect, it } from "vitest";
import {
  classifyBoatFit,
  classifyPlannerStatus,
  metersToFeetLoose,
  plannerBarPercent,
  plannerStatusSortKey,
} from "./slipPlanner";

describe("slipPlanner", () => {
  it("converts meters to feet", () => {
    expect(metersToFeetLoose(10)).toBeCloseTo(32.8, 0);
    expect(metersToFeetLoose(null)).toBeNull();
  });

  it("classifies fit / tight / nofit", () => {
    expect(
      classifyBoatFit({
        slipLengthMeters: 12,
        slipWidthMeters: 4,
        boatLengthFeet: 30,
        boatBeamFeet: 10,
      }),
    ).toBe("fit");

    expect(
      classifyBoatFit({
        slipLengthMeters: 10,
        slipWidthMeters: 4,
        boatLengthFeet: 32,
        boatBeamFeet: 10,
      }),
    ).toBe("tight");

    expect(
      classifyBoatFit({
        slipLengthMeters: 10,
        slipWidthMeters: 3,
        boatLengthFeet: 40,
        boatBeamFeet: 12,
      }),
    ).toBe("nofit");

    expect(
      classifyBoatFit({
        slipLengthMeters: 10,
        slipWidthMeters: 4,
        boatLengthFeet: null,
        boatBeamFeet: null,
      }),
    ).toBe("unknown");
  });

  it("maps planner status priority", () => {
    expect(
      classifyPlannerStatus({
        isAvailable: false,
        isReserved: false,
        availableInRange: true,
        blockedInRange: false,
        fit: "fit",
      }),
    ).toBe("inactive");

    expect(
      classifyPlannerStatus({
        isAvailable: true,
        isReserved: false,
        availableInRange: true,
        blockedInRange: true,
        fit: "fit",
      }),
    ).toBe("blocked");

    expect(
      classifyPlannerStatus({
        isAvailable: true,
        isReserved: false,
        availableInRange: false,
        blockedInRange: false,
        fit: "fit",
      }),
    ).toBe("booked");

    expect(
      classifyPlannerStatus({
        isAvailable: true,
        isReserved: false,
        availableInRange: true,
        blockedInRange: false,
        fit: "tight",
      }),
    ).toBe("open_tight");

    expect(plannerStatusSortKey("open_fit")).toBeLessThan(
      plannerStatusSortKey("booked"),
    );
  });

  it("scales tetris bar widths", () => {
    expect(plannerBarPercent(20, 20)).toBe(100);
    expect(plannerBarPercent(5, 20)).toBe(25);
    expect(plannerBarPercent(0.5, 20)).toBe(12);
  });
});
