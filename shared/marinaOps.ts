/**
 * Marina operations suite — shared DTOs + pure helpers.
 * Vessel records, berth requests, invoicing, berth planner (find room,
 * sub-letting), staff absences, recurring tasks and contracts.
 *
 * The API imports types only (serverless bundle); it keeps inline copies of
 * the small numeric helpers below (`computeInvoiceTotals`, `serviceLineTotal`,
 * `nextRecurrenceDate`). Keep them in sync — tests cover the shared versions.
 */

/* ───────────────────────────── Common ───────────────────────────── */

export interface OpsClientRef {
  userId: number;
  fullName: string | null;
  email: string | null;
  phone: string | null;
}

export interface OpsBoatRef {
  boatId: number;
  name: string;
  lengthMeters: number | null;
  widthMeters: number | null;
  draftMeters: number | null;
  boatTypeName: string | null;
  registrationNumber: string | null;
}

export const OPS_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function nightsBetween(from: string, to: string): number {
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  return Math.max(0, Math.round((b - a) / 86_400_000));
}

export function addDaysIso(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/* ───────────────────────────── Vessels ───────────────────────────── */

export type VesselStatus =
  | "unknown"
  | "in_marina"
  | "away"
  | "temporary_exit"
  | "departed";

export const VESSEL_STATUSES: VesselStatus[] = [
  "unknown",
  "in_marina",
  "away",
  "temporary_exit",
  "departed",
];

export type VesselRecordType =
  | "contact"
  | "ownership"
  | "equipment"
  | "authorization";

export interface VesselRecord {
  id: number;
  recordType: VesselRecordType;
  title: string;
  subtitle: string | null;
  email: string | null;
  phone: string | null;
  startDate: string | null;
  endDate: string | null;
  details: string | null;
  createdAt: string;
}

export interface VesselListItem extends OpsBoatRef {
  owner: OpsClientRef;
  status: VesselStatus;
  currentSlip: string | null;
  lastStayEnd: string | null;
  nextArrival: string | null;
  insuranceExpiresOn: string | null;
  photoUrl: string | null;
}

export interface VesselBerthStay {
  bookingId: number;
  slipId: number | null;
  slipNumber: string | null;
  checkInDate: string;
  checkOutDate: string;
  status: string;
  totalAmount: number;
  origin: string;
}

export interface VesselProfile {
  vesselStatus: VesselStatus;
  entryDate: string | null;
  expectedExitDate: string | null;
  flagCountry: string | null;
  hullColor: string | null;
  engineDetails: string | null;
  notes: string | null;
}

export interface VesselDetail extends OpsBoatRef {
  model: string | null;
  manufacturer: string | null;
  boatTypeId: number | null;
  year: number | null;
  homeMarina: string | null;
  insuranceProvider: string | null;
  insurancePolicyNumber: string | null;
  insuranceExpiresOn: string | null;
  photoUrl: string | null;
  owner: OpsClientRef;
  profile: VesselProfile;
  records: VesselRecord[];
  stays: VesselBerthStay[];
  currentStay: VesselBerthStay | null;
  compliance: {
    insuranceExpired: boolean;
    insuranceExpiringSoon: boolean;
    docsPending: number;
    docsRejected: number;
    docsApproved: number;
  };
}

/* ─────────────────────────── Berth requests ─────────────────────────── */

export type BerthRequestStatus =
  | "pending"
  | "confirmed"
  | "waitlisted"
  | "declined"
  | "expired";

export const BERTH_REQUEST_STATUSES: BerthRequestStatus[] = [
  "pending",
  "confirmed",
  "waitlisted",
  "declined",
  "expired",
];

export type BerthRequestChannel =
  | "phone"
  | "email"
  | "website"
  | "walk_in"
  | "whatsapp"
  | "other";

export const BERTH_REQUEST_CHANNELS: BerthRequestChannel[] = [
  "phone",
  "email",
  "website",
  "walk_in",
  "whatsapp",
  "other",
];

export type ServiceChargeBasis = "fixed" | "per_day" | "per_unit";

export type BerthUtility = "electricity" | "water" | "wifi" | "pump_out";

export const BERTH_UTILITIES: BerthUtility[] = [
  "electricity",
  "water",
  "wifi",
  "pump_out",
];

export interface BerthRequestServiceLine {
  addonId: number;
  name: string;
  basis: ServiceChargeBasis;
  unitPrice: number;
  quantity: number;
  total: number;
}

export interface BerthRequestAssignment {
  id: number;
  slipId: number;
  slipNumber: string;
  fromDate: string;
  toDate: string;
  bookingId: number | null;
}

export interface BerthRequestDocument {
  id: number;
  name: string;
  status: "requested" | "received" | "approved" | "rejected";
  message: string | null;
  notifyEmail: boolean;
  notifySms: boolean;
  emailedAt: string | null;
  createdAt: string;
}

export interface BerthRequestSummary {
  publicId: string;
  requestNumber: string;
  status: BerthRequestStatus;
  channel: BerthRequestChannel;
  client: OpsClientRef;
  boat: OpsBoatRef;
  arrivalDate: string;
  departureDate: string;
  nights: number;
  assignedNights: number;
  quotedTotal: number;
  paymentStatus: "unpaid" | "deposit" | "paid";
  bookingId: number | null;
  createdAt: string;
}

export interface BerthRequestDetail extends BerthRequestSummary {
  departurePort: string | null;
  arrivalPort: string | null;
  utilities: BerthUtility[];
  services: BerthRequestServiceLine[];
  berthPricePerDay: number | null;
  paymentMethod: string | null;
  notes: string | null;
  internalNotes: string | null;
  declineReason: string | null;
  assignments: BerthRequestAssignment[];
  documents: BerthRequestDocument[];
  decidedAt: string | null;
}

/** Line total for a service on a stay of `nights` nights. */
export function serviceLineTotal(
  basis: ServiceChargeBasis,
  unitPrice: number,
  quantity: number,
  nights: number,
): number {
  const qty = Math.max(0, Number(quantity) || 0);
  const price = Math.max(0, Number(unitPrice) || 0);
  if (basis === "per_day") return roundMoney(price * qty * Math.max(1, nights));
  return roundMoney(price * qty);
}

/** Nights covered by assignment segments, clipped to the stay window. */
export function assignedNightsFor(
  segments: Array<{ fromDate: string; toDate: string }>,
  arrival: string,
  departure: string,
): number {
  const covered = new Set<string>();
  for (const seg of segments) {
    const from = seg.fromDate > arrival ? seg.fromDate : arrival;
    const to = seg.toDate < departure ? seg.toDate : departure;
    for (let d = from; d < to; d = addDaysIso(d, 1)) covered.add(d);
  }
  return covered.size;
}

/**
 * Validate split-stay segments: inside the stay, valid ranges and no two
 * segments covering the same night.
 */
export function validateAssignmentSegments(
  segments: Array<{ slipId: number; fromDate: string; toDate: string }>,
  arrival: string,
  departure: string,
): string | null {
  const sorted = [...segments].sort((a, b) => a.fromDate.localeCompare(b.fromDate));
  for (const seg of sorted) {
    if (!OPS_DATE_RE.test(seg.fromDate) || !OPS_DATE_RE.test(seg.toDate)) {
      return "invalid_dates";
    }
    if (seg.toDate <= seg.fromDate) return "invalid_range";
    if (seg.fromDate < arrival || seg.toDate > departure) return "outside_stay";
    if (!Number.isInteger(seg.slipId) || seg.slipId <= 0) return "invalid_slip";
  }
  for (let i = 1; i < sorted.length; i += 1) {
    if (sorted[i].fromDate < sorted[i - 1].toDate) return "overlap";
  }
  return null;
}

/* ───────────────────────────── Invoicing ───────────────────────────── */

export type InvoiceDocType = "invoice" | "quote" | "proforma" | "credit_note";

export const INVOICE_DOC_TYPES: InvoiceDocType[] = [
  "invoice",
  "quote",
  "proforma",
  "credit_note",
];

export type InvoiceStatus =
  | "draft"
  | "scheduled"
  | "sent"
  | "accepted"
  | "partially_paid"
  | "paid"
  | "void";

export type InvoiceSource = "manual" | "booking" | "request" | "contract";

export type InvoicePaymentMethod =
  | "cash"
  | "card"
  | "transfer"
  | "check"
  | "stripe"
  | "other";

export const INVOICE_PAYMENT_METHODS: InvoicePaymentMethod[] = [
  "transfer",
  "card",
  "cash",
  "check",
  "stripe",
  "other",
];

export interface InvoiceItemInput {
  description: string;
  quantity: number;
  unitLabel?: string | null;
  unitPrice: number;
  discountPercent?: number;
  taxRate?: number;
}

export interface InvoiceItem extends Required<Omit<InvoiceItemInput, "unitLabel">> {
  id?: number;
  unitLabel: string | null;
  lineSubtotal: number;
  lineTax: number;
  lineTotal: number;
}

export interface InvoiceTotals {
  items: InvoiceItem[];
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  total: number;
}

/** Per-line discount then tax; totals rounded to cents. */
export function computeInvoiceTotals(items: InvoiceItemInput[]): InvoiceTotals {
  let subtotal = 0;
  let discountTotal = 0;
  let taxTotal = 0;
  const lines: InvoiceItem[] = items.map((item) => {
    const quantity = Number(item.quantity) || 0;
    const unitPrice = Number(item.unitPrice) || 0;
    const discountPercent = Math.min(100, Math.max(0, Number(item.discountPercent) || 0));
    const taxRate = Math.max(0, Number(item.taxRate) || 0);
    const gross = roundMoney(quantity * unitPrice);
    const discount = roundMoney((gross * discountPercent) / 100);
    const lineSubtotal = roundMoney(gross - discount);
    const lineTax = roundMoney(lineSubtotal * taxRate);
    subtotal += gross;
    discountTotal += discount;
    taxTotal += lineTax;
    return {
      description: item.description,
      quantity,
      unitLabel: item.unitLabel ?? null,
      unitPrice,
      discountPercent,
      taxRate,
      lineSubtotal,
      lineTax,
      lineTotal: roundMoney(lineSubtotal + lineTax),
    };
  });
  subtotal = roundMoney(subtotal);
  discountTotal = roundMoney(discountTotal);
  taxTotal = roundMoney(taxTotal);
  return {
    items: lines,
    subtotal,
    discountTotal,
    taxTotal,
    total: roundMoney(subtotal - discountTotal + taxTotal),
  };
}

export interface InvoicePayment {
  id: number;
  amount: number;
  method: InvoicePaymentMethod;
  reference: string | null;
  paidOn: string;
  batchRef: string | null;
  createdAt: string;
}

export interface InvoiceSummary {
  publicId: string;
  docType: InvoiceDocType;
  docNumber: string | null;
  status: InvoiceStatus;
  source: InvoiceSource;
  client: OpsClientRef;
  boatName: string | null;
  currencyCode: string;
  issueDate: string | null;
  dueDate: string | null;
  scheduledSendOn: string | null;
  total: number;
  amountPaid: number;
  balance: number;
  overdue: boolean;
  createdAt: string;
}

export interface InvoiceDetail extends InvoiceSummary {
  boatId: number | null;
  bookingId: number | null;
  requestPublicId: string | null;
  contractPublicId: string | null;
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  notes: string | null;
  internalNotes: string | null;
  items: InvoiceItem[];
  payments: InvoicePayment[];
  sentAt: string | null;
  paidAt: string | null;
  marina: {
    id: number;
    name: string;
    address: string | null;
    city: string | null;
    country: string | null;
    contactEmail: string | null;
    contactPhone: string | null;
  };
}

export interface InvoiceListSummary {
  revenuePaid: number;
  outstanding: number;
  overdueCount: number;
  draftCount: number;
  scheduledCount: number;
}

export function isInvoiceOverdue(
  inv: { status: InvoiceStatus; dueDate: string | null; docType: InvoiceDocType },
  today: string,
): boolean {
  if (inv.docType === "quote" || inv.docType === "credit_note") return false;
  if (!inv.dueDate) return false;
  return (inv.status === "sent" || inv.status === "partially_paid") && inv.dueDate < today;
}

/* ─────────────────────── Planner: find room / sub-let ─────────────────────── */

export interface PlannerSlip {
  slipId: number;
  slipNumber: string;
  dockId: number | null;
  dockName: string | null;
  lengthMeters: number | null;
  widthMeters: number | null;
  depthMeters: number | null;
  isActive: boolean;
}

export interface PlannerOccupancy {
  slipId: number;
  bookingId: number;
  fromDate: string;
  toDate: string;
  boatName: string | null;
  boatLengthMeters: number | null;
  boatWidthMeters: number | null;
  /** Holder away + sub-let allowed for the whole window. */
  sublettable?: boolean;
}

export interface FindRoomBoat {
  lengthMeters: number;
  widthMeters?: number | null;
  draftMeters?: number | null;
}

export interface FindRoomMove {
  bookingId: number;
  boatName: string | null;
  fromSlipId: number;
  fromSlipNumber: string;
  toSlipId: number;
  toSlipNumber: string;
}

export type FindRoomProposal =
  | { kind: "direct"; slipId: number; slipNumber: string; spareMeters: number; score: number }
  | {
      kind: "moves";
      slipId: number;
      slipNumber: string;
      moves: FindRoomMove[];
      spareMeters: number;
      score: number;
    }
  | {
      kind: "join";
      slipIds: [number, number];
      slipNumbers: [string, string];
      combinedWidthMeters: number;
      score: number;
    };

function slipFits(slip: PlannerSlip, boat: FindRoomBoat, tolerance = 1): boolean {
  const len = Number(slip.lengthMeters) || 0;
  if (!len || len * tolerance < boat.lengthMeters) return false;
  const beam = Number(boat.widthMeters) || 0;
  const width = Number(slip.widthMeters) || 0;
  if (beam && width && width < beam) return false;
  const draft = Number(boat.draftMeters) || 0;
  const depth = Number(slip.depthMeters) || 0;
  if (draft && depth && depth < draft) return false;
  return true;
}

function overlapsWindow(o: { fromDate: string; toDate: string }, from: string, to: string) {
  return o.fromDate < to && o.toDate > from;
}

function freeInWindow(
  slipId: number,
  occupancy: PlannerOccupancy[],
  from: string,
  to: string,
  ignoreBookingIds: Set<number> = new Set(),
): boolean {
  return !occupancy.some(
    (o) =>
      o.slipId === slipId &&
      !o.sublettable &&
      !ignoreBookingIds.has(o.bookingId) &&
      overlapsWindow(o, from, to),
  );
}

function slipSortKey(slip: PlannerSlip): [string, number, string] {
  const num = Number((slip.slipNumber.match(/\d+/) || ["0"])[0]);
  return [slip.dockName || "", num, slip.slipNumber];
}

/** Neighbouring berths on the same dock by numeric order (A-03 ↔ A-04). */
export function neighbourPairs(slips: PlannerSlip[]): Array<[PlannerSlip, PlannerSlip]> {
  const byDock = new Map<string, PlannerSlip[]>();
  for (const s of slips) {
    if (!s.isActive) continue;
    const key = String(s.dockId ?? s.slipNumber.replace(/[\d\s-]+$/, ""));
    const list = byDock.get(key) || [];
    list.push(s);
    byDock.set(key, list);
  }
  const pairs: Array<[PlannerSlip, PlannerSlip]> = [];
  for (const list of byDock.values()) {
    list.sort((a, b) => {
      const ka = slipSortKey(a);
      const kb = slipSortKey(b);
      return ka[1] - kb[1] || ka[2].localeCompare(kb[2]);
    });
    for (let i = 1; i < list.length; i += 1) pairs.push([list[i - 1], list[i]]);
  }
  return pairs;
}

/**
 * "Find room" — berth proposals for an arriving boat over [from, to):
 *  1. direct: a free berth that fits (tightest fit first);
 *  2. moves: free a fitting berth by moving up to `maxMoves` boats to other
 *     free berths that fit them for their own stays;
 *  3. join: two free neighbouring berths whose combined width takes the beam.
 */
export function findRoomProposals(input: {
  slips: PlannerSlip[];
  occupancy: PlannerOccupancy[];
  boat: FindRoomBoat;
  from: string;
  to: string;
  maxMoves?: number;
  limit?: number;
}): FindRoomProposal[] {
  const { slips, occupancy, boat, from, to } = input;
  const maxMoves = Math.max(0, Math.min(3, input.maxMoves ?? 2));
  const limit = input.limit ?? 8;
  const active = slips.filter((s) => s.isActive);
  const proposals: FindRoomProposal[] = [];

  // 1. Direct fits.
  for (const slip of active) {
    if (!slipFits(slip, boat)) continue;
    if (!freeInWindow(slip.slipId, occupancy, from, to)) continue;
    const spare = (Number(slip.lengthMeters) || 0) - boat.lengthMeters;
    proposals.push({
      kind: "direct",
      slipId: slip.slipId,
      slipNumber: slip.slipNumber,
      spareMeters: Math.round(spare * 100) / 100,
      score: 1000 - spare,
    });
  }

  // 2. Moves: berths that fit but are blocked by boats we can relocate.
  if (maxMoves > 0) {
    for (const slip of active) {
      if (!slipFits(slip, boat)) continue;
      const blockers = occupancy.filter(
        (o) => o.slipId === slip.slipId && !o.sublettable && overlapsWindow(o, from, to),
      );
      if (!blockers.length || blockers.length > maxMoves) continue;
      const reserved = new Set<number>([slip.slipId]);
      const moves: FindRoomMove[] = [];
      let ok = true;
      for (const blocker of blockers) {
        const blockerBoat: FindRoomBoat = {
          lengthMeters: Number(blocker.boatLengthMeters) || 0,
          widthMeters: blocker.boatWidthMeters,
        };
        const target = active
          .filter(
            (t) =>
              !reserved.has(t.slipId) &&
              (blockerBoat.lengthMeters ? slipFits(t, blockerBoat) : true) &&
              freeInWindow(t.slipId, occupancy, blocker.fromDate, blocker.toDate),
          )
          .sort(
            (a, b) =>
              (Number(a.lengthMeters) || 0) - (Number(b.lengthMeters) || 0),
          )[0];
        if (!target) {
          ok = false;
          break;
        }
        reserved.add(target.slipId);
        moves.push({
          bookingId: blocker.bookingId,
          boatName: blocker.boatName,
          fromSlipId: slip.slipId,
          fromSlipNumber: slip.slipNumber,
          toSlipId: target.slipId,
          toSlipNumber: target.slipNumber,
        });
      }
      if (!ok) continue;
      const spare = (Number(slip.lengthMeters) || 0) - boat.lengthMeters;
      proposals.push({
        kind: "moves",
        slipId: slip.slipId,
        slipNumber: slip.slipNumber,
        moves,
        spareMeters: Math.round(spare * 100) / 100,
        score: 500 - moves.length * 100 - spare,
      });
    }
  }

  // 3. Joins: only when the beam doesn't fit any single free berth.
  const beam = Number(boat.widthMeters) || 0;
  if (beam) {
    for (const [a, b] of neighbourPairs(active)) {
      const width = (Number(a.widthMeters) || 0) + (Number(b.widthMeters) || 0);
      const length = Math.min(Number(a.lengthMeters) || 0, Number(b.lengthMeters) || 0);
      if (width < beam || length < boat.lengthMeters) continue;
      if (slipFits(a, boat) || slipFits(b, boat)) continue;
      if (!freeInWindow(a.slipId, occupancy, from, to)) continue;
      if (!freeInWindow(b.slipId, occupancy, from, to)) continue;
      proposals.push({
        kind: "join",
        slipIds: [a.slipId, b.slipId],
        slipNumbers: [a.slipNumber, b.slipNumber],
        combinedWidthMeters: Math.round(width * 100) / 100,
        score: 300 - (width - beam),
      });
    }
  }

  return proposals.sort((x, y) => y.score - x.score).slice(0, limit);
}

export interface BerthAbsence {
  id: number;
  slipId: number;
  slipNumber: string;
  contractPublicId: string | null;
  bookingId: number | null;
  holderName: string | null;
  boatName: string | null;
  fromDate: string;
  toDate: string;
  reason: string | null;
  allowSublet: boolean;
  /** Nights in the absence already sub-let via CRM bookings. */
  sublets: Array<{ bookingId: number; fromDate: string; toDate: string; guestName: string | null }>;
}

/** Free sub-let gaps inside an absence (absence minus sub-let bookings). */
export function subletGaps(
  absence: Pick<BerthAbsence, "fromDate" | "toDate" | "sublets">,
): Array<{ fromDate: string; toDate: string; nights: number }> {
  const taken = [...absence.sublets].sort((a, b) => a.fromDate.localeCompare(b.fromDate));
  const gaps: Array<{ fromDate: string; toDate: string; nights: number }> = [];
  let cursor = absence.fromDate;
  for (const s of taken) {
    const start = s.fromDate > absence.fromDate ? s.fromDate : absence.fromDate;
    if (start > cursor) {
      gaps.push({ fromDate: cursor, toDate: start, nights: nightsBetween(cursor, start) });
    }
    if (s.toDate > cursor) cursor = s.toDate;
  }
  if (cursor < absence.toDate) {
    gaps.push({
      fromDate: cursor,
      toDate: absence.toDate,
      nights: nightsBetween(cursor, absence.toDate),
    });
  }
  return gaps;
}

/* ───────────────────────────── Staff ───────────────────────────── */

export type StaffAbsenceType = "vacation" | "sick_leave" | "training" | "personal" | "other";

export const STAFF_ABSENCE_TYPES: StaffAbsenceType[] = [
  "vacation",
  "sick_leave",
  "training",
  "personal",
  "other",
];

export type StaffAbsenceStatus = "pending" | "approved" | "rejected";

export interface StaffAbsence {
  id: number;
  hostId: number;
  hostName: string;
  absenceType: StaffAbsenceType;
  fromDate: string;
  toDate: string;
  days: number;
  reason: string | null;
  status: StaffAbsenceStatus;
  reviewedByName: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface StaffMember {
  hostId: number;
  fullName: string;
  email: string;
  phone: string | null;
  role: "primary" | "manager" | "staff";
  avatarUrl: string | null;
  absentToday: boolean;
  openTasks: number;
  absenceSummary: { total: number; pending: number; approved: number; rejected: number };
}

/** Inclusive day count for staff absences. */
export function absenceDays(from: string, to: string): number {
  return nightsBetween(from, to) + 1;
}

export type TaskRecurrenceFrequency = "daily" | "weekly" | "monthly";

export interface TaskRecurrence {
  id: number;
  frequency: TaskRecurrenceFrequency;
  intervalCount: number;
  nextRunOn: string;
  endsOn: string | null;
  isActive: boolean;
}

/** Next occurrence date; monthly clamps to the month's last day. */
export function nextRecurrenceDate(
  from: string,
  frequency: TaskRecurrenceFrequency,
  interval = 1,
): string {
  const n = Math.max(1, Math.trunc(interval) || 1);
  if (frequency === "daily") return addDaysIso(from, n);
  if (frequency === "weekly") return addDaysIso(from, 7 * n);
  const [y, m, d] = from.split("-").map(Number);
  const target = new Date(Date.UTC(y, m - 1 + n, 1));
  const lastDay = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0),
  ).getUTCDate();
  target.setUTCDate(Math.min(d, lastDay));
  return target.toISOString().slice(0, 10);
}

/* ───────────────────────────── Contracts ───────────────────────────── */

export type ContractStatus = "draft" | "booked" | "active" | "ended" | "cancelled";

export const CONTRACT_STATUSES: ContractStatus[] = [
  "draft",
  "booked",
  "active",
  "ended",
  "cancelled",
];

export type ContractType = "annual" | "seasonal" | "monthly" | "custom";

export const CONTRACT_TYPES: ContractType[] = ["annual", "seasonal", "monthly", "custom"];

export type ContractBillingCycle = "one_time" | "monthly" | "quarterly" | "annual";

export const CONTRACT_BILLING_CYCLES: ContractBillingCycle[] = [
  "one_time",
  "monthly",
  "quarterly",
  "annual",
];

export interface ContractSummary {
  publicId: string;
  contractNumber: string;
  status: ContractStatus;
  contractType: ContractType;
  client: OpsClientRef;
  boat: OpsBoatRef;
  slipId: number | null;
  slipNumber: string | null;
  startDate: string;
  endDate: string;
  priceTotal: number;
  billingCycle: ContractBillingCycle;
  dueReminders: number;
  createdAt: string;
}

export interface ContractEvent {
  id: number;
  eventType: string;
  hostName: string | null;
  payload: Record<string, unknown> | null;
  createdAt: string;
}

export interface ContractReminder {
  id: number;
  remindOn: string;
  message: string;
  isDone: boolean;
  createdAt: string;
}

export interface ContractDetail extends ContractSummary {
  language: string;
  policyNote: string | null;
  contractNotes: string | null;
  internalNotes: string | null;
  contractDate: string | null;
  signedByHostId: number | null;
  signedByName: string | null;
  bookingId: number | null;
  events: ContractEvent[];
  reminders: ContractReminder[];
  temporaryExits: BerthAbsence[];
  billing: { invoiced: number; paid: number; balance: number; invoiceCount: number };
}

/** Number of billing periods in a contract window. */
export function contractInstallments(
  start: string,
  end: string,
  cycle: ContractBillingCycle,
): number {
  if (cycle === "one_time") return 1;
  const months = Math.max(1, Math.round(nightsBetween(start, end) / 30.4375));
  if (cycle === "monthly") return months;
  if (cycle === "quarterly") return Math.max(1, Math.ceil(months / 3));
  return Math.max(1, Math.ceil(months / 12));
}

/** Format sequential document numbers, e.g. REQ-2026-0042. */
export function formatDocNumber(prefix: string, year: number, value: number): string {
  return `${prefix}-${year}-${String(value).padStart(4, "0")}`;
}
