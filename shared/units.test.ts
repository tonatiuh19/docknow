import { describe, expect, it } from "vitest";
import {
  feetInputToMeters,
  formatFeetFromMeters,
  metersToFeet,
  metersToFeetInput,
} from "./units";

describe("slip size feet conversion", () => {
  it("round-trips common marina lengths", () => {
    expect(metersToFeet(12.192)).toBeCloseTo(40, 5);
    expect(feetInputToMeters("40")).toBeCloseTo(12.192, 3);
    expect(metersToFeetInput(12.192)).toBe("40");
  });

  it("formats meters as feet for host UI", () => {
    expect(formatFeetFromMeters(12.192, 0)).toBe("40 ft");
    expect(formatFeetFromMeters(null)).toBe("N/A");
  });
});
