/**
 * Slip Studio geo overlay (layout schema v4).
 * Coordinates are GeoJSON [lng, lat]. Client + tests import this module;
 * the API duplicates a small validator inline (no shared runtime in serverless).
 */

export type SlipBerthType = "fixed" | "floating" | "mooring";

export type SlipStudioBasemapId = "streets" | "satellite";

export type LngLat = [number, number];

export type SlipGeoFeatureKind = "rect" | "polygon";

export type SlipGeoMapState = {
  lat: number;
  lng: number;
  zoom: number;
  basemap: SlipStudioBasemapId;
};

export type SlipGeoFeature = {
  slipId: number;
  kind: SlipGeoFeatureKind;
  /** Closed ring, GeoJSON order [lng, lat]. */
  coordinates: LngLat[];
  headingDeg?: number;
  lengthMeters?: number;
  widthMeters?: number;
};

export const SLIP_LAYOUT_SCHEMA_V4 = 4;

const EARTH_M = 6378137;
const MIN_RING = 4; // triangle + close, or rect + close

export function isSlipBerthType(value: unknown): value is SlipBerthType {
  return value === "fixed" || value === "floating" || value === "mooring";
}

export function closeRing(ring: LngLat[]): LngLat[] {
  if (ring.length === 0) return ring;
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first[0] === last[0] && first[1] === last[1]) return ring;
  return [...ring, [first[0], first[1]]];
}

export function destinationLngLat(
  lat: number,
  lng: number,
  meters: number,
  bearingDeg: number,
): LngLat {
  const d = meters / EARTH_M;
  const brng = (bearingDeg * Math.PI) / 180;
  const lat1 = (lat * Math.PI) / 180;
  const lng1 = (lng * Math.PI) / 180;
  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(d) +
      Math.cos(lat1) * Math.sin(d) * Math.cos(brng),
  );
  const lng2 =
    lng1 +
    Math.atan2(
      Math.sin(brng) * Math.sin(d) * Math.cos(lat1),
      Math.cos(d) - Math.sin(lat1) * Math.sin(lat2),
    );
  return [((lng2 * 180) / Math.PI + 540) % 360 - 180, (lat2 * 180) / Math.PI];
}

export function rectRingFromCenter(opts: {
  lat: number;
  lng: number;
  lengthMeters: number;
  widthMeters: number;
  headingDeg?: number;
}): LngLat[] {
  const heading = opts.headingDeg ?? 0;
  const halfL = Math.max(opts.lengthMeters, 1) / 2;
  const halfW = Math.max(opts.widthMeters, 1) / 2;
  const corners: Array<[number, number]> = [
    [-halfL, -halfW],
    [halfL, -halfW],
    [halfL, halfW],
    [-halfL, halfW],
  ];
  const ring: LngLat[] = corners.map(([along, across]) => {
    const a = destinationLngLat(opts.lat, opts.lng, Math.abs(along), along >= 0 ? heading : heading + 180);
    return destinationLngLat(a[1], a[0], Math.abs(across), across >= 0 ? heading + 90 : heading - 90);
  });
  return closeRing(ring);
}

export function rotateRing(
  ring: LngLat[],
  pivotLat: number,
  pivotLng: number,
  deltaDeg: number,
): LngLat[] {
  const open = ring.length > 1 ? ring.slice(0, -1) : ring;
  const rotated = open.map(([lng, lat]) => {
    const dx = (lng - pivotLng) * Math.cos((pivotLat * Math.PI) / 180);
    const dy = lat - pivotLat;
    const rad = (deltaDeg * Math.PI) / 180;
    const rx = dx * Math.cos(rad) - dy * Math.sin(rad);
    const ry = dx * Math.sin(rad) + dy * Math.cos(rad);
    const nextLng = pivotLng + rx / Math.cos((pivotLat * Math.PI) / 180);
    return [nextLng, pivotLat + ry] as LngLat;
  });
  return closeRing(rotated);
}

export function ringCentroid(ring: LngLat[]): { lat: number; lng: number } {
  const open = ring.length > 1 ? ring.slice(0, -1) : ring;
  if (open.length === 0) return { lat: 0, lng: 0 };
  const sum = open.reduce(
    (acc, [lng, lat]) => ({ lat: acc.lat + lat, lng: acc.lng + lng }),
    { lat: 0, lng: 0 },
  );
  return { lat: sum.lat / open.length, lng: sum.lng / open.length };
}

/** Translate every vertex by meters east / north (approx local tangent plane). */
export function translateRing(
  ring: LngLat[],
  metersEast: number,
  metersNorth: number,
): LngLat[] {
  const open = ring.length > 1 ? ring.slice(0, -1) : ring;
  if (open.length === 0) return ring;
  const moved = open.map(([lng, lat]) => {
    const east = destinationLngLat(lat, lng, Math.abs(metersEast), metersEast >= 0 ? 90 : 270);
    return destinationLngLat(
      east[1],
      east[0],
      Math.abs(metersNorth),
      metersNorth >= 0 ? 0 : 180,
    );
  });
  return closeRing(moved);
}

/** Shift every vertex by the same lng/lat delta (map drag). */
export function translateRingByLngLat(
  ring: LngLat[],
  deltaLng: number,
  deltaLat: number,
): LngLat[] {
  const open = ring.length > 1 ? ring.slice(0, -1) : ring;
  if (open.length === 0) return ring;
  return closeRing(open.map(([lng, lat]) => [lng + deltaLng, lat + deltaLat]));
}

/** Haversine distance in meters between two lng/lat points. */
export function distanceMeters(
  a: LngLat,
  b: LngLat,
): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b[1] - a[1]);
  const dLng = toRad(b[0] - a[0]);
  const lat1 = toRad(a[1]);
  const lat2 = toRad(b[1]);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Snap a point to the nearest ring vertex within maxDistanceMeters, else return point.
 * Ignores vertices belonging to skipSlipId when provided.
 */
export function snapLngLatToVertices(
  point: LngLat,
  features: SlipGeoFeature[],
  opts?: { maxDistanceMeters?: number; skipSlipId?: number },
): LngLat {
  const max = opts?.maxDistanceMeters ?? 2.5;
  let best: LngLat | null = null;
  let bestDist = max;
  for (const feature of features) {
    if (opts?.skipSlipId != null && feature.slipId === opts.skipSlipId) continue;
    const open =
      feature.coordinates.length > 1
        ? feature.coordinates.slice(0, -1)
        : feature.coordinates;
    for (const vertex of open) {
      const d = distanceMeters(point, vertex);
      if (d <= bestDist) {
        bestDist = d;
        best = vertex;
      }
    }
  }
  return best ? ([best[0], best[1]] as LngLat) : point;
}

/** Offset a feature ring by meters for duplicate / nudge. */
export function offsetSlipGeoFeature(
  feature: SlipGeoFeature,
  metersEast: number,
  metersNorth: number,
): SlipGeoFeature {
  return {
    ...feature,
    coordinates: translateRing(feature.coordinates, metersEast, metersNorth),
  };
}

/** Replace a single vertex (open index) and re-close the ring. */
export function setRingVertex(
  ring: LngLat[],
  openIndex: number,
  next: LngLat,
): LngLat[] {
  const open = ring.length > 1 ? ring.slice(0, -1) : [...ring];
  if (openIndex < 0 || openIndex >= open.length) return closeRing(open);
  open[openIndex] = [next[0], next[1]];
  return closeRing(open);
}

export function isValidLngLat(pair: unknown): pair is LngLat {
  if (!Array.isArray(pair) || pair.length < 2) return false;
  const lng = Number(pair[0]);
  const lat = Number(pair[1]);
  return Number.isFinite(lng) && Number.isFinite(lat) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

export function isValidRing(ring: unknown): ring is LngLat[] {
  if (!Array.isArray(ring) || ring.length < MIN_RING) return false;
  if (!ring.every(isValidLngLat)) return false;
  const first = ring[0];
  const last = ring[ring.length - 1];
  return first[0] === last[0] && first[1] === last[1];
}

export function parseSlipGeoMapState(
  input: unknown,
  fallback: SlipGeoMapState,
): SlipGeoMapState {
  if (!input || typeof input !== "object" || Array.isArray(input)) return fallback;
  const rec = input as Record<string, unknown>;
  const lat = Number(rec.lat);
  const lng = Number(rec.lng);
  const zoom = Number(rec.zoom);
  const basemap: SlipStudioBasemapId =
    rec.basemap === "satellite" ? "satellite" : "streets";
  return {
    lat: Number.isFinite(lat) ? lat : fallback.lat,
    lng: Number.isFinite(lng) ? lng : fallback.lng,
    zoom: Number.isFinite(zoom) ? Math.min(22, Math.max(3, zoom)) : fallback.zoom,
    basemap,
  };
}

export function parseSlipGeoFeatures(input: unknown): SlipGeoFeature[] {
  if (!Array.isArray(input)) return [];
  const out: SlipGeoFeature[] = [];
  for (const raw of input) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const rec = raw as Record<string, unknown>;
    const slipId = Number(rec.slipId);
    const kind: SlipGeoFeatureKind = rec.kind === "polygon" ? "polygon" : "rect";
    const coordsRaw = rec.coordinates;
    if (!Number.isFinite(slipId) || slipId <= 0 || !isValidRing(coordsRaw)) continue;
    const feature: SlipGeoFeature = {
      slipId: Math.trunc(slipId),
      kind,
      coordinates: closeRing(coordsRaw as LngLat[]),
    };
    const heading = Number(rec.headingDeg);
    if (Number.isFinite(heading)) feature.headingDeg = heading;
    const lengthM = Number(rec.lengthMeters);
    if (Number.isFinite(lengthM) && lengthM > 0) feature.lengthMeters = lengthM;
    const widthM = Number(rec.widthMeters);
    if (Number.isFinite(widthM) && widthM > 0) feature.widthMeters = widthM;
    out.push(feature);
  }
  return out;
}

export function defaultSlipGeoMapState(marina: {
  latitude?: number | null;
  longitude?: number | null;
}): SlipGeoMapState {
  const lat = Number(marina.latitude);
  const lng = Number(marina.longitude);
  return {
    lat: Number.isFinite(lat) ? lat : 23.24,
    lng: Number.isFinite(lng) ? lng : -106.41,
    zoom: 18,
    basemap: "streets",
  };
}

/** Drop geo features whose slip no longer exists (delete / marina switch). */
export function pruneOrphanGeoFeatures(
  features: SlipGeoFeature[],
  slipIds: Iterable<number>,
): SlipGeoFeature[] {
  const allowed = new Set(
    [...slipIds].filter((id) => Number.isFinite(id) && id > 0),
  );
  return features.filter((f) => allowed.has(f.slipId));
}

/** True when two rings share the same closed vertex sequence (lng/lat). */
export function ringsEqual(a: LngLat[], b: LngLat[], epsilon = 1e-9): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (
      Math.abs(a[i][0] - b[i][0]) > epsilon ||
      Math.abs(a[i][1] - b[i][1]) > epsilon
    ) {
      return false;
    }
  }
  return true;
}

/* ── Marina infrastructure overlays (layout keys `markers` + `pontoons`) ── */

export type SlipGeoMarkerKind =
  | "pedestal"
  | "water"
  | "fuel"
  | "pumpout"
  | "office";

export const SLIP_GEO_MARKER_KINDS: SlipGeoMarkerKind[] = [
  "pedestal",
  "water",
  "fuel",
  "pumpout",
  "office",
];

/** Point feature: utility pedestal, fuel dock, pump-out, office… */
export type SlipGeoMarker = {
  id: string;
  kind: SlipGeoMarkerKind;
  lng: number;
  lat: number;
  label?: string;
};

/** Walkway / pontoon / finger polygon, drawn beneath berths. */
export type SlipGeoPontoon = {
  id: string;
  coordinates: LngLat[];
  name?: string;
};

const MAX_GEO_EXTRAS = 500;

function cleanLabel(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim().slice(0, 80);
  return trimmed || undefined;
}

function cleanId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim().slice(0, 64);
  return trimmed || null;
}

export function isSlipGeoMarkerKind(value: unknown): value is SlipGeoMarkerKind {
  return SLIP_GEO_MARKER_KINDS.includes(value as SlipGeoMarkerKind);
}

export function parseSlipGeoMarkers(input: unknown): SlipGeoMarker[] {
  if (!Array.isArray(input)) return [];
  const out: SlipGeoMarker[] = [];
  for (const raw of input.slice(0, MAX_GEO_EXTRAS)) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const rec = raw as Record<string, unknown>;
    const id = cleanId(rec.id);
    if (!id || !isSlipGeoMarkerKind(rec.kind)) continue;
    if (!isValidLngLat([rec.lng, rec.lat])) continue;
    const marker: SlipGeoMarker = {
      id,
      kind: rec.kind,
      lng: Number(rec.lng),
      lat: Number(rec.lat),
    };
    const label = cleanLabel(rec.label);
    if (label) marker.label = label;
    out.push(marker);
  }
  return out;
}

export function parseSlipGeoPontoons(input: unknown): SlipGeoPontoon[] {
  if (!Array.isArray(input)) return [];
  const out: SlipGeoPontoon[] = [];
  for (const raw of input.slice(0, MAX_GEO_EXTRAS)) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const rec = raw as Record<string, unknown>;
    const id = cleanId(rec.id);
    if (!id || !Array.isArray(rec.coordinates)) continue;
    const ring = closeRing(rec.coordinates as LngLat[]);
    if (!isValidRing(ring)) continue;
    const pontoon: SlipGeoPontoon = { id, coordinates: ring };
    const name = cleanLabel(rec.name);
    if (name) pontoon.name = name;
    out.push(pontoon);
  }
  return out;
}

export function newSlipGeoExtraId(prefix: "mk" | "pt"): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}
