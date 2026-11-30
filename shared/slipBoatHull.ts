/**
 * Slip Studio boat overlays — pure geometry for drawing top-down vessel
 * silhouettes inside berth polygons on the geo map. Coordinates are GeoJSON
 * [lng, lat]; all shapes are built in a local metric frame around the berth
 * centroid and projected back, so they scale naturally with map zoom.
 */
import { closeRing, type LngLat } from "./slipLayoutGeo";
import type { SlipStudioOpsItem } from "./slipStudio";

export type BoatHullKind = "motor" | "sail" | "catamaran";

/** Visual berth status on the map (superset of API occupancy). */
export type BerthMapStatus =
  | "available"
  | "booked"
  | "arriving"
  | "departing"
  | "sublettable"
  | "blocked"
  | "inactive";

export type BerthAxis = {
  center: { lat: number; lng: number };
  /** Compass bearing (0 = north) of the berth's long axis. */
  headingDeg: number;
  lengthMeters: number;
  widthMeters: number;
};

export type BoatHullParts = {
  /** Outer hull outline(s): one for monohulls, two for catamarans. */
  hulls: LngLat[][];
  /** Deck structures: cabin, cockpit or catamaran bridge deck. */
  decks: LngLat[][];
  /** Small accent shapes, e.g. a sailboat mast step. */
  accents: LngLat[][];
  lengthMeters: number;
  beamMeters: number;
};

const M_PER_DEG_LAT = 111_320;

function mPerDegLng(lat: number): number {
  return M_PER_DEG_LAT * Math.cos((lat * Math.PI) / 180);
}

function toLocal(
  [lng, lat]: LngLat,
  center: { lat: number; lng: number },
): [number, number] {
  return [
    (lng - center.lng) * mPerDegLng(center.lat),
    (lat - center.lat) * M_PER_DEG_LAT,
  ];
}

function fromLocal(
  [east, north]: [number, number],
  center: { lat: number; lng: number },
): LngLat {
  return [
    center.lng + east / mPerDegLng(center.lat),
    center.lat + north / M_PER_DEG_LAT,
  ];
}

/** Map a boat_types.slug (or free text) to a hull silhouette family. */
export function hullKindFromBoatType(
  slug: string | null | undefined,
): BoatHullKind {
  const value = String(slug || "").toLowerCase();
  if (value.includes("catamaran") || value.includes("multihull")) {
    return "catamaran";
  }
  if (value.includes("sail")) return "sail";
  return "motor";
}

/**
 * Long axis, centre and extents of a berth polygon (principal-axis fit), so
 * hand-drawn polygons get a sensible boat orientation too.
 */
export function berthAxisFromRing(ring: LngLat[]): BerthAxis | null {
  const open = ring.length > 1 ? closeRing(ring).slice(0, -1) : ring;
  if (open.length < 3) return null;
  const center = {
    lng: open.reduce((s, p) => s + p[0], 0) / open.length,
    lat: open.reduce((s, p) => s + p[1], 0) / open.length,
  };
  const pts = open.map((p) => toLocal(p, center));
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (const [x, y] of pts) {
    sxx += x * x;
    syy += y * y;
    sxy += x * y;
  }
  // Angle (from +east, CCW) of the principal axis.
  const theta = 0.5 * Math.atan2(2 * sxy, sxx - syy);
  const ux = Math.cos(theta);
  const uy = Math.sin(theta);
  let minA = Infinity;
  let maxA = -Infinity;
  let minC = Infinity;
  let maxC = -Infinity;
  for (const [x, y] of pts) {
    const along = x * ux + y * uy;
    const across = -x * uy + y * ux;
    minA = Math.min(minA, along);
    maxA = Math.max(maxA, along);
    minC = Math.min(minC, across);
    maxC = Math.max(maxC, across);
  }
  // Re-centre on the bounding box (vertex mean is biased for irregular rings).
  const midA = (minA + maxA) / 2;
  const midC = (minC + maxC) / 2;
  const boxCenter = fromLocal(
    [midA * ux - midC * uy, midA * uy + midC * ux],
    center,
  );
  const headingDeg = (((90 - (theta * 180) / Math.PI) % 360) + 360) % 360;
  return {
    center: { lng: boxCenter[0], lat: boxCenter[1] },
    headingDeg,
    lengthMeters: maxA - minA,
    widthMeters: maxC - minC,
  };
}

/** Ray-casting point-in-polygon on [lng, lat] rings. */
export function pointInRing(point: LngLat, ring: LngLat[]): boolean {
  const [x, y] = point;
  let inside = false;
  const open = ring.length > 1 ? closeRing(ring).slice(0, -1) : ring;
  for (let i = 0, j = open.length - 1; i < open.length; j = i, i += 1) {
    const [xi, yi] = open[i];
    const [xj, yj] = open[j];
    const intersects =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi || 1e-12) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

/** Half-beam profile from stern (t=0) to bow (t=1), as a fraction of beam/2. */
function hullHalfWidth(t: number, kind: BoatHullKind): number {
  const shoulder = kind === "sail" ? 0.45 : 0.55;
  if (t <= shoulder) {
    const sternWidth = kind === "sail" ? 0.7 : 0.86;
    return (
      sternWidth + (1 - sternWidth) * Math.sin((t / shoulder) * (Math.PI / 2))
    );
  }
  const k = (t - shoulder) / (1 - shoulder);
  return Math.pow(Math.cos(k * (Math.PI / 2)), kind === "sail" ? 0.9 : 0.7);
}

/** Outline in local (along, across) metres, bow at +length/2. */
function hullOutline(
  length: number,
  beam: number,
  kind: BoatHullKind,
  steps = 14,
): Array<[number, number]> {
  const starboard: Array<[number, number]> = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    starboard.push([
      -length / 2 + t * length,
      (hullHalfWidth(t, kind) * beam) / 2,
    ]);
  }
  const port = starboard
    .slice(0, -1)
    .reverse()
    .map(([a, c]) => [a, -c] as [number, number]);
  return [...starboard, ...port];
}

function ellipse(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  steps = 10,
): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let i = 0; i < steps; i += 1) {
    const a = (i / steps) * Math.PI * 2;
    out.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
  }
  return out;
}

function roundedRect(
  a0: number,
  a1: number,
  halfWidth: number,
): Array<[number, number]> {
  const r = Math.min(halfWidth * 0.5, (a1 - a0) * 0.2);
  return [
    [a0 + r, -halfWidth],
    [a1 - r, -halfWidth],
    [a1, -halfWidth + r],
    [a1, halfWidth - r],
    [a1 - r, halfWidth],
    [a0 + r, halfWidth],
    [a0, halfWidth - r],
    [a0, -halfWidth + r],
  ];
}

/**
 * Boat size that fits the berth: real LOA/beam when known, otherwise a
 * proportional default, always clamped inside the berth footprint.
 */
export function fitBoatToBerth(
  axis: BerthAxis,
  boat: { lengthMeters?: number | null; beamMeters?: number | null },
  kind: BoatHullKind,
): { lengthMeters: number; beamMeters: number } {
  const maxLength = axis.lengthMeters * 0.92;
  const maxBeam = axis.widthMeters * 0.86;
  const rawLength =
    boat.lengthMeters && boat.lengthMeters > 0
      ? boat.lengthMeters
      : axis.lengthMeters * 0.82;
  const lengthMeters = Math.max(Math.min(rawLength, maxLength), 0.5);
  const defaultRatio =
    kind === "catamaran" ? 0.55 : kind === "sail" ? 0.3 : 0.33;
  const rawBeam =
    boat.beamMeters && boat.beamMeters > 0
      ? boat.beamMeters
      : lengthMeters * defaultRatio;
  const beamMeters = Math.max(Math.min(rawBeam, maxBeam), 0.3);
  return { lengthMeters, beamMeters };
}

/**
 * Build the hull, deck and accent rings for a boat moored in a berth.
 * `bowForward` flips the bow toward the berth heading (true) or away.
 */
export function buildBoatHull(
  axis: BerthAxis,
  boat: { lengthMeters?: number | null; beamMeters?: number | null },
  kind: BoatHullKind,
  bowForward = true,
): BoatHullParts {
  const { lengthMeters: L, beamMeters: B } = fitBoatToBerth(axis, boat, kind);
  const headingRad =
    ((axis.headingDeg + (bowForward ? 0 : 180)) * Math.PI) / 180;
  // Unit vectors (east, north) for the bow direction and starboard side.
  const fwd: [number, number] = [Math.sin(headingRad), Math.cos(headingRad)];
  const stbd: [number, number] = [fwd[1], -fwd[0]];
  const project = (shape: Array<[number, number]>): LngLat[] =>
    closeRing(
      shape.map(([along, across]) =>
        fromLocal(
          [
            along * fwd[0] + across * stbd[0],
            along * fwd[1] + across * stbd[1],
          ],
          axis.center,
        ),
      ),
    );

  if (kind === "catamaran") {
    const hullBeam = B * 0.26;
    const offset = B / 2 - hullBeam / 2;
    const single = hullOutline(L, hullBeam, "sail");
    const hulls = [
      single.map(([a, c]) => [a, c + offset] as [number, number]),
      single.map(([a, c]) => [a, c - offset] as [number, number]),
    ];
    const bridge = roundedRect(-L * 0.42, L * 0.18, offset);
    const cabin = roundedRect(-L * 0.28, L * 0.08, offset * 0.62);
    return {
      hulls: hulls.map(project),
      decks: [project(bridge), project(cabin)],
      accents: [project(ellipse(L * 0.12, 0, B * 0.05, B * 0.05, 8))],
      lengthMeters: L,
      beamMeters: B,
    };
  }

  const hull = hullOutline(L, B, kind);
  if (kind === "sail") {
    const cockpit = roundedRect(-L * 0.46, -L * 0.18, B * 0.26);
    const coachroof = roundedRect(-L * 0.14, L * 0.16, B * 0.22);
    return {
      hulls: [project(hull)],
      decks: [project(cockpit), project(coachroof)],
      accents: [project(ellipse(L * 0.2, 0, B * 0.07, B * 0.07, 8))],
      lengthMeters: L,
      beamMeters: B,
    };
  }

  const superstructure = hullOutline(L * 0.5, B * 0.68, "motor").map(
    ([a, c]) => [a - L * 0.04, c] as [number, number],
  );
  const swimPlatform = roundedRect(-L * 0.5, -L * 0.44, B * 0.36);
  return {
    hulls: [project(hull)],
    decks: [project(superstructure), project(swimPlatform)],
    accents: [project(roundedRect(L * 0.02, L * 0.12, B * 0.2))],
    lengthMeters: L,
    beamMeters: B,
  };
}

function addDaysIso(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Map status for a berth on a given day. Arriving = check-in today;
 * departing = tonight is the last night (check-out tomorrow).
 */
export function berthMapStatus(
  ops: Pick<SlipStudioOpsItem, "occupancy" | "booking" | "sublettable"> | null | undefined,
  date: string,
  fallback: BerthMapStatus = "available",
): BerthMapStatus {
  if (!ops) return fallback;
  if (ops.occupancy !== "booked" || !ops.booking) return ops.occupancy;
  if (ops.sublettable) return "sublettable";
  if (ops.booking.checkInDate === date) return "arriving";
  if (ops.booking.checkOutDate === addDaysIso(date, 1)) return "departing";
  return "booked";
}

export type BoatFitResult = "fit" | "tight" | "nofit" | "unknown";

/** Whether a boat physically fits a berth (length + beam, 5% "tight" band). */
export function boatFitsBerth(
  boat: { lengthMeters?: number | null; beamMeters?: number | null },
  berth: { lengthMeters?: number | null; widthMeters?: number | null },
): BoatFitResult {
  const bl = Number(boat.lengthMeters) || 0;
  const sl = Number(berth.lengthMeters) || 0;
  if (!bl || !sl) return "unknown";
  const bb = Number(boat.beamMeters) || 0;
  const sw = Number(berth.widthMeters) || 0;
  if (bl > sl || (bb && sw && bb > sw)) return "nofit";
  if (bl > sl * 0.95 || (bb && sw && bb > sw * 0.95)) return "tight";
  return "fit";
}

/**
 * Pick which end of the berth the bow points to. Stern-to the nearest
 * pontoon (Med mooring) when one is known; otherwise follow the berth's
 * saved heading so orientation is stable between redraws.
 */
export function resolveBowForward(
  axis: BerthAxis,
  opts: {
    preferHeadingDeg?: number | null;
    sternToward?: { lat: number; lng: number } | null;
  } = {},
): boolean {
  const rad = (axis.headingDeg * Math.PI) / 180;
  const fwd: [number, number] = [Math.sin(rad), Math.cos(rad)];
  if (opts.sternToward) {
    const [east, north] = toLocal(
      [opts.sternToward.lng, opts.sternToward.lat],
      axis.center,
    );
    const dot = east * fwd[0] + north * fwd[1];
    if (Math.abs(dot) > 1e-6) return dot < 0;
  }
  const prefer = Number(opts.preferHeadingDeg);
  if (Number.isFinite(prefer)) {
    const diff = ((axis.headingDeg - prefer) * Math.PI) / 180;
    return Math.cos(diff) >= 0;
  }
  return true;
}
