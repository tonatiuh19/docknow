import { useEffect, useState } from "react";
import { format, parseISO } from "date-fns";
import {
  Anchor,
  Building2,
  CalendarDays,
  CreditCard,
  Download,
  FileText,
  Mail,
  Phone,
  Ship,
  ShieldCheck,
  User,
} from "lucide-react";
import {
  crewDisplayName,
  fmmStatusColor,
  type FmmConciergeSession,
  type FmmConciergeStatus,
} from "@shared/fmm";
import { bookingStatusTone } from "@shared/hostDashboard";
import {
  countMissingDocReviewItems,
  countSubmittedPendingDocReviewItems,
} from "@shared/bookingReview";
import AdminSidePanel, {
  AdminEmptyState,
  AdminInfoRow,
  AdminPanelSection,
} from "@/components/admin/AdminSidePanel";
import DocumentReviewPanel from "@/components/admin/DocumentReviewPanel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FmmWizardSkeleton, InlineSpinnerSkeleton } from "@/components/ui/page-skeletons";
import { cn } from "@/lib/utils";
import { toPublicCdnUrl } from "@/lib/cdnUpload";
import type { DocReviewItemResponse } from "@shared/api";
import type { HostSubmissionUpload } from "@/store/slices/adminBookingsSlice";
import { useAppLocale } from "@/i18n/useAppLocale";
import { dateFnsLocaleFor } from "@/i18n/format";
import type { TFunction } from "i18next";

export interface BookingDetailRecord {
  id: number;
  slip_number: string | null;
  marina_name: string;
  marina_city: string | null;
  guest_name: string;
  guest_email: string;
  guest_phone: string | null;
  boat_name: string | null;
  boat_type: string | null;
  boat_length: number | null;
  boat_width?: number | null;
  boat_draft?: number | null;
  pricing_model?: string | null;
  pricing_revision_status?: string | null;
  previous_total_amount?: number | null;
  pricing_revision_note?: string | null;
  check_in_date: string;
  check_out_date: string;
  total_days: number;
  total_amount: number;
  status: string;
  requires_approval: number;
  has_pending_conflict?: number;
  approved_at: string | null;
  pre_checkout_completed: number;
  pre_checkout_completed_at: string | null;
  total_submissions: number;
  completed_submissions: number;
  fmm_status?: string | null;
  fmm_port_code?: string | null;
  fmm_inm_email?: string | null;
  booking_origin?: string | null;
  created_at: string;
}

const fmmBadgeClasses: Record<"green" | "yellow" | "red" | "gray", string> = {
  green: "bg-accent/10 text-accent border-accent/30",
  yellow: "bg-secondary text-secondary-foreground border-border",
  red: "bg-destructive/10 text-destructive border-destructive/30",
  gray: "bg-muted text-muted-foreground border-border",
};

function fmmStatusT(t: TFunction, status: string): string {
  const map: Record<string, string> = {
    draft: t("status.fmm.inProgress"),
    payment_pending: t("status.fmm.paymentPending"),
    manifest_ready: t("status.fmm.manifestReady"),
    submitted: t("status.fmm.submitted"),
    authorized: t("status.fmm.authorized"),
    fmm_ready: t("status.fmm.fmmReady"),
    expired: t("status.fmm.expired"),
  };
  return map[status] ?? status;
}

function bookingStatusT(t: TFunction, status: string): string {
  const known = [
    "confirmed",
    "pending_approval",
    "pending",
    "cancelled",
    "completed",
  ];
  if (known.includes(status)) {
    return t(`status.booking.${status}`);
  }
  return status.replace(/_/g, " ");
}

function FmmStatusBadge({
  status,
  t,
}: {
  status?: string | null;
  t: TFunction;
}) {
  if (!status) return null;
  const color = fmmStatusColor(status as FmmConciergeStatus);
  const label = fmmStatusT(t, status);
  return (
    <Badge className={`border ${fmmBadgeClasses[color]}`}>
      <ShieldCheck className="mr-1 h-3 w-3" />
      {label}
    </Badge>
  );
}

interface BookingDetailPanelProps {
  open: boolean;
  onClose: () => void;
  booking: BookingDetailRecord | null;
  fmmSession: FmmConciergeSession | null;
  fmmLoading: boolean;
  uploadedFiles: Array<HostSubmissionUpload & { step_name?: string }>;
  submissionsLoading: boolean;
  submissionsError: string | null;
  reviewItems: DocReviewItemResponse[];
  reviewItemsLoading: boolean;
  reviewItemsError: string | null;
  reviewingItemId: string | null;
  canConfirmBooking: boolean;
  confirmingBooking: boolean;
  confirmBookingError: string | null;
  onReview: (payload: {
    itemType: "file" | "field";
    itemId: number;
    action: "approve" | "reject";
    note?: string;
    rejectionReason?: string;
    expiresAt?: string | null;
  }) => void;
  onConfirmAndCharge: () => void;
  onDownloadFmm: () => void;
  onSendDocumentReminder?: () => void;
  sendingDocumentReminder?: boolean;
  documentReminderError?: string | null;
  documentReminderSuccess?: string | null;
  marinaSlips?: Array<{ id: number; slip_number: string }>;
  onAssignSlip?: (slipId: number) => void;
  assigningSlip?: boolean;
  postStayCharges?: Array<{
    id: number;
    charge_type: string;
    description: string;
    amount_usd: number;
    created_at: string;
  }>;
  onAddPostStayCharge?: (payload: {
    chargeType: "electricity" | "other";
    description: string;
    amountUsd: number;
  }) => void;
  addingPostStayCharge?: boolean;
  onRevisePricing?: (payload: {
    lengthMeters?: number;
    widthMeters?: number;
    draftMeters?: number;
    note?: string;
  }) => void;
  revisingPricing?: boolean;
}

export default function BookingDetailPanel({
  open,
  onClose,
  booking,
  fmmSession,
  fmmLoading,
  uploadedFiles,
  submissionsLoading,
  submissionsError,
  reviewItems,
  reviewItemsLoading,
  reviewItemsError,
  reviewingItemId,
  canConfirmBooking,
  confirmingBooking,
  confirmBookingError,
  onReview,
  onConfirmAndCharge,
  onDownloadFmm,
  onSendDocumentReminder,
  sendingDocumentReminder,
  documentReminderError,
  documentReminderSuccess,
  marinaSlips,
  onAssignSlip,
  assigningSlip,
  postStayCharges,
  onAddPostStayCharge,
  addingPostStayCharge,
  onRevisePricing,
  revisingPricing,
}: BookingDetailPanelProps) {
  const {
    t,
    appLocale,
    formatAdminDate,
    formatAdminDateTime,
    formatDashboardCurrencyPrecise,
  } = useAppLocale();
  const dateFnsLocale = dateFnsLocaleFor(appLocale);
  const [assignSlipId, setAssignSlipId] = useState("");
  const [reviseLength, setReviseLength] = useState("");
  const [reviseWidth, setReviseWidth] = useState("");
  const [reviseDraft, setReviseDraft] = useState("");
  const [reviseNote, setReviseNote] = useState("");
  const [chargeDescription, setChargeDescription] = useState("");
  const [chargeAmount, setChargeAmount] = useState("");
  const [chargeType, setChargeType] = useState<"electricity" | "other">(
    "electricity",
  );

  useEffect(() => {
    if (!booking) return;
    setReviseLength(
      booking.boat_length != null ? String(booking.boat_length) : "",
    );
    setReviseWidth(
      booking.boat_width != null ? String(booking.boat_width) : "",
    );
    setReviseDraft(
      booking.boat_draft != null ? String(booking.boat_draft) : "",
    );
    setReviseNote("");
  }, [booking?.id, booking?.boat_length, booking?.boat_width, booking?.boat_draft]);

  if (!booking) return null;

  const preCheckoutPct =
    booking.total_submissions > 0
      ? Math.round(
          (booking.completed_submissions / booking.total_submissions) * 100,
        )
      : 0;

  const pendingReviewCount = countSubmittedPendingDocReviewItems(reviewItems);
  const missingUploadCount = countMissingDocReviewItems(reviewItems);

  return (
    <AdminSidePanel
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={t("admin.bookings.detail.title", { id: booking.id })}
      description={booking.guest_name}
      width="wide"
      badges={
        <>
          <Badge
            variant="outline"
            className={cn("capitalize", bookingStatusTone(booking.status))}
          >
            {bookingStatusT(t, booking.status)}
          </Badge>
          {booking.booking_origin === "crm" && (
            <Badge variant="secondary">{t("status.booking.manual")}</Badge>
          )}
          {booking.status === "pending_approval" &&
            booking.has_pending_conflict === 1 && (
              <Badge variant="outline" className="border-border">
                {t("status.booking.overlapConflict")}
              </Badge>
            )}
          <FmmStatusBadge status={booking.fmm_status} t={t} />
        </>
      }
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
          <Button variant="outline" onClick={onClose}>
            {t("admin.bookings.detail.close")}
          </Button>
          {booking.status === "pending_approval" && (
            <Button
              disabled={!canConfirmBooking || confirmingBooking}
              onClick={onConfirmAndCharge}
            >
              {confirmingBooking
                ? t("admin.bookings.detail.chargingGuest")
                : t("admin.bookings.detail.confirmAndCharge")}
            </Button>
          )}
        </div>
      }
    >
      <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 sm:p-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {t("admin.bookings.detail.totalAmount")}
            </p>
            <p className="text-3xl font-bold text-foreground">
              {formatDashboardCurrencyPrecise(booking.total_amount || 0)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {t("admin.bookings.detail.bookedAt", {
                date: formatAdminDateTime(booking.created_at),
              })}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm font-semibold text-foreground">
              {format(parseISO(booking.check_in_date), "MMM d", {
                locale: dateFnsLocale,
              })}
              {" – "}
              {format(parseISO(booking.check_out_date), "MMM d, yyyy", {
                locale: dateFnsLocale,
              })}
            </p>
            <p className="text-xs text-muted-foreground">
              {t("admin.bookings.detail.nights", { count: booking.total_days })}
            </p>
          </div>
        </div>
      </div>

      {booking.status === "pending_approval" && (
        <AdminPanelSection
          title={t("admin.bookings.detail.actionRequired")}
          description={
            canConfirmBooking
              ? t("admin.bookings.detail.readyToConfirm")
              : missingUploadCount > 0
                ? t("admin.bookings.detail.documentsMissing", {
                    count: missingUploadCount,
                  })
                : t("admin.bookings.detail.documentsAwaiting", {
                    count: pendingReviewCount,
                  })
          }
          icon={<ShieldCheck className="h-4 w-4" />}
        >
          {confirmBookingError && (
            <p className="mb-3 text-sm text-destructive">{confirmBookingError}</p>
          )}
          <Button
            className="w-full sm:w-auto"
            disabled={!canConfirmBooking || confirmingBooking}
            onClick={onConfirmAndCharge}
          >
            {confirmingBooking
              ? t("admin.bookings.detail.processing")
              : t("admin.bookings.detail.confirmAndCharge")}
          </Button>
        </AdminPanelSection>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <AdminPanelSection
          title={t("admin.bookings.detail.guest")}
          icon={<User className="h-4 w-4" />}
        >
          <AdminInfoRow
            label={t("admin.bookings.detail.name")}
            value={booking.guest_name}
          />
          <AdminInfoRow
            label={t("admin.bookings.detail.email")}
            value={
              <span className="inline-flex items-center gap-1.5 font-normal">
                <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                {booking.guest_email}
              </span>
            }
          />
          <AdminInfoRow
            label={t("admin.bookings.detail.phone")}
            value={
              booking.guest_phone ? (
                <span className="inline-flex items-center gap-1.5 font-normal">
                  <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                  {booking.guest_phone}
                </span>
              ) : (
                t("admin.bookings.detail.notProvided")
              )
            }
          />
        </AdminPanelSection>

        <AdminPanelSection
          title={t("admin.bookings.detail.vessel")}
          icon={<Ship className="h-4 w-4" />}
        >
          <AdminInfoRow
            label={t("admin.bookings.detail.boat")}
            value={booking.boat_name || t("admin.bookings.detail.notSpecified")}
            subValue={
              booking.boat_type || booking.boat_length
                ? `${booking.boat_type || t("admin.bookings.detail.typeUnknown")}${booking.boat_length ? ` · ${booking.boat_length}m` : ""}`
                : undefined
            }
          />
        </AdminPanelSection>

        <AdminPanelSection
          title={t("admin.bookings.detail.marinaAndSlip")}
          icon={<Building2 className="h-4 w-4" />}
        >
          <AdminInfoRow
            label={t("admin.bookings.detail.marina")}
            value={booking.marina_name}
            subValue={booking.marina_city || undefined}
          />
          <AdminInfoRow
            label={t("admin.bookings.detail.slip")}
            value={
              booking.slip_number
                ? t("admin.bookings.detail.slipAssigned", {
                    number: booking.slip_number,
                  })
                : t("admin.bookings.detail.notAssignedYet")
            }
          />
          {onAssignSlip && marinaSlips && marinaSlips.length > 0 && (
            <div className="mt-3 space-y-2 rounded-xl border border-border p-3">
              <Label className="text-xs text-muted-foreground">
                {t("admin.bookings.detail.assignMuelle")}
              </Label>
              <div className="flex gap-2">
                <Select value={assignSlipId} onValueChange={setAssignSlipId}>
                  <SelectTrigger className="flex-1">
                    <SelectValue
                      placeholder={t("admin.bookings.detail.selectSlip")}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {marinaSlips.map((s) => (
                      <SelectItem key={s.id} value={String(s.id)}>
                        {s.slip_number}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  size="sm"
                  disabled={!assignSlipId || assigningSlip}
                  onClick={() => onAssignSlip(Number(assignSlipId))}
                >
                  {t("admin.bookings.detail.assign")}
                </Button>
              </div>
            </div>
          )}
        </AdminPanelSection>

        {(onAddPostStayCharge || (postStayCharges && postStayCharges.length > 0)) && (
          <AdminPanelSection
            title={t("admin.bookings.detail.postStayCharges")}
            description={t("admin.bookings.detail.postStayDescription")}
            icon={<CreditCard className="h-4 w-4" />}
          >
            {postStayCharges && postStayCharges.length > 0 && (
              <div className="space-y-2 mb-3">
                {postStayCharges.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm"
                  >
                    <div>
                      <p className="font-medium text-foreground">{c.description}</p>
                      <p className="text-xs text-muted-foreground capitalize">
                        {c.charge_type === "electricity"
                          ? t("status.postStayCharge.electricity")
                          : t("status.postStayCharge.other")}
                      </p>
                    </div>
                    <span className="font-semibold">
                      {formatDashboardCurrencyPrecise(c.amount_usd)}
                    </span>
                  </div>
                ))}
              </div>
            )}
            {onAddPostStayCharge && (
              <div className="space-y-2 rounded-xl border border-border p-3">
                <Select
                  value={chargeType}
                  onValueChange={(v) =>
                    setChargeType(v as "electricity" | "other")
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="electricity">
                      {t("status.postStayCharge.electricity")}
                    </SelectItem>
                    <SelectItem value="other">
                      {t("status.postStayCharge.other")}
                    </SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  placeholder={t("admin.bookings.detail.description")}
                  value={chargeDescription}
                  onChange={(e) => setChargeDescription(e.target.value)}
                />
                <Input
                  type="number"
                  step="0.01"
                  placeholder={t("admin.bookings.detail.amountUsd")}
                  value={chargeAmount}
                  onChange={(e) => setChargeAmount(e.target.value)}
                />
                <Button
                  size="sm"
                  className="w-full"
                  disabled={addingPostStayCharge}
                  onClick={() => {
                    const amount = Number(chargeAmount);
                    if (!chargeDescription.trim() || !Number.isFinite(amount))
                      return;
                    onAddPostStayCharge({
                      chargeType,
                      description: chargeDescription.trim(),
                      amountUsd: amount,
                    });
                    setChargeDescription("");
                    setChargeAmount("");
                  }}
                >
                  {t("admin.bookings.detail.addCharge")}
                </Button>
              </div>
            )}
          </AdminPanelSection>
        )}

        {booking.pricing_model === "per_foot_tiered" &&
          booking.status === "pending_approval" &&
          onRevisePricing && (
            <AdminPanelSection
              title={t("pricing.revisePricingTitle")}
              description={t("pricing.revisePricingDescription")}
              icon={<Ship className="h-4 w-4" />}
            >
              {booking.pricing_revision_status === "pending_guest" && (
                <p className="mb-3 text-sm text-muted-foreground">
                  {t("pricing.revisePricingPending", {
                    previous: Number(booking.previous_total_amount || 0).toFixed(2),
                    current: Number(booking.total_amount).toFixed(2),
                  })}
                </p>
              )}
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <Label className="text-xs">{t("pricing.lengthLabel")} (m)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    className="mt-1"
                    value={reviseLength}
                    onChange={(e) => setReviseLength(e.target.value)}
                  />
                </div>
                <div>
                  <Label className="text-xs">{t("pricing.beamLabel")} (m)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    className="mt-1"
                    value={reviseWidth}
                    onChange={(e) => setReviseWidth(e.target.value)}
                  />
                </div>
                <div>
                  <Label className="text-xs">{t("pricing.draftLabel")} (m)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    className="mt-1"
                    value={reviseDraft}
                    onChange={(e) => setReviseDraft(e.target.value)}
                  />
                </div>
              </div>
              <div className="mt-2">
                <Label className="text-xs">{t("pricing.revisePricingNote")}</Label>
                <Input
                  className="mt-1"
                  value={reviseNote}
                  onChange={(e) => setReviseNote(e.target.value)}
                />
              </div>
              <Button
                size="sm"
                className="mt-3"
                disabled={revisingPricing}
                onClick={() =>
                  onRevisePricing({
                    lengthMeters: reviseLength ? Number(reviseLength) : undefined,
                    widthMeters: reviseWidth ? Number(reviseWidth) : undefined,
                    draftMeters: reviseDraft ? Number(reviseDraft) : undefined,
                    note: reviseNote.trim() || undefined,
                  })
                }
              >
                {revisingPricing
                  ? t("admin.bookings.detail.reQuoting")
                  : t("pricing.revisePricingSubmit")}
              </Button>
            </AdminPanelSection>
          )}

        <AdminPanelSection
          title={t("admin.bookings.detail.stayAndStatus")}
          icon={<CalendarDays className="h-4 w-4" />}
        >
          <AdminInfoRow
            label={t("admin.bookings.detail.dates")}
            value={`${formatAdminDate(booking.check_in_date, "PPP")} – ${formatAdminDate(booking.check_out_date, "PPP")}`}
          />
          <AdminInfoRow
            label={t("admin.bookings.detail.approval")}
            value={
              booking.requires_approval
                ? booking.approved_at
                  ? t("admin.bookings.detail.approvedAt", {
                      date: formatAdminDateTime(booking.approved_at),
                    })
                  : t("admin.bookings.detail.pendingHostApproval")
                : t("admin.bookings.detail.notRequired")
            }
          />
        </AdminPanelSection>
      </div>

      <AdminPanelSection
        title={t("admin.bookings.detail.preCheckoutProgress")}
        description={t("admin.bookings.detail.preCheckoutDescription")}
        icon={<FileText className="h-4 w-4" />}
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              {booking.pre_checkout_completed
                ? t("admin.bookings.detail.completed")
                : t("admin.bookings.detail.inProgress")}
            </span>
            <span className="font-medium text-foreground">
              {t("admin.bookings.detail.submissions", {
                completed: booking.completed_submissions,
                total: booking.total_submissions,
              })}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${preCheckoutPct}%` }}
            />
          </div>
          {booking.fmm_status && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <FmmStatusBadge status={booking.fmm_status} t={t} />
              {booking.fmm_port_code && (
                <span className="text-xs text-muted-foreground">
                  {t("admin.bookings.detail.port", {
                    code: booking.fmm_port_code,
                  })}
                </span>
              )}
            </div>
          )}
        </div>
      </AdminPanelSection>

      <AdminPanelSection
        title={t("admin.bookings.detail.fmmSection")}
        description={t("admin.bookings.detail.fmmDescription")}
        icon={<Anchor className="h-4 w-4" />}
        action={
          fmmSession?.crew?.length ? (
            <Button type="button" variant="outline" size="sm" onClick={onDownloadFmm}>
              <Download className="mr-1.5 h-3.5 w-3.5" />
              {t("admin.bookings.detail.downloadPdf")}
            </Button>
          ) : undefined
        }
      >
        {fmmLoading ? (
          <FmmWizardSkeleton />
        ) : !fmmSession?.crew?.length ? (
          <AdminEmptyState
            icon={<Anchor className="h-5 w-5" />}
            title={t("admin.bookings.detail.noFmmTitle")}
            description={t("admin.bookings.detail.noFmmDescription")}
          />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-left text-xs text-muted-foreground">
                  <th className="px-3 py-2">
                    {t("admin.bookings.detail.crewTable.name")}
                  </th>
                  <th className="px-3 py-2">
                    {t("admin.bookings.detail.crewTable.passport")}
                  </th>
                  <th className="px-3 py-2">
                    {t("admin.bookings.detail.crewTable.nationality")}
                  </th>
                  <th className="px-3 py-2">
                    {t("admin.bookings.detail.crewTable.role")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {fmmSession.crew.map((member, index) => (
                  <tr
                    key={member.id || index}
                    className="border-b border-border last:border-0"
                  >
                    <td className="px-3 py-2.5 font-medium text-foreground">
                      {crewDisplayName(member)}
                    </td>
                    <td className="px-3 py-2.5 text-foreground/80">
                      {member.passport_number}
                    </td>
                    <td className="px-3 py-2.5 text-foreground/80">
                      {member.nationality}
                    </td>
                    <td className="px-3 py-2.5 capitalize text-foreground/80">
                      {member.role}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminPanelSection>

      <AdminPanelSection
        title={t("admin.bookings.detail.uploadedFiles")}
        description={t("admin.bookings.detail.uploadedFilesDescription")}
        icon={<FileText className="h-4 w-4" />}
      >
        {submissionsLoading ? (
          <InlineSpinnerSkeleton lines={2} />
        ) : submissionsError ? (
          <p className="text-sm text-destructive">{submissionsError}</p>
        ) : uploadedFiles.length === 0 ? (
          <AdminEmptyState
            icon={<FileText className="h-5 w-5" />}
            title={t("admin.bookings.detail.noFilesTitle")}
            description={t("admin.bookings.detail.noFilesDescription")}
          />
        ) : (
          <div className="space-y-2">
            {uploadedFiles.map((file) => (
              <a
                key={`${file.id}-${file.file_path}`}
                href={toPublicCdnUrl(file.file_path)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 rounded-xl border border-border px-3 py-2.5 transition-colors hover:border-primary/30 hover:bg-primary/5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">
                    {file.file_name}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {file.step_name || t("admin.bookings.detail.preCheckoutStep")}
                    {file.field_label ? ` · ${file.field_label}` : ""}
                  </p>
                </div>
                <FileText className="h-4 w-4 shrink-0 text-primary" />
              </a>
            ))}
          </div>
        )}
      </AdminPanelSection>

      <AdminPanelSection
        title={t("admin.bookings.detail.documentReview")}
        description={
          missingUploadCount > 0
            ? t("status.docReview.missingAwaiting", {
                count: missingUploadCount,
                pending: pendingReviewCount,
              })
            : pendingReviewCount > 0
              ? t("status.docReview.itemsAwaiting", {
                  count: pendingReviewCount,
                })
              : t("status.docReview.allReviewed")
        }
        icon={<ShieldCheck className="h-4 w-4" />}
      >
        <DocumentReviewPanel
          items={reviewItems}
          loading={reviewItemsLoading}
          error={reviewItemsError}
          reviewingItemId={reviewingItemId}
          onReview={onReview}
          onSendReminder={onSendDocumentReminder}
          sendingReminder={sendingDocumentReminder}
          reminderError={documentReminderError}
          reminderSuccess={documentReminderSuccess}
        />
      </AdminPanelSection>

      <AdminPanelSection
        title={t("admin.bookings.detail.payment")}
        icon={<CreditCard className="h-4 w-4" />}
      >
        <AdminInfoRow
          label={t("admin.bookings.detail.totalCharged")}
          value={formatDashboardCurrencyPrecise(booking.total_amount || 0)}
          subValue={t("admin.bookings.detail.createdAt", {
            date: formatAdminDateTime(booking.created_at),
          })}
        />
      </AdminPanelSection>
    </AdminSidePanel>
  );
}
