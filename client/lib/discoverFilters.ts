import type { MarinaSearchParams, MarinaSearchSort } from "@shared/api";

/**
 * Discover filters: one plain object that round-trips through the URL (back / refresh / share links)
 * and maps 1:1 to /api/marinas/search params. Lengths are always stored in meters (the API unit);
 * the ft/m toggle is display-only.
 */
export interface DiscoverFilters {
  /** Free text (marina name / description / city). Mutually exclusive with a picked place. */
  q: string;
  country: string;
  /** Search `state` value: 2-letter code for US/Canada, full name elsewhere. */
  state: string;
  city: string;
  checkIn: string;
  checkOut: string;
  minPrice: number;
  maxPrice: number;
  boatLengthM: number;
  draftM: number;
  amenities: string[];
  businessTypeId: string;
  seabedTypes: number[];
  mooringTypes: number[];
  pointTypes: number[];
  anchorageTypes: number[];
  protectionLevel: string;
  marinaFeatures: string[];
  bookableOnly: boolean;
  sort: MarinaSearchSort | "";
}

export const PRICE_MAX = 1000;
const SORTS: MarinaSearchSort[] = ["rating", "price_asc", "price_desc", "name"];

export const DEFAULT_DISCOVER_FILTERS: DiscoverFilters = {
  q: "",
  country: "",
  state: "",
  city: "",
  checkIn: "",
  checkOut: "",
  minPrice: 0,
  maxPrice: PRICE_MAX,
  boatLengthM: 0,
  draftM: 0,
  amenities: [],
  businessTypeId: "",
  seabedTypes: [],
  mooringTypes: [],
  pointTypes: [],
  anchorageTypes: [],
  protectionLevel: "",
  marinaFeatures: [],
  bookableOnly: false,
  sort: "",
};

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const list = (v: string | null) => (v ? v.split(",").map((s) => s.trim()).filter(Boolean) : []);
const ids = (v: string | null) => list(v).map(Number).filter((n) => Number.isInteger(n) && n > 0);
const num = (v: string | null, min: number, max: number, fallback: number) => {
  const n = Number(v);
  return v != null && v !== "" && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

/** URL → filters. Keeps the legacy links working (`searchTerm`, `checkIn`, `minBoatLength` in meters). */
export function parseDiscoverFilters(params: URLSearchParams): DiscoverFilters {
  const date = (k: string) => {
    const v = params.get(k) || "";
    return ISO_DATE.test(v) ? v : "";
  };
  let checkIn = date("checkIn");
  let checkOut = date("checkOut");
  if (checkIn && checkOut && checkOut <= checkIn) checkOut = "";
  if (!checkIn) checkOut = "";
  const sort = params.get("sort") as MarinaSearchSort | null;
  const minPrice = num(params.get("minPrice"), 0, PRICE_MAX, 0);
  const maxPrice = num(params.get("maxPrice"), 0, PRICE_MAX, PRICE_MAX);
  return {
    q: (params.get("searchTerm") || "").slice(0, 100),
    country: params.get("country") || "",
    state: params.get("state") || "",
    city: params.get("city") || "",
    checkIn,
    checkOut,
    minPrice: Math.min(minPrice, maxPrice),
    maxPrice: Math.max(minPrice, maxPrice),
    boatLengthM: num(params.get("minBoatLength"), 0, 200, 0),
    draftM: num(params.get("minDraft"), 0, 30, 0),
    amenities: list(params.get("amenities")),
    businessTypeId: /^\d+$/.test(params.get("businessTypeId") || "") ? (params.get("businessTypeId") as string) : "",
    seabedTypes: ids(params.get("seabedTypes")),
    mooringTypes: ids(params.get("mooringTypes")),
    pointTypes: ids(params.get("pointTypes")),
    anchorageTypes: ids(params.get("anchorageTypes")),
    protectionLevel: params.get("protectionLevel") || "",
    marinaFeatures: list(params.get("marinaFeatures")),
    bookableOnly: /^(1|true)$/.test(params.get("bookableOnly") || ""),
    sort: sort && SORTS.includes(sort) ? sort : "",
  };
}

/** Filters → URL (only non-default values, so a clean Discover keeps a clean URL). */
export function serializeDiscoverFilters(f: DiscoverFilters): URLSearchParams {
  const p = new URLSearchParams();
  const set = (k: string, v: string | number | boolean | undefined) => {
    if (v === undefined || v === "" || v === false) return;
    p.set(k, v === true ? "1" : String(v));
  };
  const api = toMarinaSearchParams(f);
  set("searchTerm", api.searchTerm);
  set("country", api.country);
  set("state", api.state);
  set("city", api.city);
  set("checkIn", api.checkIn);
  set("checkOut", api.checkOut);
  set("minPrice", api.minPrice);
  set("maxPrice", api.maxPrice);
  set("minBoatLength", api.minBoatLength);
  set("minDraft", api.minDraft);
  set("amenities", api.amenities?.join(","));
  set("businessTypeId", api.businessTypeId);
  set("seabedTypes", api.seabedTypes?.join(","));
  set("mooringTypes", api.mooringTypes?.join(","));
  set("pointTypes", api.pointTypes?.join(","));
  set("anchorageTypes", api.anchorageTypes?.join(","));
  set("protectionLevel", api.protectionLevel);
  set("marinaFeatures", api.marinaFeatures?.join(","));
  set("bookableOnly", api.bookableOnly);
  set("sort", api.sort);
  return p;
}

const nonEmpty = <T,>(v: T[]) => (v.length > 0 ? v : undefined);

/** Filters → /api/marinas/search params (undefined = not sent). */
export function toMarinaSearchParams(f: DiscoverFilters): MarinaSearchParams {
  return {
    searchTerm: f.q.trim() || undefined,
    country: f.country || undefined,
    state: f.state || undefined,
    city: f.city || undefined,
    // The API only checks availability with both dates: a lone check-in is kept in the UI, not sent.
    checkIn: f.checkIn && f.checkOut ? f.checkIn : undefined,
    checkOut: f.checkIn && f.checkOut ? f.checkOut : undefined,
    minPrice: f.minPrice > 0 ? f.minPrice : undefined,
    maxPrice: f.maxPrice < PRICE_MAX ? f.maxPrice : undefined,
    minBoatLength: f.boatLengthM > 0 ? f.boatLengthM : undefined,
    minDraft: f.draftM > 0 ? f.draftM : undefined,
    amenities: nonEmpty(f.amenities),
    businessTypeId: f.businessTypeId ? Number(f.businessTypeId) : undefined,
    seabedTypes: nonEmpty(f.seabedTypes),
    mooringTypes: nonEmpty(f.mooringTypes),
    pointTypes: nonEmpty(f.pointTypes),
    anchorageTypes: nonEmpty(f.anchorageTypes),
    protectionLevel: f.protectionLevel || undefined,
    marinaFeatures: nonEmpty(f.marinaFeatures),
    bookableOnly: f.bookableOnly || undefined,
    sort: f.sort || undefined,
    limit: 20,
    offset: 0,
  };
}

/** How many filters narrow the results (sort is not a filter; a place counts once). */
export function countActiveFilters(f: DiscoverFilters): number {
  return [
    !!(f.q.trim() || f.country || f.state || f.city),
    !!f.checkIn,
    f.minPrice > 0 || f.maxPrice < PRICE_MAX,
    f.boatLengthM > 0,
    f.draftM > 0,
    !!f.businessTypeId,
    !!f.protectionLevel,
    f.bookableOnly,
  ].filter(Boolean).length +
    f.amenities.length +
    f.seabedTypes.length +
    f.mooringTypes.length +
    f.pointTypes.length +
    f.anchorageTypes.length +
    f.marinaFeatures.length;
}

export const toggleInList = <T,>(items: T[], item: T): T[] =>
  items.includes(item) ? items.filter((i) => i !== item) : [...items, item];

/** Boat sizes: meters are the API unit, feet are display-only. */
export type LengthUnit = "ft" | "m";
export const FT_PER_M = 3.28084;
export const metersToUnit = (m: number, unit: LengthUnit) =>
  unit === "ft" ? Math.round(m * FT_PER_M) : Math.round(m * 2) / 2;
export const unitToMeters = (v: number, unit: LengthUnit) =>
  unit === "ft" ? Math.round((v / FT_PER_M) * 100) / 100 : v;

/** Local calendar day as yyyy-mm-dd (toISOString would shift it across time zones). */
export function toIsoDay(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function fromIsoDay(s: string): Date | undefined {
  if (!ISO_DATE.test(s)) return undefined;
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}
