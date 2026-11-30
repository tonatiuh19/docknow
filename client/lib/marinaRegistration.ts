/**
 * Marina onboarding (`/become-a-member`) — pure UI→API payload helpers.
 * Catalog IDs must stay aligned with `database/schema.sql` seed rows.
 */
import type { MarinaRegistrationRequest } from "@shared/api";

/** Matches `marina_business_types` seeds (1–5 incl. Harbor). */
export const ONBOARDING_BUSINESS_TYPE_IDS = [1, 2, 3, 4, 5] as const;

/** Matches `amenity_types` seeds (1–10). */
export const ONBOARDING_AMENITY_IDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

/** Matches `seabed_types` seeds (1–8). */
export const ONBOARDING_SEABED_TYPE_IDS = [1, 2, 3, 4, 5, 6, 7, 8] as const;

/** Form strings as stored in Redux (BecomeHost / hostOnboardingSlice). */
export type MarinaOnboardingFormLike = {
  business_type_id: number;
  name: string;
  description: string;
  price_per_day: string;
  address: string;
  city: string;
  state: string;
  country: string;
  postal_code: string;
  latitude: string;
  longitude: string;
  total_slips: string;
  max_boat_length_meters: string;
  max_boat_draft_meters: string;
  has_fuel_dock: boolean;
  has_pump_out: boolean;
  has_haul_out: boolean;
  has_boat_ramp: boolean;
  has_dry_storage: boolean;
  has_live_aboard: boolean;
  accepts_transients: boolean;
  accepts_megayachts: boolean;
  amenity_ids: number[];
  seabed_type_id: number;
  seabed_depth_meters: string;
  seabed_description: string;
  seabed_notes: string;
  cover_image_url: string;
  gallery_image_urls: string[];
  temp_upload_id: string;
  contact_name: string;
  contact_email: string;
  contact_phone: string;
  website_url: string;
  host_name: string;
  host_email: string;
  host_phone: string;
  company_name: string;
};

export type MarinaRegistrationBuildOpts = {
  cover_image_url?: string;
  gallery_image_urls?: string[];
  temp_upload_id?: string;
};

function optionalTrim(value: string | undefined | null): string | undefined {
  const t = String(value ?? "").trim();
  return t ? t : undefined;
}

function parseOptionalFloat(value: string): number | undefined {
  const t = String(value ?? "").trim();
  if (!t) return undefined;
  const n = Number.parseFloat(t);
  return Number.isFinite(n) ? n : undefined;
}

function parseOptionalInt(value: string, fallback = 0): number {
  const t = String(value ?? "").trim();
  if (!t) return fallback;
  const n = Number.parseInt(t, 10);
  return Number.isFinite(n) ? n : fallback;
}

/** Same required set the API enforces in handleMarinaRegistration. */
export const MARINA_REGISTRATION_API_REQUIRED = [
  "host_name",
  "host_email",
  "name",
  "description",
  "city",
  "country",
  "latitude",
  "longitude",
] as const;

export type MarinaRegistrationApiRequired =
  (typeof MARINA_REGISTRATION_API_REQUIRED)[number];

/**
 * Fields the UI wizard requires before submit (stricter than API for UX).
 * API still accepts without contact_*; UI step 8 requires them.
 */
export const MARINA_REGISTRATION_UI_REQUIRED = [
  ...MARINA_REGISTRATION_API_REQUIRED,
  "contact_name",
  "contact_email",
  "price_per_day",
  "address",
  "total_slips",
] as const;

export function filterKnownAmenityIds(ids: unknown): number[] {
  if (!Array.isArray(ids)) return [];
  const allowed = new Set<number>(ONBOARDING_AMENITY_IDS);
  return ids
    .map((id) => Number(id))
    .filter((id) => Number.isInteger(id) && allowed.has(id));
}

export function normalizeSeabedTypeId(id: unknown): number | undefined {
  const n = Number(id);
  if (!Number.isInteger(n) || n <= 0) return undefined;
  return (ONBOARDING_SEABED_TYPE_IDS as readonly number[]).includes(n)
    ? n
    : undefined;
}

export function normalizeBusinessTypeId(id: unknown): number {
  const n = Number(id);
  if ((ONBOARDING_BUSINESS_TYPE_IDS as readonly number[]).includes(n)) return n;
  return 1;
}

/** Build POST /api/marina-registration body from Redux form + final CDN URLs. */
export function buildMarinaRegistrationPayload(
  fd: MarinaOnboardingFormLike,
  opts: MarinaRegistrationBuildOpts = {},
): MarinaRegistrationRequest {
  const latitude = Number.parseFloat(String(fd.latitude).trim());
  const longitude = Number.parseFloat(String(fd.longitude).trim());
  const price = Number.parseFloat(String(fd.price_per_day).trim());
  const cover = opts.cover_image_url ?? fd.cover_image_url;
  const gallery = opts.gallery_image_urls ?? fd.gallery_image_urls ?? [];
  const tempId = opts.temp_upload_id ?? fd.temp_upload_id;

  return {
    host_name: String(fd.host_name || "").trim(),
    host_email: String(fd.host_email || "").trim(),
    host_phone: optionalTrim(fd.host_phone),
    company_name: optionalTrim(fd.company_name),
    business_type_id: normalizeBusinessTypeId(fd.business_type_id),
    name: String(fd.name || "").trim(),
    description: String(fd.description || "").trim(),
    price_per_day: Number.isFinite(price) ? price : 0,
    address: String(fd.address || "").trim(),
    city: String(fd.city || "").trim(),
    state: optionalTrim(fd.state),
    country: String(fd.country || "").trim(),
    postal_code: optionalTrim(fd.postal_code),
    latitude,
    longitude,
    seabed_type_id: normalizeSeabedTypeId(fd.seabed_type_id),
    seabed_depth_meters: parseOptionalFloat(fd.seabed_depth_meters),
    seabed_description: optionalTrim(fd.seabed_description),
    seabed_notes: optionalTrim(fd.seabed_notes),
    cover_image_url: optionalTrim(cover),
    gallery_image_urls: gallery.length > 0 ? gallery : undefined,
    temp_upload_id: optionalTrim(tempId),
    contact_name: String(fd.contact_name || "").trim(),
    contact_email: String(fd.contact_email || "").trim(),
    contact_phone: optionalTrim(fd.contact_phone),
    website_url: optionalTrim(fd.website_url),
    total_slips: parseOptionalInt(fd.total_slips, 0),
    max_boat_length_meters: parseOptionalFloat(fd.max_boat_length_meters),
    max_boat_draft_meters: parseOptionalFloat(fd.max_boat_draft_meters),
    has_fuel_dock: !!fd.has_fuel_dock,
    has_pump_out: !!fd.has_pump_out,
    has_haul_out: !!fd.has_haul_out,
    has_boat_ramp: !!fd.has_boat_ramp,
    has_dry_storage: !!fd.has_dry_storage,
    has_live_aboard: !!fd.has_live_aboard,
    accepts_transients: fd.accepts_transients !== false,
    accepts_megayachts: !!fd.accepts_megayachts,
    amenity_ids: filterKnownAmenityIds(fd.amenity_ids),
  };
}

export function marinaRegistrationMissingRequired(
  payload: MarinaRegistrationRequest,
  mode: "api" | "ui" = "api",
): string[] {
  const keys =
    mode === "ui"
      ? MARINA_REGISTRATION_UI_REQUIRED
      : MARINA_REGISTRATION_API_REQUIRED;
  const missing: string[] = [];
  for (const key of keys) {
    const v = payload[key as keyof MarinaRegistrationRequest];
    if (key === "latitude" || key === "longitude") {
      if (typeof v !== "number" || !Number.isFinite(v)) missing.push(key);
      continue;
    }
    if (key === "price_per_day") {
      if (typeof v !== "number" || !Number.isFinite(v) || v <= 0) {
        missing.push(key);
      }
      continue;
    }
    if (key === "total_slips") {
      if (typeof v !== "number" || !Number.isFinite(v) || v < 1) {
        missing.push(key);
      }
      continue;
    }
    if (v == null || String(v).trim() === "") missing.push(key);
  }
  return missing;
}

/** Reject blob: / data: cover URLs that never finished CDN upload. */
export function isUnresolvedLocalImageUrl(url: string | undefined): boolean {
  if (!url) return false;
  return url.startsWith("blob:") || url.startsWith("data:");
}

export function marinaRegistrationPayloadIssues(
  payload: MarinaRegistrationRequest,
): string[] {
  const issues = marinaRegistrationMissingRequired(payload, "api");
  if (
    Number.isFinite(payload.latitude) &&
    (payload.latitude < -90 || payload.latitude > 90)
  ) {
    issues.push("latitude_range");
  }
  if (
    Number.isFinite(payload.longitude) &&
    (payload.longitude < -180 || payload.longitude > 180)
  ) {
    issues.push("longitude_range");
  }
  if (isUnresolvedLocalImageUrl(payload.cover_image_url)) {
    issues.push("cover_image_unresolved");
  }
  if (
    Array.isArray(payload.gallery_image_urls) &&
    payload.gallery_image_urls.some((u) => isUnresolvedLocalImageUrl(u))
  ) {
    issues.push("gallery_unresolved");
  }
  return issues;
}
