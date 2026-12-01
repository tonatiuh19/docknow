import type { TFunction } from "i18next";
import i18n from "@/i18n";

/** Maps exact English API/thunk messages to errors.* locale slugs. */
const ERROR_SLUG_BY_MESSAGE: Record<string, string> = {
  "Host not found": "hostNotFound",
  "Failed to fetch host": "fetchHostFailed",
  "Failed to update locale": "updateLocaleFailed",
  "locale must be 'en' or 'es'": "invalidLocale",
  "Invalid email or no active session": "invalidEmailOrSession",
  "Invalid verification code": "invalidVerificationCode",
  "Verification code has expired": "verificationCodeExpired",
  "Code already used": "codeAlreadyUsed",
  "Email and code are required": "emailAndCodeRequired",
  "Email is required": "emailRequired",
  "Failed to verify code": "verifyCodeFailed",
  "Failed to send verification code": "sendCodeFailed",
  "Authentication failed": "authenticationFailed",
  "Not authenticated": "notAuthenticated",
  "Booking not found": "bookingNotFound",
  "Marina not found": "marinaNotFound",
  Unauthorized: "unauthorized",
  Forbidden: "forbidden",
  "Failed to fetch dashboard statistics": "fetchDashboardStats",
  "Failed to fetch bookings": "fetchBookings",
  "Failed to fetch blocked dates": "fetchBlockedDates",
  "Failed to fetch marinas": "fetchMarinas",
  "Failed to fetch slips": "fetchSlips",
  "Failed to load pre-checkout submissions": "fetchSubmissions",
  "Failed to create blocked date": "createBlockedDate",
  "Failed to create booking": "createBooking",
  "Failed to load review items": "loadReviewItems",
  "Failed to review item": "reviewItem",
  "Failed to send reminder": "sendReminder",
  "Failed to confirm and charge": "confirmAndCharge",
  "Failed to assign slip": "assignSlip",
  "Failed to revise pricing": "revisePricing",
  "Failed to load charges": "loadCharges",
  "Failed to add charge": "addCharge",
  "Failed to load FMM session": "loadFmmSession",
  "Failed to download FMM PDF": "downloadFmmPdf",
  "Invalid FMM PDF response": "invalidFmmPdf",
  "Failed to fetch marina management data": "fetchMarinaManagement",
  "Failed to save marina features": "saveMarinaFeatures",
  "Failed to save marina amenities": "saveMarinaAmenities",
  "Failed to manage slips": "manageSlips",
  "Failed to manage anchorages": "manageAnchorages",
  "Failed to manage seabeds": "manageSeabeds",
  "Failed to manage moorings": "manageMoorings",
  "Failed to manage points": "managePoints",
  "Failed to manage marina images": "manageMarinaImages",
  "Failed to upload image": "uploadImage",
  "Failed to delete image": "deleteImage",
  "Failed to fetch service pricing": "fetchServicePricing",
  "Failed to update service pricing": "updateServicePricing",
  "Failed to fetch pricing config": "fetchPricingConfig",
  "Failed to update pricing config": "updatePricingConfig",
  "Failed to fetch clients": "fetchClients",
  "Failed to create client": "createClient",
  "Failed to fetch client": "fetchClient",
  "Failed to update client": "updateClient",
  "Failed to fetch client records": "fetchClientRecords",
  "Failed to search clients": "searchClients",
  "Failed to load client boats": "loadClientBoats",
  "Failed to fetch pre-checkout steps": "fetchPreCheckoutSteps",
  "Failed to create pre-checkout step": "createPreCheckoutStep",
  "Failed to fetch step fields": "fetchStepFields",
  "Failed to create pre-checkout field": "createPreCheckoutField",
  "Failed to fetch payments": "fetchPayments",
  "Failed to fetch hosts": "fetchHosts",
  "Failed to create host": "createHost",
  "Failed to assign host": "assignHost",
  "Failed to update host role": "updateHostRole",
  "Failed to remove host": "removeHost",
  "Failed to fetch support tickets": "fetchSupportTickets",
  "Failed to update ticket status": "updateTicketStatus",
  "Failed to load tickets": "fetchSupportTickets",
  "Failed to load marina conditions": "fetchMarinaConditions",
  "Failed to fetch reservations": "fetchReservations",
  "Failed to load reservations": "fetchReservations",
  "Select a marina to run reports": "reportsMarinaRequired",
  "Select a marina to export reports": "reportsMarinaRequired",
  "Failed to query report": "queryReportFailed",
  "Failed to export report": "exportReportFailed",
  "Failed to load reports": "loadReportsFailed",
  "marinaId is required": "reportsMarinaIdRequired",
  "Unauthorized for this marina": "unauthorizedMarina",
  "startDate must be on or before endDate": "reportDateRangeInvalid",
  "Unknown report": "unknownReport",
  "Report is not available yet": "reportUnavailable",
  "Export exceeds the maximum of 5000 rows. Narrow your filters.": "reportExportCap",
};

export function translateApiError(
  message: string | null | undefined,
  t: TFunction,
): string | null {
  if (!message) return null;

  const trimmed = message.trim();
  if (!trimmed) return null;

  if (/session token/i.test(trimmed)) {
    return t("errors.unauthorized");
  }

  const slug = ERROR_SLUG_BY_MESSAGE[trimmed];
  if (slug) {
    return t(`errors.${slug}`);
  }

  // Thunk errors are already localized by toApiErrorMessage → localizeApiError: show them as they are
  // (replacing them with a bare generic message would hide the reason).
  return localizeApiError(trimmed);
}

/**
 * Localize an API/thunk error for display, without needing a component `t`:
 *  1. a stable API `code` with a translation (errors.codes.<code>),
 *  2. a known English message (ERROR_SLUG_BY_MESSAGE),
 *  3. in English: the message as is; in other languages: a generic localized sentence + the original
 *     detail in parentheses (never an English-only message, never a lost detail).
 */
export function localizeApiError(message: string, code?: string | null): string {
  const trimmed = String(message || "").trim();
  if (code && i18n.exists(`errors.codes.${code}`)) return i18n.t(`errors.codes.${code}`);
  const slug = ERROR_SLUG_BY_MESSAGE[trimmed];
  if (slug && i18n.exists(`errors.${slug}`)) return i18n.t(`errors.${slug}`);
  if (/session token/i.test(trimmed)) return i18n.t("errors.unauthorized");
  if (!String(i18n.language || "en").startsWith("es")) return trimmed;
  return trimmed ? `${i18n.t("errors.generic")} (${trimmed})` : i18n.t("errors.generic");
}
