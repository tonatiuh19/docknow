export type PricingRevisionStatus =
  | "none"
  | "pending_guest"
  | "accepted"
  | "declined";

export interface PricingRevisionSnapshot {
  totalAmount: number;
  subtotal: number;
  taxAmount: number;
  serviceFee: number;
  discountAmount: number;
  pricePerDay: number;
  ratePerFootUsd: number | null;
  boatLengthFt: number | null;
  pricingModel: string | null;
  lengthMeters: number;
  widthMeters: number;
  draftMeters: number;
}

export function pricingTotalsDiffer(
  a: number,
  b: number,
  epsilon = 0.01,
): boolean {
  return Math.abs(a - b) > epsilon;
}

export function parsePricingRevisionSnapshot(
  raw: unknown,
): PricingRevisionSnapshot | null {
  if (raw == null) return null;
  let parsed: unknown = raw;
  if (typeof raw === "string") {
    try {
      parsed = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (typeof parsed !== "object" || parsed === null) return null;
  const o = parsed as Record<string, unknown>;
  const num = (key: string) => {
    const v = o[key];
    return typeof v === "number" && Number.isFinite(v) ? v : null;
  };
  const lengthMeters = num("lengthMeters");
  const widthMeters = num("widthMeters");
  const draftMeters = num("draftMeters");
  const totalAmount = num("totalAmount");
  const subtotal = num("subtotal");
  if (
    lengthMeters == null ||
    widthMeters == null ||
    draftMeters == null ||
    totalAmount == null ||
    subtotal == null
  ) {
    return null;
  }
  return {
    totalAmount,
    subtotal,
    taxAmount: num("taxAmount") ?? 0,
    serviceFee: num("serviceFee") ?? 0,
    discountAmount: num("discountAmount") ?? 0,
    pricePerDay: num("pricePerDay") ?? 0,
    ratePerFootUsd: num("ratePerFootUsd"),
    boatLengthFt: num("boatLengthFt"),
    pricingModel:
      typeof o.pricingModel === "string" ? o.pricingModel : null,
    lengthMeters,
    widthMeters,
    draftMeters,
  };
}

export function buildPricingRevisionSnapshot(input: {
  totalAmount: number;
  subtotal: number;
  taxAmount: number;
  serviceFee: number;
  discountAmount: number;
  pricePerDay: number;
  ratePerFootUsd: number | null;
  boatLengthFt: number | null;
  pricingModel: string | null;
  lengthMeters: number;
  widthMeters: number;
  draftMeters: number;
}): PricingRevisionSnapshot {
  return { ...input };
}

export function pricingRevisionBlocksConfirm(
  status: PricingRevisionStatus | string | null | undefined,
): boolean {
  return status === "pending_guest";
}
