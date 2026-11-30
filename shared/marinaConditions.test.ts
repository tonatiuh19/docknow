import { describe, expect, it } from "vitest";
import {
  deriveOperationalStatus,
  formatKn,
  weatherCodeLabel,
  windDirectionLabel,
} from "./marinaConditions";

describe("marinaConditions", () => {
  it("labels weather codes", () => {
    expect(weatherCodeLabel(0)).toBe("Clear sky");
    expect(weatherCodeLabel(95)).toBe("Thunderstorm");
    expect(weatherCodeLabel(null)).toBe("Conditions unavailable");
  });

  it("formats wind direction", () => {
    expect(windDirectionLabel(0)).toBe("N");
    expect(windDirectionLabel(90)).toBe("E");
  });

  it("formats knots", () => {
    expect(formatKn(12.4)).toBe("12 kn");
  });

  it("derives alert status for rough conditions", () => {
    const result = deriveOperationalStatus({
      temperatureC: 24,
      apparentTemperatureC: 24,
      humidityPct: 60,
      precipitationMm: 0,
      weatherCode: 3,
      cloudCoverPct: 80,
      pressureHpa: 1012,
      windSpeedKn: 28,
      windDirectionDeg: 180,
      windGustsKn: 34,
      visibilityKm: 8,
      waveHeightM: 2.8,
      waveDirectionDeg: 180,
      wavePeriodS: 8,
      swellHeightM: 2.2,
      swellDirectionDeg: 200,
      seaSurfaceTempC: 22,
    });
    expect(result.status).toBe("alert");
    expect(result.noteKeys.length).toBeGreaterThan(0);
    expect(result.noteKeys).toContain("strongWind");
  });

  it("derives good status for calm conditions", () => {
    const result = deriveOperationalStatus({
      temperatureC: 22,
      apparentTemperatureC: 22,
      humidityPct: 55,
      precipitationMm: 0,
      weatherCode: 1,
      cloudCoverPct: 20,
      pressureHpa: 1015,
      windSpeedKn: 8,
      windDirectionDeg: 90,
      windGustsKn: 12,
      visibilityKm: 20,
      waveHeightM: 0.4,
      waveDirectionDeg: 90,
      wavePeriodS: 4,
      swellHeightM: 0.3,
      swellDirectionDeg: 100,
      seaSurfaceTempC: 21,
    });
    expect(result.status).toBe("good");
    expect(result.noteKeys).toEqual(["favorable"]);
  });
});
