/**
 * Slip Studio 2.0 — ops overlay, add-ons, meters (shared types).
 * Runtime: client + API via duplicated handlers; import type only in API.
 */

export type SlipOccupancyStatus =
  | "available"
  | "booked"
  | "blocked"
  | "inactive";

export type SlipAlertSeverity = "none" | "warning" | "danger";

export type SlipDeviceAdapterType =
  | "simulated"
  | "manual"
  | "webhook"
  | "mqtt"
  | "modbus"
  | "shelly"
  | "custom";

export type SlipDeviceStatus = "online" | "offline" | "unknown" | "error";

export type SlipAddonCategory = "energy_meter" | "hardware" | "service";

export interface SlipStudioGuestSummary {
  userId: number;
  fullName: string | null;
  email: string | null;
}

export interface SlipStudioBoatSummary {
  id: number;
  name: string;
  lengthMeters: number | null;
  /** Beam in metres (additive; older API responses omit it). */
  widthMeters?: number | null;
  /** boat_types.slug, drives the map hull silhouette (additive). */
  boatTypeSlug?: string | null;
  insuranceExpiresOn: string | null;
  insuranceExpired: boolean;
  insuranceExpiringSoon: boolean;
}

export interface SlipStudioBookingSummary {
  id: number;
  status: string;
  checkInDate: string;
  checkOutDate: string;
  preCheckoutCompleted: boolean;
  guest: SlipStudioGuestSummary | null;
  boat: SlipStudioBoatSummary | null;
  docsPendingReview: number;
  docsRejected: number;
  docsExpired: number;
}

export interface SlipStudioDeviceSummary {
  id: number;
  publicId: string;
  deviceType: SlipAddonCategory;
  label: string;
  adapterType: SlipDeviceAdapterType;
  status: SlipDeviceStatus;
  latestReadingKwh: number | null;
  latestReadingAt: string | null;
  sessionKwh: number | null;
}

export interface SlipStudioOpsItem {
  slipId: number;
  slipNumber: string;
  occupancy: SlipOccupancyStatus;
  alertSeverity: SlipAlertSeverity;
  alertReasons: string[];
  booking: SlipStudioBookingSummary | null;
  openTaskCount: number;
  devices: SlipStudioDeviceSummary[];
  isBlocked: boolean;
  blockReason: string | null;
  /** Holder booking is away on this day (temporary exit). Additive. */
  absence?: {
    fromDate: string | null;
    toDate: string | null;
    allowSublet: boolean;
  } | null;
  /** Holder away + sub-let allowed and no sub-let booking yet. Additive. */
  sublettable?: boolean;
}

export interface SlipStudioAddonCatalogItem {
  id: number;
  publicId: string;
  addonKey: string;
  name: string;
  description: string | null;
  category: SlipAddonCategory;
  unitLabel: string | null;
  /** fixed = once per stay, per_day = x nights, per_unit = metered (additive). */
  chargeBasis?: "fixed" | "per_day" | "per_unit";
  defaultUnitPriceUsd: number | null;
  isBillable: boolean;
  isActive: boolean;
}

export interface SlipStudioOpsResponse {
  success: true;
  marinaId: number;
  date: string;
  electricityRatePerKwh: number | null;
  electricityBillingMode: string;
  summary: {
    totalSlips: number;
    available: number;
    booked: number;
    blocked: number;
    inactive: number;
    alerts: number;
  };
  slips: SlipStudioOpsItem[];
  catalog: SlipStudioAddonCatalogItem[];
}

export type SlipPlannerStatus =
  | "open_fit"
  | "open_tight"
  | "open_nofit"
  | "booked"
  | "blocked"
  | "inactive";

export type SlipPlannerFit = "fit" | "tight" | "nofit" | "unknown";

export interface SlipPlannerBerth {
  slipId: number;
  slipNumber: string;
  dockId: number | null;
  dockName: string | null;
  berthType: "fixed" | "floating" | "mooring";
  lengthMeters: number | null;
  widthMeters: number | null;
  depthMeters: number | null;
  pricePerDay: number;
  effectivePricePerDay: number;
  seasonName: string | null;
  seasonPercentAdjustment: number | null;
  isAvailable: boolean;
  isReserved: boolean;
  availableInRange: boolean;
  blockedInRange: boolean;
  fit: SlipPlannerFit;
  status: SlipPlannerStatus;
  booking: {
    id: number;
    guestName: string | null;
    checkInDate: string;
    checkOutDate: string;
  } | null;
}

export interface SlipPlannerResponse {
  success: boolean;
  marinaId: number;
  checkIn: string;
  checkOut: string;
  nights: number;
  currencyCode: string;
  boatLengthFeet: number | null;
  boatBeamFeet: number | null;
  summary: {
    openFit: number;
    openTight: number;
    openNofit: number;
    booked: number;
    blocked: number;
    inactive: number;
  };
  berths: SlipPlannerBerth[];
}

export interface SlipStudioMeterReading {
  id: number;
  deviceId: number;
  bookingId: number | null;
  readingKwh: number;
  deltaKwh: number | null;
  source: "simulated" | "manual" | "webhook" | "iot";
  recordedAt: string;
  notes: string | null;
}

/** High-level IoT adapter contract (implement per vendor later). */
export interface SlipDeviceAdapterContract {
  adapterType: SlipDeviceAdapterType;
  /** Pull latest readings for devices of this adapter. */
  pullReadings?: (externalDeviceIds: string[]) => Promise<
    Array<{ externalDeviceId: string; readingKwh: number; recordedAt: string }>
  >;
  healthCheck?: () => Promise<{ ok: boolean; detail?: string }>;
}
