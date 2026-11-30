/** Inlined for Vercel serverless — keep in sync with shared/marinaPricing.ts */
const METERS_PER_FOOT = 0.3048;

function metersToFeet(meters: number): number {
  return meters / METERS_PER_FOOT;
}

export type PricingModel = "flat_slip" | "per_foot_tiered";
export type DimensionUnit = "feet" | "meters";
export type SlipSelection = "guest_required" | "host_assigns";
export type ElectricityBillingMode =
  | "none"
  | "post_stay_manual"
  | "post_stay_metered";

export type MarinaPricingTier = {
  lengthMinFt: number;
  lengthMaxFt: number | null;
  durationMinDays: number;
  durationMaxDays: number | null;
  ratePerFootUsd: number;
};

/** Recurring yearly season window (month/day). May wrap across New Year. */
export type MarinaSeasonRate = {
  name: string;
  startMonth: number;
  startDay: number;
  endMonth: number;
  endDay: number;
  /** e.g. 25 = +25%, -10 = −10% */
  percentAdjustment: number;
  sortOrder?: number;
};

export type MarinaPricingConfig = {
  pricingModel: PricingModel;
  dimensionUnit: DimensionUnit;
  waivePlatformFee: boolean;
  taxRate: number | null;
  taxLabel: string | null;
  slipSelection: SlipSelection;
  electricityRatePerKwh: number | null;
  electricityBillingMode: ElectricityBillingMode;
  tiers?: MarinaPricingTier[];
  seasons?: MarinaSeasonRate[];
};

export type BookingQuoteInput = {
  lengthFeet: number;
  nights: number;
  config: MarinaPricingConfig;
  /** Flat slip rate when pricingModel is flat_slip */
  flatPricePerDay?: number;
  platformFeeRate?: number;
  couponDiscount?: number;
  /** ISO date YYYY-MM-DD (check-in). Used to resolve seasonal %. */
  stayStartDate?: string | null;
};

export type BookingQuoteBreakdown = {
  pricingModel: PricingModel;
  lengthFeet: number;
  nights: number;
  ratePerFootUsd: number | null;
  lengthTierLabel: string | null;
  durationTierLabel: string | null;
  /** Marina subtotal before tax (flat: pricePerDay × nights; tiered: length × rate × nights) */
  marinaSubtotal: number;
  /** Effective pre-tax nightly marina rate (after seasonal %) */
  pricePerDay: number;
  taxLabel: string | null;
  taxRate: number | null;
  taxAmount: number;
  serviceFee: number;
  discountAmount: number;
  totalAmount: number;
  nightlyWithTax: number;
  /** Additive: season applied for stayStartDate, if any */
  seasonName?: string | null;
  seasonPercentAdjustment?: number | null;
};

const round2 = (n: number) => Math.round(n * 100) / 100;

export function lengthFeetFromMeters(lengthMeters: number): number {
  return round2(metersToFeet(lengthMeters));
}

export function monthDayOrdinal(month: number, day: number): number {
  return month * 100 + day;
}

export function isValidMonthDay(month: number, day: number): boolean {
  if (!Number.isInteger(month) || !Number.isInteger(day)) return false;
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const daysInMonth = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day <= daysInMonth[month - 1];
}

/** True when ordinal (MMDD) falls in [start, end], supporting year wrap. */
export function isOrdinalInSeasonWindow(
  ordinal: number,
  startOrdinal: number,
  endOrdinal: number,
): boolean {
  if (startOrdinal <= endOrdinal) {
    return ordinal >= startOrdinal && ordinal <= endOrdinal;
  }
  return ordinal >= startOrdinal || ordinal <= endOrdinal;
}

export function parseStayStartOrdinal(
  stayStartDate: string | null | undefined,
): number | null {
  if (!stayStartDate) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(stayStartDate).trim());
  if (!m) return null;
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (!isValidMonthDay(month, day)) return null;
  return monthDayOrdinal(month, day);
}

/**
 * First matching season by sortOrder (asc), then insertion order.
 * Overlaps: hosts control priority via sort_order.
 */
export function resolveSeasonAdjustment(
  seasons: MarinaSeasonRate[] | undefined,
  stayStartDate: string | null | undefined,
): { name: string; percentAdjustment: number } | null {
  const ordinal = parseStayStartOrdinal(stayStartDate);
  if (ordinal == null || !seasons?.length) return null;
  const sorted = [...seasons].sort(
    (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
  );
  for (const season of sorted) {
    if (
      !isValidMonthDay(season.startMonth, season.startDay) ||
      !isValidMonthDay(season.endMonth, season.endDay)
    ) {
      continue;
    }
    const start = monthDayOrdinal(season.startMonth, season.startDay);
    const end = monthDayOrdinal(season.endMonth, season.endDay);
    if (!isOrdinalInSeasonWindow(ordinal, start, end)) continue;
    const pct = Number(season.percentAdjustment);
    if (!Number.isFinite(pct) || pct < -90 || pct > 500) continue;
    return {
      name: String(season.name || "Season").slice(0, 80),
      percentAdjustment: pct,
    };
  }
  return null;
}

export function applySeasonPercent(amount: number, percent: number): number {
  return round2(amount * (1 + percent / 100));
}

/** Display helper: base price × active season for a calendar day. */
export function effectiveDailyRate(
  basePricePerDay: number,
  seasons: MarinaSeasonRate[] | undefined,
  stayStartDate: string | null | undefined,
): {
  amount: number;
  seasonName: string | null;
  seasonPercentAdjustment: number | null;
} {
  const base = Number(basePricePerDay) || 0;
  const hit = resolveSeasonAdjustment(seasons, stayStartDate);
  if (!hit) {
    return {
      amount: round2(base),
      seasonName: null,
      seasonPercentAdjustment: null,
    };
  }
  return {
    amount: applySeasonPercent(base, hit.percentAdjustment),
    seasonName: hit.name,
    seasonPercentAdjustment: hit.percentAdjustment,
  };
}

export function resolveTierRate(
  lengthFeet: number,
  nights: number,
  tiers: MarinaPricingTier[],
): { ratePerFootUsd: number; lengthTierLabel: string; durationTierLabel: string } | null {
  if (!Number.isFinite(lengthFeet) || lengthFeet <= 0 || nights < 1 || tiers.length === 0) {
    return null;
  }

  const lengthTier = tiers.find((t) => {
    const minOk = lengthFeet >= t.lengthMinFt;
    const maxOk = t.lengthMaxFt == null || lengthFeet <= t.lengthMaxFt;
    return minOk && maxOk;
  });
  if (!lengthTier) return null;

  const durationMatches = tiers.filter((t) => {
    const sameLengthBand =
      t.lengthMinFt === lengthTier.lengthMinFt &&
      (t.lengthMaxFt ?? null) === (lengthTier.lengthMaxFt ?? null);
    if (!sameLengthBand) return false;
    const minOk = nights >= t.durationMinDays;
    const maxOk = t.durationMaxDays == null || nights <= t.durationMaxDays;
    return minOk && maxOk;
  });

  const durationTier = durationMatches.sort(
    (a, b) => b.durationMinDays - a.durationMinDays,
  )[0];
  if (!durationTier) return null;

  const lengthLabel =
    lengthTier.lengthMaxFt != null && lengthTier.lengthMaxFt < 60
      ? "up_to_59ft"
      : "60ft_and_above";
  const durationLabel =
    durationTier.durationMaxDays === 30
      ? "1_30_days"
      : durationTier.durationMaxDays === 90
        ? "31_90_days"
        : "91_plus_days";

  return {
    ratePerFootUsd: durationTier.ratePerFootUsd,
    lengthTierLabel: lengthLabel,
    durationTierLabel: durationLabel,
  };
}

export function quoteBooking(input: BookingQuoteInput): BookingQuoteBreakdown {
  const {
    lengthFeet,
    nights,
    config,
    flatPricePerDay = 0,
    platformFeeRate = 0.1,
    couponDiscount = 0,
    stayStartDate = null,
  } = input;

  const taxRate = config.taxRate ?? 0;
  const taxLabel = config.taxLabel ?? null;
  const feeRate = config.waivePlatformFee ? 0 : platformFeeRate;
  const season = resolveSeasonAdjustment(config.seasons, stayStartDate);
  const seasonMeta = {
    seasonName: season?.name ?? null,
    seasonPercentAdjustment: season?.percentAdjustment ?? null,
  };

  if (config.pricingModel === "per_foot_tiered") {
    const tiers = config.tiers ?? [];
    const resolved = resolveTierRate(lengthFeet, nights, tiers);
    if (!resolved) {
      throw new Error("No pricing tier matches this boat length and stay duration");
    }

    const rate = season
      ? applySeasonPercent(resolved.ratePerFootUsd, season.percentAdjustment)
      : resolved.ratePerFootUsd;
    const nightlyPreTax = round2(lengthFeet * rate);
    const marinaSubtotal = round2(nightlyPreTax * nights);
    const taxAmount = round2(marinaSubtotal * taxRate);
    const serviceFee = round2(marinaSubtotal * feeRate);
    const discountAmount = round2(Math.max(0, couponDiscount));
    const totalAmount = round2(marinaSubtotal + taxAmount + serviceFee - discountAmount);
    const nightlyWithTax =
      nights > 0 ? round2((marinaSubtotal + taxAmount) / nights) : 0;

    return {
      pricingModel: "per_foot_tiered",
      lengthFeet,
      nights,
      ratePerFootUsd: rate,
      lengthTierLabel: resolved.lengthTierLabel,
      durationTierLabel: resolved.durationTierLabel,
      marinaSubtotal,
      pricePerDay: nightlyPreTax,
      taxLabel,
      taxRate: taxRate || null,
      taxAmount,
      serviceFee,
      discountAmount,
      totalAmount,
      nightlyWithTax,
      ...seasonMeta,
    };
  }

  const pricePerDay = season
    ? applySeasonPercent(flatPricePerDay, season.percentAdjustment)
    : flatPricePerDay;
  const marinaSubtotal = round2(pricePerDay * nights);
  const taxAmount = round2(marinaSubtotal * taxRate);
  const serviceFee = round2(marinaSubtotal * feeRate);
  const discountAmount = round2(Math.max(0, couponDiscount));
  const totalAmount = round2(marinaSubtotal + taxAmount + serviceFee - discountAmount);
  const nightlyWithTax =
    nights > 0 ? round2((marinaSubtotal + taxAmount) / nights) : 0;

  return {
    pricingModel: "flat_slip",
    lengthFeet,
    nights,
    ratePerFootUsd: null,
    lengthTierLabel: null,
    durationTierLabel: null,
    marinaSubtotal,
    pricePerDay,
    taxLabel,
    taxRate: taxRate || null,
    taxAmount,
    serviceFee,
    discountAmount,
    totalAmount,
    nightlyWithTax,
    ...seasonMeta,
  };
}

export function mapDbTierRow(row: {
  length_min_ft: number | string;
  length_max_ft: number | string | null;
  duration_min_days: number | string;
  duration_max_days: number | string | null;
  rate_per_foot_usd: number | string;
}): MarinaPricingTier {
  return {
    lengthMinFt: Number(row.length_min_ft),
    lengthMaxFt: row.length_max_ft == null ? null : Number(row.length_max_ft),
    durationMinDays: Number(row.duration_min_days),
    durationMaxDays:
      row.duration_max_days == null ? null : Number(row.duration_max_days),
    ratePerFootUsd: Number(row.rate_per_foot_usd),
  };
}

export function mapDbSeasonRow(row: {
  name: string;
  start_month: number | string;
  start_day: number | string;
  end_month: number | string;
  end_day: number | string;
  percent_adjustment: number | string;
  sort_order?: number | string | null;
}): MarinaSeasonRate {
  return {
    name: String(row.name || "").slice(0, 80),
    startMonth: Number(row.start_month),
    startDay: Number(row.start_day),
    endMonth: Number(row.end_month),
    endDay: Number(row.end_day),
    percentAdjustment: Number(row.percent_adjustment),
    sortOrder: row.sort_order == null ? 0 : Number(row.sort_order),
  };
}
