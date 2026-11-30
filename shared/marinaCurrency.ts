/**
 * ISO 4217 currency codes supported for marina berth pricing display.
 * Keep in sync with api/index.ts normalizeMarinaCurrencyCode.
 */
export const MARINA_CURRENCY_CODES = [
  "USD",
  "MXN",
  "EUR",
  "CAD",
  "GBP",
  "CRC",
  "PAB",
  "COP",
  "CLP",
  "BRL",
] as const;

export type MarinaCurrencyCode = (typeof MARINA_CURRENCY_CODES)[number];

const ALLOWED = new Set<string>(MARINA_CURRENCY_CODES);

/** Normalize to a supported ISO code, or null if invalid. */
export function normalizeMarinaCurrencyCode(
  raw: unknown,
): MarinaCurrencyCode | null {
  if (raw == null) return null;
  const code = String(raw).trim().toUpperCase();
  if (!ALLOWED.has(code)) return null;
  return code as MarinaCurrencyCode;
}

export function resolveMarinaCurrencyCode(
  raw: unknown,
  fallback: MarinaCurrencyCode = "USD",
): MarinaCurrencyCode {
  return normalizeMarinaCurrencyCode(raw) ?? fallback;
}
