/**
 * Marina ⇄ guest conversations: shared types, template variables and renderer.
 * Used by api/index.ts (server render for automations) and the client (live preview).
 */

export type ConversationSenderType = "guest" | "host" | "system" | "automation" | "admin";

/** Display name for platform-admin messages (sender_type "admin"). */
export const CONVERSATION_ADMIN_NAME = "DockNow Chat";
export type ConversationMessageKind = "text" | "note" | "card" | "system";
export type ConversationStatus = "open" | "snoozed" | "closed";
export type ConversationLocale = "en" | "es";

export type ConversationCardType =
  | "booking_summary"
  | "berth"
  | "payment_link"
  | "document_request"
  | "check_in"
  /** System-posted booking lifecycle card (kind "system", body "booking_event:<event>"). */
  | "booking_event";

export type ConversationBookingEvent =
  | "confirmed"
  | "cancelled"
  | "dates_changed"
  | "refund"
  | "check_in"
  | "check_out"
  | "completed";

export interface ConversationCard {
  type: ConversationCardType;
  title?: string;
  /** Free-form key/value lines rendered by the card. */
  fields?: { label: string; value: string }[];
  url?: string | null;
  cta?: string | null;
  lat?: number | null;
  lng?: number | null;
  /** booking_event cards only. Field labels are keys: check_in, check_out, total, reason, previous, amount, percentage. */
  event?: ConversationBookingEvent;
  bookingId?: number;
}

export type ConversationReportReason = "spam" | "harassment" | "scam" | "inappropriate" | "other";
export const CONVERSATION_REPORT_REASONS: ConversationReportReason[] = ["spam", "harassment", "scam", "inappropriate", "other"];

export interface ConversationAuditEntry {
  id: number;
  hostId: number;
  hostName: string | null;
  hostEmail: string | null;
  conversationId: number;
  action: "view" | "message" | "note" | "report_update";
  detail: string | null;
  createdAt: string | null;
}

export interface ConversationReport {
  id: number;
  conversationId: number;
  messageId: number | null;
  reason: ConversationReportReason;
  details: string | null;
  status: "open" | "reviewed" | "dismissed";
  createdAt: string | null;
  reviewedAt: string | null;
}

export interface ConversationAttachment {
  id: number;
  url: string;
  fileName: string;
  mimeType: string | null;
  sizeBytes: number | null;
}

export interface ConversationMessage {
  id: number;
  conversationId: number;
  senderType: ConversationSenderType;
  senderName: string | null;
  senderHostId: number | null;
  kind: ConversationMessageKind;
  body: string | null;
  card: ConversationCard | null;
  attachments: ConversationAttachment[];
  clientNonce: string | null;
  createdAt: string;
}

export interface ConversationSummary {
  id: number;
  marinaId: number;
  marinaName: string;
  marinaImage: string | null;
  guestId: number;
  guestName: string;
  guestEmail: string | null;
  guestAvatar: string | null;
  bookingId: number | null;
  bookingStatus: string | null;
  checkIn: string | null;
  checkOut: string | null;
  subject: string | null;
  status: ConversationStatus;
  snoozedUntil: string | null;
  assignedHostId: number | null;
  assignedHostName: string | null;
  lastMessageAt: string | null;
  lastMessagePreview: string | null;
  lastSenderType: ConversationSenderType | null;
  unreadCount: number;
  guestLastReadMessageId: number;
  guestLocale: string | null;
}

export interface ConversationTemplate {
  id: number;
  marinaId: number;
  name: string;
  category: string;
  bodyEn: string;
  bodyEs: string | null;
  usageCount: number;
  isActive: boolean;
}

export type AutomationTrigger =
  | "booking_confirmed"
  | "before_check_in"
  | "check_in_day"
  | "before_check_out"
  | "after_check_out";

export const AUTOMATION_TRIGGERS: AutomationTrigger[] = [
  "booking_confirmed",
  "before_check_in",
  "check_in_day",
  "before_check_out",
  "after_check_out",
];

export interface ConversationAutomation {
  id: number;
  marinaId: number;
  templateId: number;
  templateName: string | null;
  name: string;
  triggerType: AutomationTrigger;
  offsetDays: number;
  sendHour: number;
  isActive: boolean;
}

export interface ScheduledConversationMessage {
  id: number;
  conversationId: number;
  body: string;
  sendAt: string;
  status: "pending" | "sent" | "cancelled";
}

export interface ConversationSettings {
  arrivalInstructionsEn: string | null;
  arrivalInstructionsEs: string | null;
  awayMessageEn: string | null;
  awayMessageEs: string | null;
}

/** Realtime events published on Ably inbox channels. */
export type ConversationRealtimeEvent =
  | { type: "message"; conversationId: number; message: ConversationMessage }
  | { type: "read"; conversationId: number; participantType: "guest" | "host"; participantId: number; lastReadMessageId: number }
  | { type: "typing"; conversationId: number; participantType: "guest" | "host"; participantId: number; name: string }
  | { type: "conversation"; conversationId: number };

export const CONVERSATION_ATTACHMENT_MAX_BYTES = 15 * 1024 * 1024;
export const CONVERSATION_ATTACHMENTS_MAX = 6;
export const CONVERSATION_BODY_MAX = 4000;

// ── Template variables ──────────────────────────────────────────────

export const CONVERSATION_VARIABLES = [
  "guest_first_name",
  "guest_name",
  "marina_name",
  "check_in_date",
  "check_out_date",
  "nights",
  "berth",
  "boat_name",
  "booking_number",
  "total",
  "host_name",
  "marina_phone",
  "arrival_instructions",
] as const;

export type ConversationVariable = (typeof CONVERSATION_VARIABLES)[number];
export type ConversationVariableValues = Partial<Record<ConversationVariable, string | null>>;

const VAR_RE = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;

export function isConversationVariable(name: string): name is ConversationVariable {
  return (CONVERSATION_VARIABLES as readonly string[]).includes(name);
}

/** Every `{{name}}` used in a body (deduplicated, in order). */
export function extractVariables(body: string): string[] {
  const out: string[] = [];
  for (const m of (body || "").matchAll(VAR_RE)) if (!out.includes(m[1])) out.push(m[1]);
  return out;
}

export interface RenderResult {
  text: string;
  /** Names that are not known variables (block sending). */
  unknown: string[];
  /** Known variables with no value for this thread (left visible as {{name}}). */
  missing: string[];
}

/**
 * Fill `{{variables}}`. Unknown names and empty values stay visible so nothing
 * silently disappears from a message.
 */
export function renderConversationTemplate(body: string, values: ConversationVariableValues): RenderResult {
  const unknown: string[] = [];
  const missing: string[] = [];
  const text = (body || "").replace(VAR_RE, (whole, name: string) => {
    if (!isConversationVariable(name)) {
      if (!unknown.includes(name)) unknown.push(name);
      return whole;
    }
    const v = values[name];
    if (v == null || String(v).trim() === "") {
      if (!missing.includes(name)) missing.push(name);
      return whole;
    }
    return String(v);
  });
  return { text, unknown, missing };
}

/** Autocomplete: the partial `{{abc` right before the caret, or null. */
export function variableQueryAt(text: string, caret: number): { start: number; query: string } | null {
  const before = text.slice(0, caret);
  const m = /\{\{\s*([a-zA-Z0-9_]*)$/.exec(before);
  return m ? { start: before.length - m[0].length, query: m[1].toLowerCase() } : null;
}

export function insertVariable(text: string, caret: number, name: string): { text: string; caret: number } {
  const q = variableQueryAt(text, caret);
  const start = q ? q.start : caret;
  const token = `{{${name}}}`;
  return { text: text.slice(0, start) + token + text.slice(caret), caret: start + token.length };
}

export function pickTemplateBody(t: Pick<ConversationTemplate, "bodyEn" | "bodyEs">, locale: string | null | undefined): string {
  return locale?.toLowerCase().startsWith("es") && t.bodyEs?.trim() ? t.bodyEs : t.bodyEn;
}

export function messagePreview(body: string | null, kind: ConversationMessageKind, attachmentCount = 0): string {
  const clean = (body || "").replace(/\s+/g, " ").trim();
  if (clean) return clean.length > 200 ? `${clean.slice(0, 197)}…` : clean;
  if (attachmentCount) return attachmentCount === 1 ? "📎 Attachment" : `📎 ${attachmentCount} attachments`;
  return kind === "card" ? "🗂️ Card" : "";
}

/** Due date (YYYY-MM-DD) an automation fires for a booking, or null. */
export function automationDueDate(
  trigger: AutomationTrigger,
  offsetDays: number,
  booking: { checkIn: string; checkOut: string; confirmedOn?: string | null },
): string | null {
  const shift = (iso: string, d: number) => {
    const dt = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
    if (Number.isNaN(dt.getTime())) return null;
    dt.setUTCDate(dt.getUTCDate() + d);
    return dt.toISOString().slice(0, 10);
  };
  const n = Math.max(0, Math.round(offsetDays || 0));
  switch (trigger) {
    case "booking_confirmed":
      return booking.confirmedOn ? booking.confirmedOn.slice(0, 10) : null;
    case "before_check_in":
      return shift(booking.checkIn, -n);
    case "check_in_day":
      return shift(booking.checkIn, 0);
    case "before_check_out":
      return shift(booking.checkOut, -n);
    case "after_check_out":
      return shift(booking.checkOut, n);
  }
}

export const isImageMime = (m: string | null | undefined) => !!m && m.startsWith("image/");
