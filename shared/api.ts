/**
 * Shared API types for frontend and backend
 * Updated to match database schema and API responses
 */

// Base API response structure
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
}

// Pagination interface
export interface Pagination {
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
}

/** Server-side DataGrid pagination (page is 1-based). Additive; does not replace Pagination. */
export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export type HostClientOrigin = "checkout" | "crm" | "both" | "directory";

/** Keep in sync with hostClientOrigin() in api/index.ts (API cannot runtime-import shared). */
export function deriveHostClientOrigin(row: {
  has_crm_booking?: number | string;
  has_checkout_booking?: number | string;
}): HostClientOrigin {
  const crm = Number(row.has_crm_booking || 0) > 0;
  const checkout = Number(row.has_checkout_booking || 0) > 0;
  if (crm && checkout) return "both";
  if (crm) return "crm";
  if (checkout) return "checkout";
  return "directory";
}

export function toPaginationInfo(
  page: number,
  limit: number,
  total: number,
): PaginationInfo {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit) || 1),
  };
}

/**
 * Parse an optional positive integer (e.g. POST /host/bookings userId).
 * Keep in sync with the inline copy in api/index.ts (API cannot runtime-import shared).
 */
export function parseOptionalPositiveInt(
  value: unknown,
): { kind: "omitted" } | { kind: "invalid" } | { kind: "value"; value: number } {
  if (value === undefined || value === null || String(value).trim() === "") {
    return { kind: "omitted" };
  }
  const n =
    typeof value === "number" ? value : Number.parseInt(String(value).trim(), 10);
  if (!Number.isInteger(n) || n <= 0) return { kind: "invalid" };
  return { kind: "value", value: n };
}

/** Canonical host for first-party static files (apex docknow.com 307s to www). */
export const DOCKNOW_PUBLIC_ORIGIN = "https://www.docknow.com";

/**
 * Native apps cannot load site-relative `/marinas/...` image paths.
 * Keep in sync with toPublicCdnUrl in api/index.ts.
 */
export function absolutizePublicAssetUrl(
  path: string,
  origin: string = DOCKNOW_PUBLIC_ORIGIN,
): string {
  const trimmed = String(path || "").trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("/marinas/") || trimmed.startsWith("/images/")) {
    const base = origin.replace(/\/$/, "");
    const host =
      !base || base === "https://docknow.com"
        ? DOCKNOW_PUBLIC_ORIGIN
        : base;
    return `${host}${trimmed}`;
  }
  return trimmed;
}

export interface HostClientPickerBoat {
  id: number;
  name: string;
  length_meters: number | null;
  boat_type: string | null;
}

export function mapHostClientPickerBoats(
  rows: unknown,
): HostClientPickerBoat[] {
  if (!Array.isArray(rows)) return [];
  return rows
    .map((row) => {
      const r = row as Record<string, unknown>;
      const id = Number(r.id);
      const name = String(r.name || "").trim();
      if (!Number.isInteger(id) || id <= 0 || !name) return null;
      const lengthRaw = r.length_meters;
      const length =
        lengthRaw === undefined || lengthRaw === null || lengthRaw === ""
          ? null
          : Number(lengthRaw);
      return {
        id,
        name,
        length_meters: Number.isFinite(length) ? length : null,
        boat_type: r.boat_type ? String(r.boat_type) : null,
      } satisfies HostClientPickerBoat;
    })
    .filter((row): row is HostClientPickerBoat => row !== null);
}

export interface HostClientListItem {
  id: number;
  email: string;
  full_name: string;
  phone: string | null;
  created_at: string;
  total_bookings: number;
  last_check_in: string | null;
  marina_names: string | null;
  origin: HostClientOrigin;
}

export interface HostClientProfileNote {
  id: number;
  marina_id: number;
  marina_name: string;
  notes: string | null;
  updated_at: string | null;
}

export interface HostClientDetail {
  id: number;
  email: string;
  full_name: string;
  phone: string | null;
  created_at: string;
  profiles: HostClientProfileNote[];
}

export type HostClientImportRowStatus = "will_create" | "skipped" | "error";

export interface HostClientImportPreviewRow {
  row_number: number;
  status: HostClientImportRowStatus;
  message?: string;
  display_name: string;
  email?: string | null;
  phone?: string | null;
  badge?: string | null;
  conflict_entity_id?: number | null;
}

export interface HostClientImportValidateResponse {
  success: boolean;
  error?: string;
  job_id?: number;
  expires_at?: string;
  row_count?: number;
  will_create_count?: number;
  skipped_count?: number;
  error_count?: number;
  preview_rows?: HostClientImportPreviewRow[];
}

export interface HostClientImportCommitResultRow {
  row_number: number;
  status: "created" | "skipped" | "error";
  entity_id?: number | null;
  message?: string;
}

export interface HostClientImportCommitResponse {
  success: boolean;
  error?: string;
  created_count?: number;
  skipped_count?: number;
  error_count?: number;
  results?: HostClientImportCommitResultRow[];
}

// Marina related types
export interface Marina {
  id: number;
  host_id?: number;
  name: string;
  slug: string;
  description: string;
  business_type_id?: number;
  price_per_day: number;
  city: string;
  state?: string;
  country: string;
  address?: string;
  postal_code?: string;
  latitude: number;
  longitude: number;
  contact_name?: string;
  contact_email?: string;
  contact_phone?: string;
  website_url?: string;
  total_slips: number;
  available_slips: number;
  max_boat_length_meters?: number;
  max_boat_draft_meters?: number;
  is_active: boolean;
  is_featured: boolean;
  is_directory_only?: boolean; // true = public directory listing, not bookable on DockNow
  created_at: string;
  updated_at: string;

  // Additional fields from API joins
  business_type_name?: string;
  amenities?: string; // comma-separated amenity names
  avg_rating?: number;
  /** Directory listings: public Google rating from the import (DECIMAL → may arrive as a string). */
  google_rating?: number | string | null;
  review_count?: number;
  primary_image_url?: string; // cover_image_url from marinas table
  total_images?: number | null;
  portal_logo_url?: string | null;
  portal_accent_color?: string | null;
  host_role?: "primary" | "manager" | "staff";
}

// Marina search request parameters
export interface MarinaSearchParams {
  city?: string;
  state?: string;
  /** Exact country name, e.g. "United States", "Canada", "Mexico". */
  country?: string;
  checkIn?: string;
  checkOut?: string;
  minPrice?: number;
  maxPrice?: number;
  amenities?: string[];
  businessTypeId?: number;
  minBoatLength?: number;
  maxBoatLength?: number;
  minDraft?: number;
  searchTerm?: string;
  featured?: boolean;
  // New filter parameters
  seabedTypes?: number[];
  mooringTypes?: number[];
  pointTypes?: number[];
  anchorageTypes?: number[];
  protectionLevel?: string; // 'excellent' | 'good' | 'moderate'
  marinaFeatures?: string[]; // Array of feature keys like 'has_fuel_dock', 'has_pump_out', etc.
  limit?: number;
  offset?: number;
}

// Marina search response
export interface MarinaSearchResponse {
  marinas: Marina[];
  pagination: Pagination;
}

// Amenity type
export interface AmenityType {
  id: number;
  name: string;
  slug: string;
  icon?: string;
  category: "utility" | "facility" | "service";
  is_active: boolean;
}

// Business type
export interface BusinessType {
  id: number;
  name: string;
  slug: string;
  is_active: boolean;
}

// Seabed type for anchorage filtering
export interface SeabedType {
  id: number;
  name: string;
  slug: string;
  description?: string;
  is_active: boolean;
}

// Mooring type for marina filtering
export interface MooringType {
  id: number;
  name: string;
  slug: string;
  description?: string;
  is_active: boolean;
}

// Point of interest type
export interface PointType {
  id: number;
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  color: string;
  is_active: boolean;
}

// Anchorage type
export interface AnchorageType {
  id: number;
  name: string;
  slug: string;
  description?: string;
  is_active: boolean;
}

// Marina feature options
export interface MarinaFeature {
  key: string;
  name: string;
  description?: string;
}

// Location option
export interface LocationOption {
  city: string;
  state: string;
  country: string;
  label: string;
}

export interface LocationTreeCity {
  city: string;
  count: number;
  /** Marinas bookable on DockNow (not directory listings). */
  bookable: number;
}

export interface LocationTreeState {
  /** 2-letter code for US/Canada, full name elsewhere, "" for countries without states. */
  code: string;
  name: string;
  count: number;
  bookable: number;
  cities: LocationTreeCity[];
}

export interface LocationTreeCountry {
  country: string;
  count: number;
  bookable: number;
  states: LocationTreeState[];
}

// Price range
export interface PriceRange {
  min: number;
  max: number;
}

// Marina filters response
export interface MarinaFiltersResponse {
  amenityTypes: AmenityType[];
  businessTypes: BusinessType[];
  locations: LocationOption[];
  /** Country → state/province → city with active-marina counts (Discover cascading filter). */
  locationTree?: LocationTreeCountry[];
  /** Bookable marinas only (directory listings have no DockNow price). */
  priceRange: PriceRange;
  // New filter options
  seabedTypes: SeabedType[];
  mooringTypes: MooringType[];
  pointTypes: PointType[];
  anchorageTypes: AnchorageType[];
  protectionLevels: Array<{ value: string; label: string }>;
  marinaFeatures: MarinaFeature[];
}

// Slip information
export interface Slip {
  id: number;
  marina_id: number;
  slip_number: string;
  length_meters?: number;
  width_meters?: number;
  max_boat_length_meters?: number;
  max_boat_draft_meters?: number;
  has_electricity: boolean;
  has_water: boolean;
  price_per_day: number;
  is_available: boolean;
  created_at: string;
  updated_at: string;
}

// Marina image — derived from cover_image_url and gallery_image_urls columns on marinas table
export interface MarinaImage {
  url: string;
  title: string;
  isPrimary: boolean;
}

// Availability response
export interface AvailabilityResponse {
  bookedDates: Array<{ checkIn: string; checkOut: string }>;
  blockedDates: Array<{
    date: string;
    reason: string;
    slipId?: number;
    slipNumber?: string;
    startTime?: string | null;
    endTime?: string | null;
    isAllDay?: number;
  }>;
  availableSlips: Array<{
    id: number;
    slipNumber: string;
    length: number;
    width: number;
    depth: number;
    pricePerDay: number;
  }>;
}

// Auth related types
export interface User {
  id: number;
  email: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  created_at: string;
  updated_at: string;
}

export interface AuthResponse {
  user: User;
  sessionToken: string;
}

// Per-marina service type pricing (from marina_service_type_pricing table)
export type PricingModel = "flat_slip" | "per_foot_tiered";
export type DimensionUnit = "feet" | "meters";
export type SlipSelectionMode = "guest_required" | "host_assigns";
export type ElectricityBillingMode =
  | "none"
  | "post_stay_manual"
  | "post_stay_metered";

export interface MarinaPricingTierRow {
  id?: number;
  length_min_ft: number;
  length_max_ft: number | null;
  duration_min_days: number;
  duration_max_days: number | null;
  rate_per_foot_usd: number;
}

export interface MarinaPricingSettings {
  pricing_model: PricingModel;
  dimension_unit: DimensionUnit;
  waive_platform_fee: boolean;
  tax_rate: number | null;
  tax_label: string | null;
  slip_selection: SlipSelectionMode;
  electricity_rate_per_kwh: number | null;
  electricity_billing_mode: ElectricityBillingMode;
  tiers?: MarinaPricingTierRow[];
  allowed_boat_type_ids?: number[];
}

export interface BookingQuoteRequest {
  marinaId: number;
  boatId: number;
  checkIn: string;
  checkOut: string;
  slipId?: number;
  serviceType?: BookingServiceType;
  couponCode?: string;
}

export interface BookingQuoteBreakdownResponse {
  pricingModel: PricingModel;
  lengthFeet: number;
  nights: number;
  ratePerFootUsd: number | null;
  lengthTierLabel: string | null;
  durationTierLabel: string | null;
  marinaSubtotal: number;
  pricePerDay: number;
  taxLabel: string | null;
  taxRate: number | null;
  taxAmount: number;
  serviceFee: number;
  discountAmount: number;
  totalAmount: number;
  nightlyWithTax: number;
  slipSelection: SlipSelectionMode;
  dimensionUnit: DimensionUnit;
  electricityRatePerKwh: number | null;
  electricityBillingMode: ElectricityBillingMode;
  /** Additive: active season for check-in date, if any */
  seasonName?: string | null;
  seasonPercentAdjustment?: number | null;
}

export interface BookingQuoteResponse {
  success: boolean;
  breakdown: BookingQuoteBreakdownResponse;
}

export interface PostStayCharge {
  id: number;
  booking_id: number;
  charge_type: "electricity" | "other";
  description: string;
  amount_usd: number;
  created_at: string;
}

export type PricingRevisionStatus =
  | "none"
  | "pending_guest"
  | "accepted"
  | "declined";

export interface BookingPricingRevisionDto {
  status: PricingRevisionStatus;
  previousTotalAmount: number | null;
  note: string | null;
}

export interface ReviseBookingPricingRequest {
  lengthMeters?: number;
  widthMeters?: number;
  draftMeters?: number;
  note?: string;
}

export interface PricingRevisionRespondRequest {
  action: "accept" | "decline";
}

export interface MarinaServiceTypePricing {
  service_type: BookingServiceType;
  price_per_day: number;
  is_available: boolean;
  description?: string | null;
}

// Booking service type
export type BookingServiceType = "slip" | "dry_stack" | "shipyard_maintenance";

export const BOOKING_SERVICE_TYPES: Record<
  BookingServiceType,
  { label: string; description: string; icon: string }
> = {
  slip: {
    label: "Marina Slip",
    description: "Standard boat slip reservation at the marina dock.",
    icon: "Anchor",
  },
  dry_stack: {
    label: "Dry Stack",
    description:
      "Forklift-based dry storage — your boat is stacked ashore and launched on demand.",
    icon: "Layers",
  },
  shipyard_maintenance: {
    label: "Shipyard Maintenance",
    description:
      "Haul-out, bottom paint, engine service, and full shipyard work.",
    icon: "Wrench",
  },
};

// Payment related types
export interface PaymentIntentRequest {
  userId?: number;
  marinaId: number;
  boatId: number;
  slipId?: number;
  paymentMethodId?: string;
  checkIn: string;
  checkOut: string;
  couponCode?: string;
  specialRequests?: string;
  serviceType?: BookingServiceType;
  /**
   * Set to `true` when the request originates from the mobile app.
   * When true, the server fetches the Stripe secret key from the `environment_keys`
   * database table instead of the STRIPE_SECRET_KEY environment variable.
   * Defaults to `false` (web).
   */
  isMobileApp?: boolean;
}

export interface PaymentIntentResponse {
  clientSecret: string;
  bookingId: number;
  totalAmount: number;
}

export interface SavedPaymentMethod {
  id: string;
  brand: string;
  last4: string;
  expMonth: number;
  expYear: number;
  isDefault: boolean;
}

export interface ConfirmBookingRequest {
  bookingId: number;
  paymentIntentId: string;
}

export interface BookingRequestPayload {
  marinaId: number;
  boatId: number;
  slipId?: number;
  paymentMethodId: string;
  checkIn: string;
  checkOut: string;
  couponCode?: string;
  specialRequests?: string;
  serviceType?: BookingServiceType;
}

export interface BookingRequestResponse {
  success: boolean;
  bookingId: number;
  totalAmount: number;
  status: string;
  hasPendingConflict?: boolean;
}

export interface DocReviewItemResponse {
  id: string;
  type: "file" | "field";
  fieldId: number;
  fieldLabel: string;
  fieldName?: string | null;
  stepId: number;
  stepTitle?: string | null;
  fileName?: string | null;
  filePath?: string | null;
  fieldValue?: string | null;
  isRequired: boolean;
  reviewStatus: "pending" | "approved" | "rejected";
  reviewNote?: string | null;
  rejectionReason?: string | null;
  reviewedAt?: string | null;
  /** Optional document expiry (YYYY-MM-DD) for file uploads */
  expiresAt?: string | null;
}

export interface BookingReviewItemsResponse {
  success: boolean;
  items: DocReviewItemResponse[];
  canConfirm: boolean;
  bookingStatus?: string;
}

export interface HostReviewItemRequest {
  itemType: "file" | "field";
  itemId: number;
  action: "approve" | "reject";
  note?: string;
  rejectionReason?: string;
  /** Set/clear file upload expiry when reviewing (YYYY-MM-DD or null) */
  expiresAt?: string | null;
}

export interface BookingConfirmationResponse {
  success: boolean;
  booking: {
    id: number;
    status: string;
    total_amount: number;
  };
}

// Marina / Private Port Registration (Become a Member)
export interface MarinaRegistrationRequest {
  // Host info
  host_name: string;
  host_email: string;
  host_phone?: string;
  company_name?: string;

  // Venue type & basic info
  business_type_id: number; // 1=Full Service, 2=Dry Storage, 3=Private Port, 4=Yacht Club
  name: string;
  description: string;
  price_per_day: number;

  // Location
  address: string;
  city: string;
  state?: string;
  country: string;
  postal_code?: string;
  latitude: number;
  longitude: number;

  // Contact
  contact_name: string;
  contact_email: string;
  contact_phone?: string;
  website_url?: string;

  // Facilities
  total_slips: number;
  max_boat_length_meters?: number;
  max_boat_draft_meters?: number;

  // Marina features
  has_fuel_dock?: boolean;
  has_pump_out?: boolean;
  has_haul_out?: boolean;
  has_boat_ramp?: boolean;
  has_dry_storage?: boolean;
  has_live_aboard?: boolean;
  accepts_transients?: boolean;
  accepts_megayachts?: boolean;

  // Amenities (IDs from amenity_types)
  amenity_ids?: number[];

  // Seabed info (references seabeds + seabed_types tables)
  seabed_type_id?: number; // FK → seabed_types.id
  seabed_depth_meters?: number;
  seabed_description?: string;
  seabed_notes?: string;

  // Gallery images (uploaded via external API before submission)
  cover_image_url?: string;
  gallery_image_urls?: string[]; // JSON-serialised array stored in marinas.gallery_image_urls
  temp_upload_id?: string; // Temp folder ID used for image uploads, e.g. "marina-temp-1234"
}

export interface MarinaRegistrationResponse {
  success: boolean;
  message: string;
  marina_id?: number;
}

// Popular destination (city-level grouping)
export interface PopularDestination {
  city: string;
  state: string | null;
  country: string;
  image_url: string | null;
  avg_rating: number | null;
  marina_count: number;
}

export type PopularDestinationsApiResponse = ApiResponse<PopularDestination[]>;

// API endpoint types
export type HealthResponse = ApiResponse<{ status: string; timestamp: string }>;
export type MarinaSearchApiResponse = ApiResponse<MarinaSearchResponse>;
export type MarinaFiltersApiResponse = ApiResponse<MarinaFiltersResponse>;
export type MarinaDetailsApiResponse = ApiResponse<any>;
export type MarinaAvailabilityApiResponse = ApiResponse<AvailabilityResponse>;
export type PaymentIntentApiResponse = ApiResponse<PaymentIntentResponse>;
export type BookingConfirmationApiResponse =
  ApiResponse<BookingConfirmationResponse>;

// Content pages (Terms of Service, Privacy Policy, etc.)
export interface ContentPage {
  id: number;
  slug: string;
  title_en: string;
  title_es: string;
  content_en: string;
  content_es: string;
  updated_at: string;
}

export type ContentPageApiResponse = ApiResponse<ContentPage>;

// ─── FAQ ────────────────────────────────────────────────────────────
export interface FaqCategory {
  id: number;
  name: string;
  slug: string;
  description: string;
  icon: string;
  order_index: number;
  question_count: number;
}

export interface FaqQuestion {
  id: number;
  question: string;
  answer: string;
  slug: string;
  views_count: number;
  helpful_count: number;
  not_helpful_count: number;
  is_featured: boolean;
  category_id: number;
  category_name: string;
  category_slug: string;
  category_icon?: string;
}

export type FaqCategoriesApiResponse = ApiResponse<FaqCategory[]>;
export type FaqQuestionsApiResponse = ApiResponse<FaqQuestion[]>;

// ─── Support Tickets ─────────────────────────────────────────────────
export type SupportTicketCategory =
  | "booking"
  | "payment"
  | "technical"
  | "account"
  | "marina"
  | "other";

export type SupportTicketPriority = "low" | "medium" | "high" | "urgent";

export type SupportTicketStatus =
  | "open"
  | "in_progress"
  | "waiting_customer"
  | "resolved"
  | "closed";

export interface SupportTicket {
  id: number;
  ticket_number: string;
  user_id?: number;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  category: SupportTicketCategory;
  priority: SupportTicketPriority;
  status: SupportTicketStatus;
  message: string;
  booking_id?: number;
  booking_number?: string;
  created_at: string;
  updated_at: string;
  resolved_at?: string;
}

export interface SupportTicketMessage {
  id: number;
  sender_type: "user" | "admin";
  sender_name: string;
  message: string;
  is_internal_note: boolean;
  created_at: string;
}

export interface SupportTicketDetail extends SupportTicket {
  messages: SupportTicketMessage[];
}

export interface CreateSupportTicketRequest {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  category: SupportTicketCategory;
  priority?: SupportTicketPriority;
  message: string;
  bookingId?: number;
}

export interface CreateSupportTicketResponse {
  ticketId: number;
  ticketNumber: string;
  message: string;
}

export type SupportTicketsApiResponse = ApiResponse<SupportTicket[]>;
export type SupportTicketDetailApiResponse = ApiResponse<SupportTicketDetail>;
export type CreateSupportTicketApiResponse =
  ApiResponse<CreateSupportTicketResponse>;

// ─── In-app notifications ─────────────────────────────────────────────
export interface InAppNotification {
  id: number;
  event_key: string;
  title: string;
  body?: string | null;
  link_url?: string | null;
  booking_id?: number | null;
  read_at?: string | null;
  created_at: string;
}

export interface DocReviewSummaryDto {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  requiredTotal: number;
  requiredApproved: number;
}

// ─── Host portal branding ─────────────────────────────────────────────
export interface HostPortalMarina {
  id: number;
  name: string;
  slug: string;
  city: string;
  state?: string | null;
  country: string;
  portal_logo_url?: string | null;
  portal_accent_color?: string | null;
  host_role: "primary" | "manager" | "staff";
}

export interface HostPortalBrandingResponse {
  success: boolean;
  marina: HostPortalMarina;
}

export interface UpdateHostPortalBrandingRequest {
  portal_logo_url?: string | null;
  portal_accent_color?: string | null;
}

export interface HostPortalMarinasResponse {
  success: boolean;
  marinas: HostPortalMarina[];
}

// ─── Host AI / MCP ────────────────────────────────────────────────────
export type HostAiChatMessage = { role: "user" | "assistant"; content: string };
export type HostAiCitation = { type: string; href: string; label?: string };
export type HostAiChatResponse = {
  reply: string;
  citations: HostAiCitation[];
  tools_used: string[];
  model?: string;
  usage?: { input_tokens?: number; output_tokens?: number };
};
export type HostAiStatusResponse = {
  /** ADMIN_AI_ENABLED — Ask + MCP kill switch */
  enabled: boolean;
  /** Ask-only: ADMIN_AI_ASK_API_KEY or legacy ANTHROPIC_API_KEY is set (MCP does not require this) */
  configured: boolean;
  scope?: string;
  /** True when this host is primary on ≥ PLATFORM_MCP_MIN_PRIMARY marinas */
  platform?: boolean;
  primary_marina_count?: number;
  platform_min_primary?: number;
};

// ─── Marina Tasks (re-export) ─────────────────────────────────────────
export type {
  MarinaTaskPriority,
  MarinaWorkflowStatusCategory,
  MarinaTaskSource,
  MarinaTaskDepType,
  MarinaWorkflowStatus,
  MarinaWorkflowTransition,
  MarinaWorkflow,
  MarinaWorkflowsResponse,
  MarinaTaskWatcher,
  MarinaTaskChecklistItem,
  MarinaTaskComment,
  MarinaTaskEvent,
  MarinaTaskAttachment,
  MarinaTaskDependency,
  MarinaTaskReminderOverride,
  MarinaTaskListItem,
  MarinaTaskDetail,
  MarinaTaskListResponse,
  MarinaTaskTeamHost,
  CreateMarinaTaskRequest,
  PatchMarinaTaskRequest,
  ConvertSupportTicketToTaskRequest,
  HostReminderFlowStep,
  HostReminderFlow,
  HostReminderFlowsResponse,
} from "./hostTasks";
export { allowedStatusIds } from "./hostTasks";
export type {
  SlipOccupancyStatus,
  SlipAlertSeverity,
  SlipDeviceAdapterType,
  SlipDeviceStatus,
  SlipAddonCategory,
  SlipStudioGuestSummary,
  SlipStudioBoatSummary,
  SlipStudioBookingSummary,
  SlipStudioDeviceSummary,
  SlipStudioOpsItem,
  SlipStudioAddonCatalogItem,
  SlipStudioOpsResponse,
  SlipStudioMeterReading,
  SlipDeviceAdapterContract,
} from "./slipStudio";
