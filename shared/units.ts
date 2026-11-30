/** International foot. Keep display/input in feet; persist meters on the API. */
export const METERS_PER_FOOT = 0.3048;

export function metersToFeet(meters: number): number {
  return meters / METERS_PER_FOOT;
}

export function feetToMeters(feet: number): number {
  return feet * METERS_PER_FOOT;
}

export function metersToFeetInput(
  meters: number | null | undefined,
): string {
  if (meters == null || !Number.isFinite(Number(meters))) return "";
  return String(Number(metersToFeet(Number(meters)).toFixed(2)));
}

export function feetInputToMeters(value: string): number | undefined {
  const trimmed = String(value ?? "").trim();
  if (!trimmed) return undefined;
  const feet = Number(trimmed);
  if (!Number.isFinite(feet)) return undefined;
  return Number(feetToMeters(feet).toFixed(4));
}

export function formatFeetFromMeters(
  meters: number | null | undefined,
  digits = 1,
): string {
  if (meters == null || !Number.isFinite(Number(meters))) return "N/A";
  const feet = metersToFeet(Number(meters));
  const text =
    digits <= 0 ? String(Math.round(feet)) : feet.toFixed(digits);
  return `${text} ft`;
}
