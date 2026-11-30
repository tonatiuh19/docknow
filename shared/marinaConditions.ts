export interface MarinaConditionsCurrent {
  temperatureC: number | null;
  apparentTemperatureC: number | null;
  humidityPct: number | null;
  precipitationMm: number | null;
  weatherCode: number | null;
  cloudCoverPct: number | null;
  pressureHpa: number | null;
  windSpeedKn: number | null;
  windDirectionDeg: number | null;
  windGustsKn: number | null;
  visibilityKm: number | null;
  waveHeightM: number | null;
  waveDirectionDeg: number | null;
  wavePeriodS: number | null;
  swellHeightM: number | null;
  swellDirectionDeg: number | null;
  seaSurfaceTempC: number | null;
}

export interface MarinaConditionsPayload {
  success: boolean;
  marina: {
    id: number;
    name: string;
    city: string;
    state?: string | null;
    country: string;
    latitude: number;
    longitude: number;
  };
  conditions: MarinaConditionsCurrent;
  observedAt: string;
  provider: "open-meteo";
}

/** Client-enriched view (summary + ops status derived locally). */
export interface MarinaConditionsView extends MarinaConditionsPayload {
  summary: string;
  operationalStatus: "good" | "caution" | "alert";
  operationalNoteKeys: OperationalNoteKey[];
}

export type WeatherCodeKey =
  | "clearSky"
  | "mainlyClear"
  | "partlyCloudy"
  | "overcast"
  | "foggy"
  | "rimeFog"
  | "lightDrizzle"
  | "drizzle"
  | "denseDrizzle"
  | "lightRain"
  | "rain"
  | "heavyRain"
  | "lightSnow"
  | "snow"
  | "heavySnow"
  | "rainShowers"
  | "heavyRainShowers"
  | "thunderstorm"
  | "thunderstormHail"
  | "mixed"
  | "unavailable";

export type OperationalNoteKey =
  | "strongWind"
  | "elevatedWind"
  | "roughSeas"
  | "moderateSwell"
  | "lowVisibility"
  | "reducedVisibility"
  | "activePrecipitation"
  | "favorable";

const WEATHER_CODE_KEYS: Record<number, WeatherCodeKey> = {
  0: "clearSky",
  1: "mainlyClear",
  2: "partlyCloudy",
  3: "overcast",
  45: "foggy",
  48: "rimeFog",
  51: "lightDrizzle",
  53: "drizzle",
  55: "denseDrizzle",
  61: "lightRain",
  63: "rain",
  65: "heavyRain",
  71: "lightSnow",
  73: "snow",
  75: "heavySnow",
  80: "rainShowers",
  81: "heavyRainShowers",
  95: "thunderstorm",
  96: "thunderstormHail",
};

const WEATHER_LABELS: Record<number, string> = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Foggy",
  48: "Depositing rime fog",
  51: "Light drizzle",
  53: "Drizzle",
  55: "Dense drizzle",
  61: "Light rain",
  63: "Rain",
  65: "Heavy rain",
  71: "Light snow",
  73: "Snow",
  75: "Heavy snow",
  80: "Rain showers",
  81: "Heavy rain showers",
  95: "Thunderstorm",
  96: "Thunderstorm with hail",
};

export function weatherCodeKey(
  code: number | null | undefined,
): WeatherCodeKey {
  if (code == null) return "unavailable";
  return WEATHER_CODE_KEYS[code] ?? "mixed";
}

export function weatherCodeLabel(code: number | null | undefined): string {
  if (code == null) return "Conditions unavailable";
  return WEATHER_LABELS[code] ?? "Mixed conditions";
}

export function windDirectionLabel(degrees: number | null | undefined): string {
  if (degrees == null || Number.isNaN(degrees)) return "—";
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const idx = Math.round(((degrees % 360) / 45)) % 8;
  return dirs[idx];
}

export function formatKn(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return "—";
  return `${Math.round(value)} kn`;
}

export function formatMeters(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return "—";
  return `${value.toFixed(1)} m`;
}

export function formatCelsius(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return "—";
  return `${Math.round(value)}°C`;
}

export function formatVisibilityKm(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return "—";
  if (value >= 10) return `${Math.round(value)} km`;
  return `${value.toFixed(1)} km`;
}

export function deriveOperationalStatus(
  conditions: MarinaConditionsCurrent,
): { status: "good" | "caution" | "alert"; noteKeys: OperationalNoteKey[] } {
  const noteKeys: OperationalNoteKey[] = [];
  let score = 0;

  const wind = conditions.windSpeedKn ?? 0;
  const gusts = conditions.windGustsKn ?? wind;
  const waves = conditions.waveHeightM ?? 0;
  const visibility = conditions.visibilityKm ?? 99;
  const precip = conditions.precipitationMm ?? 0;

  if (gusts >= 30 || wind >= 25) {
    score += 2;
    noteKeys.push("strongWind");
  } else if (gusts >= 20 || wind >= 18) {
    score += 1;
    noteKeys.push("elevatedWind");
  }

  if (waves >= 2.5) {
    score += 2;
    noteKeys.push("roughSeas");
  } else if (waves >= 1.5) {
    score += 1;
    noteKeys.push("moderateSwell");
  }

  if (visibility < 2) {
    score += 2;
    noteKeys.push("lowVisibility");
  } else if (visibility < 5) {
    score += 1;
    noteKeys.push("reducedVisibility");
  }

  if (precip > 0.5) {
    score += 1;
    noteKeys.push("activePrecipitation");
  }

  if (score >= 3) return { status: "alert", noteKeys };
  if (score >= 1) return { status: "caution", noteKeys };
  return {
    status: "good",
    noteKeys: ["favorable"],
  };
}

export function buildConditionsSummary(
  conditions: MarinaConditionsCurrent,
): string {
  const label = weatherCodeLabel(conditions.weatherCode);
  const temp =
    conditions.temperatureC != null
      ? `${Math.round(conditions.temperatureC)}°C`
      : null;
  const wind =
    conditions.windSpeedKn != null
      ? `${Math.round(conditions.windSpeedKn)} kn ${windDirectionLabel(conditions.windDirectionDeg)}`
      : null;
  return [label, temp, wind ? `Wind ${wind}` : null].filter(Boolean).join(" · ");
}
