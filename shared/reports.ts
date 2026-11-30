/**
 * Host Reports catalog + request helpers.
 * API must keep SQL/runtime logic inline (Vercel); types + pure helpers live here.
 */

import type { PaginationInfo } from "./api";

export const REPORT_EXPORT_MAX_ROWS = 5000;
export const REPORT_PREVIEW_DEFAULT_LIMIT = 25;
export const REPORT_PREVIEW_MAX_LIMIT = 100;
export const REPORT_QUERY_MAX_RULES = 20;

export type HostReportId =
  | "bookings"
  | "payments"
  | "clients"
  | "visitors"
  | "occupancy"
  | "pre_checkout"
  | "fmm"
  | "support";

export type HostReportAvailability = "ready" | "coming_soon";

export type HostReportFieldType =
  | "string"
  | "number"
  | "date"
  | "datetime"
  | "enum"
  | "boolean";

export type HostReportFilterOp =
  | "eq"
  | "neq"
  | "contains"
  | "gt"
  | "gte"
  | "lt"
  | "lte"
  | "in"
  | "between"
  | "is_null"
  | "not_null";

export type HostReportCombinator = "and" | "or";

export interface HostReportFieldDef {
  key: string;
  /** i18n key under admin.reports.fields.* */
  labelKey: string;
  type: HostReportFieldType;
  filterable?: boolean;
  sortable?: boolean;
  enumValues?: readonly string[];
}

export interface HostReportCatalogItem {
  id: HostReportId;
  /** i18n key under admin.reports.catalog.* */
  labelKey: string;
  descriptionKey: string;
  availability: HostReportAvailability;
  icon: string;
  columns: readonly HostReportFieldDef[];
  /** Quick-filter keys supported by the advanced filter bar */
  quickFilters: readonly ("startDate" | "endDate" | "status" | "q")[];
  defaultSortBy: string;
  defaultSortDir: "ASC" | "DESC";
  statusEnumValues?: readonly string[];
}

export interface HostReportQueryRule {
  field: string;
  op: HostReportFilterOp;
  value?: string | number | boolean | null;
  /** Second value for `between`, or comma-separated for `in` */
  valueTo?: string | number | null;
}

export interface HostReportQueryRequest {
  marinaId: number;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortDir?: "ASC" | "DESC";
  startDate?: string | null;
  endDate?: string | null;
  status?: string | null;
  q?: string | null;
  combinator?: HostReportCombinator;
  rules?: HostReportQueryRule[];
}

export interface HostReportQueryResponse {
  success: boolean;
  reportId: HostReportId;
  rows: Record<string, unknown>[];
  pagination: PaginationInfo;
  error?: string;
}

export interface HostReportExportResponse {
  success: boolean;
  reportId: HostReportId;
  filename: string;
  csv: string;
  rowCount: number;
  error?: string;
}

export interface HostReportCatalogResponse {
  success: boolean;
  reports: HostReportCatalogItem[];
  exportMaxRows: number;
}

const BOOKING_STATUSES = [
  "pending",
  "confirmed",
  "cancelled",
  "completed",
  "pending_approval",
] as const;

const FMM_STATUSES = [
  "draft",
  "payment_pending",
  "manifest_ready",
  "submitted",
  "authorized",
  "fmm_ready",
  "expired",
] as const;

const SUPPORT_STATUSES = [
  "open",
  "in_progress",
  "waiting_response",
  "resolved",
  "closed",
] as const;

const SUPPORT_PRIORITIES = ["low", "medium", "high", "urgent"] as const;

const SUPPORT_CATEGORIES = [
  "booking",
  "payment",
  "technical",
  "account",
  "marina",
  "other",
] as const;

const PAYMENT_STATUSES = ["confirmed", "completed"] as const;

export const HOST_REPORT_CATALOG: readonly HostReportCatalogItem[] = [
  {
    id: "bookings",
    labelKey: "admin.reports.catalog.bookings.label",
    descriptionKey: "admin.reports.catalog.bookings.description",
    availability: "ready",
    icon: "calendar",
    quickFilters: ["startDate", "endDate", "status", "q"],
    defaultSortBy: "check_in_date",
    defaultSortDir: "DESC",
    statusEnumValues: BOOKING_STATUSES,
    columns: [
      { key: "id", labelKey: "admin.reports.fields.bookingId", type: "number", sortable: true, filterable: true },
      { key: "status", labelKey: "admin.reports.fields.status", type: "enum", sortable: true, filterable: true, enumValues: BOOKING_STATUSES },
      { key: "guest_name", labelKey: "admin.reports.fields.guestName", type: "string", sortable: true, filterable: true },
      { key: "guest_email", labelKey: "admin.reports.fields.guestEmail", type: "string", sortable: true, filterable: true },
      { key: "slip_number", labelKey: "admin.reports.fields.slipNumber", type: "string", sortable: true, filterable: true },
      { key: "check_in_date", labelKey: "admin.reports.fields.checkIn", type: "date", sortable: true, filterable: true },
      { key: "check_out_date", labelKey: "admin.reports.fields.checkOut", type: "date", sortable: true, filterable: true },
      { key: "total_days", labelKey: "admin.reports.fields.totalDays", type: "number", sortable: true, filterable: true },
      { key: "total_amount", labelKey: "admin.reports.fields.totalAmount", type: "number", sortable: true, filterable: true },
      { key: "booking_origin", labelKey: "admin.reports.fields.bookingOrigin", type: "enum", sortable: true, filterable: true, enumValues: ["checkout", "crm"] },
      { key: "boat_name", labelKey: "admin.reports.fields.boatName", type: "string", sortable: true, filterable: true },
      { key: "created_at", labelKey: "admin.reports.fields.createdAt", type: "datetime", sortable: true, filterable: true },
    ],
  },
  {
    id: "payments",
    labelKey: "admin.reports.catalog.payments.label",
    descriptionKey: "admin.reports.catalog.payments.description",
    availability: "ready",
    icon: "dollar",
    quickFilters: ["startDate", "endDate", "status", "q"],
    defaultSortBy: "booking_date",
    defaultSortDir: "DESC",
    statusEnumValues: PAYMENT_STATUSES,
    columns: [
      { key: "booking_id", labelKey: "admin.reports.fields.bookingId", type: "number", sortable: true, filterable: true },
      { key: "status", labelKey: "admin.reports.fields.status", type: "enum", sortable: true, filterable: true, enumValues: PAYMENT_STATUSES },
      { key: "guest_name", labelKey: "admin.reports.fields.guestName", type: "string", sortable: true, filterable: true },
      { key: "guest_email", labelKey: "admin.reports.fields.guestEmail", type: "string", sortable: true, filterable: true },
      { key: "total_amount", labelKey: "admin.reports.fields.totalAmount", type: "number", sortable: true, filterable: true },
      { key: "booking_date", labelKey: "admin.reports.fields.bookingDate", type: "datetime", sortable: true, filterable: true },
      { key: "check_in_date", labelKey: "admin.reports.fields.checkIn", type: "date", sortable: true, filterable: true },
      { key: "check_out_date", labelKey: "admin.reports.fields.checkOut", type: "date", sortable: true, filterable: true },
      { key: "stripe_payment_intent_id", labelKey: "admin.reports.fields.stripePaymentIntent", type: "string", sortable: false, filterable: true },
      { key: "booking_origin", labelKey: "admin.reports.fields.bookingOrigin", type: "enum", sortable: true, filterable: true, enumValues: ["checkout", "crm"] },
    ],
  },
  {
    id: "clients",
    labelKey: "admin.reports.catalog.clients.label",
    descriptionKey: "admin.reports.catalog.clients.description",
    availability: "ready",
    icon: "users",
    quickFilters: ["q"],
    defaultSortBy: "full_name",
    defaultSortDir: "ASC",
    columns: [
      { key: "id", labelKey: "admin.reports.fields.clientId", type: "number", sortable: true, filterable: true },
      { key: "full_name", labelKey: "admin.reports.fields.guestName", type: "string", sortable: true, filterable: true },
      { key: "email", labelKey: "admin.reports.fields.guestEmail", type: "string", sortable: true, filterable: true },
      { key: "phone", labelKey: "admin.reports.fields.phone", type: "string", sortable: true, filterable: true },
      { key: "total_bookings", labelKey: "admin.reports.fields.totalBookings", type: "number", sortable: true, filterable: true },
      { key: "last_check_in", labelKey: "admin.reports.fields.lastCheckIn", type: "date", sortable: true, filterable: true },
      { key: "origin", labelKey: "admin.reports.fields.clientOrigin", type: "enum", sortable: false, filterable: false, enumValues: ["checkout", "crm", "both", "directory"] },
      { key: "created_at", labelKey: "admin.reports.fields.createdAt", type: "datetime", sortable: true, filterable: true },
    ],
  },
  {
    id: "visitors",
    labelKey: "admin.reports.catalog.visitors.label",
    descriptionKey: "admin.reports.catalog.visitors.description",
    availability: "ready",
    icon: "eye",
    quickFilters: ["startDate", "endDate"],
    defaultSortBy: "date",
    defaultSortDir: "DESC",
    columns: [
      { key: "date", labelKey: "admin.reports.fields.date", type: "date", sortable: true, filterable: true },
      { key: "views", labelKey: "admin.reports.fields.views", type: "number", sortable: true, filterable: true },
      { key: "unique_visitors", labelKey: "admin.reports.fields.uniqueVisitors", type: "number", sortable: true, filterable: true },
    ],
  },
  {
    id: "occupancy",
    labelKey: "admin.reports.catalog.occupancy.label",
    descriptionKey: "admin.reports.catalog.occupancy.description",
    availability: "ready",
    icon: "ship",
    quickFilters: ["startDate", "endDate"],
    defaultSortBy: "occupancy_pct",
    defaultSortDir: "DESC",
    columns: [
      { key: "slip_number", labelKey: "admin.reports.fields.slipNumber", type: "string", sortable: true, filterable: true },
      { key: "booking_count", labelKey: "admin.reports.fields.bookingCount", type: "number", sortable: true, filterable: false },
      { key: "nights_booked", labelKey: "admin.reports.fields.nightsBooked", type: "number", sortable: true, filterable: false },
      { key: "nights_in_range", labelKey: "admin.reports.fields.nightsInRange", type: "number", sortable: true, filterable: false },
      { key: "occupancy_pct", labelKey: "admin.reports.fields.occupancyPct", type: "number", sortable: true, filterable: false },
      { key: "is_available", labelKey: "admin.reports.fields.slipActive", type: "boolean", sortable: true, filterable: true },
    ],
  },
  {
    id: "pre_checkout",
    labelKey: "admin.reports.catalog.preCheckout.label",
    descriptionKey: "admin.reports.catalog.preCheckout.description",
    availability: "ready",
    icon: "clipboard",
    quickFilters: ["startDate", "endDate", "q"],
    defaultSortBy: "created_at",
    defaultSortDir: "DESC",
    columns: [
      { key: "submission_id", labelKey: "admin.reports.fields.submissionId", type: "number", sortable: true, filterable: true },
      { key: "booking_id", labelKey: "admin.reports.fields.bookingId", type: "number", sortable: true, filterable: true },
      { key: "guest_name", labelKey: "admin.reports.fields.guestName", type: "string", sortable: true, filterable: true },
      { key: "guest_email", labelKey: "admin.reports.fields.guestEmail", type: "string", sortable: true, filterable: true },
      { key: "step_title", labelKey: "admin.reports.fields.stepTitle", type: "string", sortable: true, filterable: true },
      { key: "is_completed", labelKey: "admin.reports.fields.isCompleted", type: "boolean", sortable: true, filterable: true },
      { key: "verification_status", labelKey: "admin.reports.fields.verificationStatus", type: "string", sortable: true, filterable: true },
      { key: "check_in_date", labelKey: "admin.reports.fields.checkIn", type: "date", sortable: true, filterable: true },
      { key: "created_at", labelKey: "admin.reports.fields.createdAt", type: "datetime", sortable: true, filterable: true },
      { key: "completed_at", labelKey: "admin.reports.fields.completedAt", type: "datetime", sortable: true, filterable: true },
    ],
  },
  {
    id: "fmm",
    labelKey: "admin.reports.catalog.fmm.label",
    descriptionKey: "admin.reports.catalog.fmm.description",
    availability: "ready",
    icon: "file",
    quickFilters: ["startDate", "endDate", "status", "q"],
    defaultSortBy: "updated_at",
    defaultSortDir: "DESC",
    statusEnumValues: FMM_STATUSES,
    columns: [
      { key: "id", labelKey: "admin.reports.fields.fmmSessionId", type: "number", sortable: true, filterable: true },
      { key: "booking_id", labelKey: "admin.reports.fields.bookingId", type: "number", sortable: true, filterable: true },
      { key: "status", labelKey: "admin.reports.fields.status", type: "enum", sortable: true, filterable: true, enumValues: FMM_STATUSES },
      { key: "guest_name", labelKey: "admin.reports.fields.guestName", type: "string", sortable: true, filterable: true },
      { key: "guest_email", labelKey: "admin.reports.fields.guestEmail", type: "string", sortable: true, filterable: true },
      { key: "vessel_name", labelKey: "admin.reports.fields.vesselName", type: "string", sortable: true, filterable: true },
      { key: "port_of_entry_code", labelKey: "admin.reports.fields.portOfEntry", type: "string", sortable: true, filterable: true },
      { key: "arrival_date", labelKey: "admin.reports.fields.arrivalDate", type: "date", sortable: true, filterable: true },
      { key: "crew_count", labelKey: "admin.reports.fields.crewCount", type: "number", sortable: true, filterable: true },
      { key: "concierge_tier", labelKey: "admin.reports.fields.conciergeTier", type: "enum", sortable: true, filterable: true, enumValues: ["self_serve", "smart_verify", "agent"] },
      { key: "updated_at", labelKey: "admin.reports.fields.updatedAt", type: "datetime", sortable: true, filterable: true },
    ],
  },
  {
    id: "support",
    labelKey: "admin.reports.catalog.support.label",
    descriptionKey: "admin.reports.catalog.support.description",
    availability: "ready",
    icon: "lifeBuoy",
    quickFilters: ["startDate", "endDate", "status", "q"],
    defaultSortBy: "created_at",
    defaultSortDir: "DESC",
    statusEnumValues: SUPPORT_STATUSES,
    columns: [
      { key: "ticket_number", labelKey: "admin.reports.fields.ticketNumber", type: "string", sortable: true, filterable: true },
      { key: "status", labelKey: "admin.reports.fields.status", type: "enum", sortable: true, filterable: true, enumValues: SUPPORT_STATUSES },
      { key: "priority", labelKey: "admin.reports.fields.priority", type: "enum", sortable: true, filterable: true, enumValues: SUPPORT_PRIORITIES },
      { key: "category", labelKey: "admin.reports.fields.category", type: "enum", sortable: true, filterable: true, enumValues: SUPPORT_CATEGORIES },
      { key: "subject", labelKey: "admin.reports.fields.subject", type: "string", sortable: true, filterable: true },
      { key: "name", labelKey: "admin.reports.fields.requesterName", type: "string", sortable: true, filterable: true },
      { key: "email", labelKey: "admin.reports.fields.guestEmail", type: "string", sortable: true, filterable: true },
      { key: "booking_id", labelKey: "admin.reports.fields.bookingId", type: "number", sortable: true, filterable: true },
      { key: "created_at", labelKey: "admin.reports.fields.createdAt", type: "datetime", sortable: true, filterable: true },
      { key: "resolved_at", labelKey: "admin.reports.fields.resolvedAt", type: "datetime", sortable: true, filterable: true },
    ],
  },
] as const;

export function getHostReportCatalogItem(
  reportId: string,
): HostReportCatalogItem | undefined {
  return HOST_REPORT_CATALOG.find((r) => r.id === reportId);
}

export function isHostReportId(value: unknown): value is HostReportId {
  return (
    typeof value === "string" &&
    HOST_REPORT_CATALOG.some((r) => r.id === value)
  );
}

const OPS_NEEDING_VALUE: ReadonlySet<HostReportFilterOp> = new Set([
  "eq",
  "neq",
  "contains",
  "gt",
  "gte",
  "lt",
  "lte",
  "in",
  "between",
]);

export function operatorsForFieldType(
  type: HostReportFieldType,
): HostReportFilterOp[] {
  switch (type) {
    case "string":
      return ["eq", "neq", "contains", "is_null", "not_null"];
    case "enum":
      return ["eq", "neq", "in", "is_null", "not_null"];
    case "number":
      return ["eq", "neq", "gt", "gte", "lt", "lte", "between", "is_null", "not_null"];
    case "date":
    case "datetime":
      return ["eq", "neq", "gt", "gte", "lt", "lte", "between", "is_null", "not_null"];
    case "boolean":
      return ["eq", "is_null", "not_null"];
    default:
      return ["eq", "neq"];
  }
}

export function isHostReportRuleComplete(rule: HostReportQueryRule): boolean {
  if (!rule?.field || !rule?.op) return false;
  if (rule.op === "is_null" || rule.op === "not_null") return true;
  if (rule.value === undefined || rule.value === null || rule.value === "") {
    return false;
  }
  if (
    rule.op === "between" &&
    (rule.valueTo === undefined || rule.valueTo === null || rule.valueTo === "")
  ) {
    return false;
  }
  return true;
}

export function filterCompleteHostReportRules(
  rules: HostReportQueryRule[] | undefined,
): HostReportQueryRule[] {
  return (Array.isArray(rules) ? rules : []).filter(isHostReportRuleComplete);
}

export function validateHostReportQueryRules(
  report: HostReportCatalogItem,
  rules: HostReportQueryRule[] | undefined,
): { ok: true; rules: HostReportQueryRule[] } | { ok: false; error: string } {
  const list = Array.isArray(rules) ? rules : [];
  if (list.length > REPORT_QUERY_MAX_RULES) {
    return {
      ok: false,
      error: `Too many query rules (max ${REPORT_QUERY_MAX_RULES})`,
    };
  }

  const byKey = new Map(report.columns.map((c) => [c.key, c]));
  const cleaned: HostReportQueryRule[] = [];

  for (const rule of list) {
    if (!rule || typeof rule.field !== "string" || typeof rule.op !== "string") {
      return { ok: false, error: "Invalid query rule" };
    }
    const col = byKey.get(rule.field);
    if (!col || col.filterable === false) {
      return { ok: false, error: `Field not filterable: ${rule.field}` };
    }
    const allowed = operatorsForFieldType(col.type);
    if (!allowed.includes(rule.op)) {
      return {
        ok: false,
        error: `Operator ${rule.op} not allowed on ${rule.field}`,
      };
    }
    if (OPS_NEEDING_VALUE.has(rule.op)) {
      if (rule.value === undefined || rule.value === null || rule.value === "") {
        return { ok: false, error: `Value required for ${rule.field} ${rule.op}` };
      }
      if (
        rule.op === "between" &&
        (rule.valueTo === undefined || rule.valueTo === null || rule.valueTo === "")
      ) {
        return {
          ok: false,
          error: `valueTo required for between on ${rule.field}`,
        };
      }
    }
    cleaned.push({
      field: rule.field,
      op: rule.op,
      value: rule.value ?? null,
      valueTo: rule.valueTo ?? null,
    });
  }

  return { ok: true, rules: cleaned };
}

export function csvEscapeCell(
  value: string | number | boolean | null | undefined,
): string {
  if (value === null || value === undefined) return "";
  const s = String(value);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function buildReportCsv(
  columns: readonly HostReportFieldDef[],
  rows: Record<string, unknown>[],
): string {
  const headers = columns.map((c) => c.key);
  const lines = [
    headers.join(","),
    ...rows.map((row) =>
      headers
        .map((key) => {
          const v = row[key];
          if (v === null || v === undefined) return "";
          if (typeof v === "object") return csvEscapeCell(JSON.stringify(v));
          return csvEscapeCell(v as string | number | boolean);
        })
        .join(","),
    ),
  ];
  return lines.join("\n");
}

export function reportExportFilename(
  reportId: HostReportId,
  marinaId: number,
  at = new Date(),
): string {
  const y = at.getUTCFullYear();
  const m = String(at.getUTCMonth() + 1).padStart(2, "0");
  const d = String(at.getUTCDate()).padStart(2, "0");
  return `docknow-${reportId}-marina-${marinaId}-${y}${m}${d}.csv`;
}

/** Normalize optional YYYY-MM-DD; returns null if empty/invalid. */
export function parseReportDateInput(value: unknown): string | null {
  if (value == null || value === "") return null;
  const s = String(value).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  return s;
}

/** Returns an error message when both dates are set and start > end. */
export function validateReportDateRange(
  startDate: unknown,
  endDate: unknown,
): string | null {
  const start = parseReportDateInput(startDate);
  const end = parseReportDateInput(endDate);
  if (start && end && start > end) {
    return "startDate must be on or before endDate";
  }
  return null;
}
