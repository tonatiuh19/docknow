import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FileText, Ship } from "lucide-react";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminSectionCard from "@/components/admin/AdminSectionCard";
import DocumentReviewPanel from "@/components/admin/DocumentReviewPanel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAppLocale } from "@/i18n/useAppLocale";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  clearHostReviewItems,
  fetchHostBookings,
  fetchHostReviewItems,
  reviewHostBookingItem,
  sendHostDocumentReminder,
} from "@/store/slices/adminBookingsSlice";
import { selectSelectedPortalMarina } from "@/store/slices/hostPortalSlice";

/** Guest arrival document review inbox (choice 3C). */
export default function GuestDocumentReviewPage() {
  const { t } = useAppLocale();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const portalMarina = useAppSelector(selectSelectedPortalMarina);
  const {
    bookings,
    isLoading,
    error,
    reviewItems,
    reviewItemsLoading,
    reviewItemsError,
    reviewingItemId,
    sendingDocumentReminder,
    documentReminderError,
    documentReminderSuccess,
  } = useAppSelector((state) => state.adminBookings);
  const [selectedBookingId, setSelectedBookingId] = useState<number | null>(
    null,
  );

  useEffect(() => {
    void dispatch(
      fetchHostBookings(
        portalMarina?.id ? { marinaId: portalMarina.id } : undefined,
      ),
    );
  }, [dispatch, portalMarina?.id]);

  const reviewCandidates = useMemo(() => {
    const scoped = portalMarina
      ? bookings.filter((b) => b.marina_id === portalMarina.id)
      : bookings;
    return scoped
      .filter(
        (b) =>
          b.status === "pending_approval" || Number(b.total_submissions) > 0,
      )
      .sort((a, b) => {
        if (a.status === "pending_approval" && b.status !== "pending_approval") {
          return -1;
        }
        if (b.status === "pending_approval" && a.status !== "pending_approval") {
          return 1;
        }
        return String(b.check_in_date).localeCompare(String(a.check_in_date));
      });
  }, [bookings, portalMarina]);

  useEffect(() => {
    if (
      selectedBookingId &&
      !reviewCandidates.some((b) => b.id === selectedBookingId)
    ) {
      setSelectedBookingId(null);
      dispatch(clearHostReviewItems());
    }
  }, [dispatch, reviewCandidates, selectedBookingId]);

  useEffect(() => {
    if (!selectedBookingId) {
      dispatch(clearHostReviewItems());
      return;
    }
    void dispatch(fetchHostReviewItems(selectedBookingId));
  }, [dispatch, selectedBookingId]);

  const selectedBooking = reviewCandidates.find(
    (b) => b.id === selectedBookingId,
  );

  return (
    <AdminLayout>
      <div className="space-y-4">
        <AdminPageHeader
          title={t("admin.nav.documents.guestReview")}
          description={t("admin.nav.documents.guestReviewDescription")}
          icon={FileText}
        />
        <AdminErrorMessage error={error} />

        {!portalMarina ? (
          <AdminSectionCard>
            <p className="text-sm text-muted-foreground">
              {t("admin.nav.myMarina.selectMarinaFirst")}
            </p>
          </AdminSectionCard>
        ) : (
          <div className="grid gap-4 lg:grid-cols-[minmax(260px,340px)_minmax(0,1fr)]">
            <AdminSectionCard
              title={t("admin.nav.documents.queueTitle")}
              description={t("admin.nav.documents.queueDescription", {
                count: reviewCandidates.length,
              })}
            >
              {isLoading && reviewCandidates.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {t("common.loading")}
                </p>
              ) : reviewCandidates.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {t("admin.nav.documents.queueEmpty")}
                </p>
              ) : (
                <ul className="space-y-2">
                  {reviewCandidates.map((booking) => {
                    const active = booking.id === selectedBookingId;
                    return (
                      <li key={booking.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedBookingId(booking.id)}
                          className={cn(
                            "w-full rounded-xl border px-3 py-3 text-left transition-colors",
                            active
                              ? "border-primary/40 bg-primary/5"
                              : "border-border bg-card hover:bg-muted/40",
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-foreground">
                                {booking.guest_name}
                              </p>
                              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                {booking.boat_name || t("admin.bookings.detail.boat")} ·{" "}
                                {booking.check_in_date}
                              </p>
                            </div>
                            {booking.status === "pending_approval" ? (
                              <Badge variant="secondary" className="shrink-0">
                                {t("status.booking.pending_approval")}
                              </Badge>
                            ) : null}
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </AdminSectionCard>

            <AdminSectionCard
              title={
                selectedBooking
                  ? t("admin.nav.documents.reviewForGuest", {
                      name: selectedBooking.guest_name,
                    })
                  : t("admin.nav.documents.pickBooking")
              }
              description={
                selectedBooking
                  ? `${selectedBooking.marina_name}${
                      selectedBooking.slip_number
                        ? ` · ${selectedBooking.slip_number}`
                        : ""
                    }`
                  : undefined
              }
              toolbar={
                selectedBooking ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="gap-1.5"
                    onClick={() => {
                      navigate("/admin/bookings");
                    }}
                  >
                    <Ship className="h-3.5 w-3.5" />
                    {t("admin.nav.documents.openBooking")}
                  </Button>
                ) : null
              }
            >
              {!selectedBooking ? (
                <p className="text-sm text-muted-foreground">
                  {t("admin.nav.documents.pickBookingHint")}
                </p>
              ) : (
                <DocumentReviewPanel
                  items={reviewItems}
                  loading={reviewItemsLoading}
                  error={reviewItemsError}
                  reviewingItemId={reviewingItemId}
                  onReview={(payload) => {
                    void dispatch(
                      reviewHostBookingItem({
                        bookingId: selectedBooking.id,
                        payload,
                      }),
                    );
                  }}
                  onSendReminder={() => {
                    void dispatch(
                      sendHostDocumentReminder(selectedBooking.id),
                    );
                  }}
                  sendingReminder={sendingDocumentReminder}
                  reminderError={documentReminderError}
                  reminderSuccess={documentReminderSuccess}
                />
              )}
            </AdminSectionCard>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
