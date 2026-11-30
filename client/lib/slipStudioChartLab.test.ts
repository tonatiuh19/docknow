import { describe, expect, it } from "vitest";
import {
  readChartLabEnabledFromSearch,
  resolveSlipStudioRenderer,
  SLIP_STUDIO_CHART_LAB_KEY,
} from "./slipStudioChartLab";

describe("slipStudioChartLab gate", () => {
  it("reads chartLab from query string", () => {
    expect(readChartLabEnabledFromSearch("?chartLab=1")).toBe(true);
    expect(readChartLabEnabledFromSearch("chartLab=false")).toBe(false);
    expect(readChartLabEnabledFromSearch("")).toBe(null);
  });

  it("URL overrides storage for renderer choice", () => {
    expect(
      resolveSlipStudioRenderer({ search: "?chartLab=1", storageEnabled: false }),
    ).toBe("chart-lab");
    expect(
      resolveSlipStudioRenderer({ search: "?chartLab=0", storageEnabled: true }),
    ).toBe("konva");
    expect(
      resolveSlipStudioRenderer({ search: "", storageEnabled: true }),
    ).toBe("chart-lab");
    expect(
      resolveSlipStudioRenderer({ search: "", storageEnabled: false }),
    ).toBe("konva");
  });

  it("uses a stable storage key", () => {
    expect(SLIP_STUDIO_CHART_LAB_KEY).toBe("docknow.slipStudio.chartLab");
  });
});
