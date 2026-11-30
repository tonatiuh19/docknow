/**
 * Slip Studio berth planner — find-room / fit helpers.
 * Client + tests import this module; API duplicates inline (no shared runtime).
 */

export type SlipPlannerStatus =
  | "open_fit"
  | "open_tight"
  | "open_nofit"
  | "booked"
  | "blocked"
  | "inactive";

export type SlipPlannerFit = "fit" | "tight" | "nofit" | "unknown";

const FEET_PER_METER = 1 / 0.3048;
const TIGHT_RATIO = 0.95; // boat uses ≥95% of berth → tight

export function metersToFeetLoose(meters: number | null | undefined): number | null {
  const m = Number(meters);
  if (!Number.isFinite(m) || m <= 0) return null;
  return Math.round((m * FEET_PER_METER) * 10) / 10;
}

export function classifyBoatFit(opts: {
  slipLengthMeters: number | null | undefined;
  slipWidthMeters: number | null | undefined;
  boatLengthFeet: number | null | undefined;
  boatBeamFeet: number | null | undefined;
}): SlipPlannerFit {
  const boatL = Number(opts.boatLengthFeet);
  const boatB = Number(opts.boatBeamFeet);
  const hasBoat =
    (Number.isFinite(boatL) && boatL > 0) ||
    (Number.isFinite(boatB) && boatB > 0);
  if (!hasBoat) return "unknown";

  const slipL = metersToFeetLoose(opts.slipLengthMeters);
  const slipW = metersToFeetLoose(opts.slipWidthMeters);

  let lengthOk: boolean | null = null;
  let beamOk: boolean | null = null;
  let lengthTight = false;
  let beamTight = false;

  if (Number.isFinite(boatL) && boatL > 0) {
    if (slipL == null) {
      lengthOk = null;
    } else if (boatL > slipL) {
      lengthOk = false;
    } else {
      lengthOk = true;
      lengthTight = boatL / slipL >= TIGHT_RATIO;
    }
  }

  if (Number.isFinite(boatB) && boatB > 0) {
    if (slipW == null) {
      beamOk = null;
    } else if (boatB > slipW) {
      beamOk = false;
    } else {
      beamOk = true;
      beamTight = boatB / slipW >= TIGHT_RATIO;
    }
  }

  if (lengthOk === false || beamOk === false) return "nofit";
  if (lengthOk === null && beamOk === null) return "unknown";
  if (lengthTight || beamTight) return "tight";
  return "fit";
}

export function classifyPlannerStatus(opts: {
  isAvailable: boolean;
  isReserved: boolean;
  availableInRange: boolean;
  blockedInRange: boolean;
  fit: SlipPlannerFit;
}): SlipPlannerStatus {
  if (!opts.isAvailable) return "inactive";
  if (opts.blockedInRange) return "blocked";
  if (!opts.availableInRange || opts.isReserved) return "booked";
  if (opts.fit === "nofit") return "open_nofit";
  if (opts.fit === "tight") return "open_tight";
  if (opts.fit === "fit") return "open_fit";
  return "open_fit"; // unknown boat dims → treat as open
}

/** Relative bar width for tetris lane (clamp 12–100%). */
export function plannerBarPercent(
  lengthMeters: number | null | undefined,
  maxLengthMeters: number,
): number {
  const len = Number(lengthMeters) || 0;
  const max = Math.max(Number(maxLengthMeters) || 1, 1);
  const pct = (len / max) * 100;
  return Math.min(100, Math.max(12, Math.round(pct)));
}

export function plannerStatusSortKey(status: SlipPlannerStatus): number {
  switch (status) {
    case "open_fit":
      return 0;
    case "open_tight":
      return 1;
    case "open_nofit":
      return 2;
    case "booked":
      return 3;
    case "blocked":
      return 4;
    case "inactive":
      return 5;
    default:
      return 9;
  }
}
