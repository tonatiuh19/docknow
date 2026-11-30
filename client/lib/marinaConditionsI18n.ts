import type { TFunction } from "i18next";
import type {
  MarinaConditionsCurrent,
  OperationalNoteKey,
  WeatherCodeKey,
} from "@shared/marinaConditions";
import {
  formatKn,
  weatherCodeKey,
  windDirectionLabel,
} from "@shared/marinaConditions";

export function translateWeatherCode(
  code: number | null | undefined,
  t: TFunction,
): string {
  const key = weatherCodeKey(code);
  return t(`weather.codes.${key}`);
}

export function translateOperationalNote(
  noteKey: OperationalNoteKey,
  t: TFunction,
): string {
  return t(`weather.ops.${noteKey}`);
}

export function buildLocalizedConditionsSummary(
  conditions: MarinaConditionsCurrent,
  t: TFunction,
): string {
  const label = translateWeatherCode(conditions.weatherCode, t);
  const temp =
    conditions.temperatureC != null
      ? `${Math.round(conditions.temperatureC)}°C`
      : null;
  const wind =
    conditions.windSpeedKn != null
      ? t("weather.windSummary", {
          speed: formatKn(conditions.windSpeedKn),
          direction: windDirectionLabel(conditions.windDirectionDeg),
        })
      : null;
  return [label, temp, wind].filter(Boolean).join(" · ");
}

export type { WeatherCodeKey, OperationalNoteKey };
