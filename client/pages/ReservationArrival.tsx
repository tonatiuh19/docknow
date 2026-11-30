import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useGuestLocale } from "@/i18n/useGuestLocale";
import { translateDocReviewStatus } from "@/lib/bookingReviewI18n";
import { translateArrivalDocsStatus } from "@/lib/preCheckoutI18n";
import { translateFmmStatus } from "@/lib/fmmI18n";
import Layout from "@/components/Layout";
import MetaHelmet from "@/components/MetaHelmet";
import { Card, CardContent } from "@/components/ui/card";
import {
  ArrivalDocsSkeleton,
  ReservationContextSkeleton,
} from "@/components/ui/page-skeletons";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchReservations } from "@/store/slices/reservationsSlice";
import { resetFmmConcierge } from "@/store/slices/fmmConciergeSlice";
import FmmConciergeWizard from "@/components/FmmConciergeWizard";
import PreCheckoutStepsForm from "@/components/PreCheckoutStepsForm";
import { isMexicoMarina } from "@shared/fmm";
import { isFmmArrivalPacketReady } from "@shared/fmmHelpers";
import { isDocReviewItemMissing } from "@shared/bookingReview";
import {
  isFmmPreCheckoutStep,
  isPreCheckoutStepComplete,
  type ArrivalDocsStatus,
} from "@shared/preCheckout";
import type { FmmConciergeStatus } from "@shared/fmm";
import {
  ArrowLeft,
  Calendar,
  FileText,
  Loader2,
  MapPin,
  Ship,
} from "lucide-react";
import {
  buildPreCheckoutSubmissionsFromState,
  clearPreCheckoutForm,
  fetchBookingPreCheckoutSubmissions,
  fetchBookingReviewItems,
  fetchPreCheckoutSteps,
  hydratePreCheckoutFromSubmissions,
  savePreCheckoutSubmissions,
} from "@/store/slices/bookingSlice";
import { logger } from "@/lib/logger";

const ReservationArrival = () => {
  const { reservationId } = useParams();
  const dispatch = useAppDispatch();
  const { t, translateError, formatAdminDate } = useGuestLocale();
  const { reservations, isLoading } = useAppSelector(
    (state) => state.reservations,
  );
  const fmmSession = useAppSelector((state) => state.fmmConcierge.session);
  const {
    preCheckoutSteps,
    preCheckoutResponses,
    fileUploads,
    reviewItems,
    reviewItemsLoading,
    isLoading: bookingLoading,
  } = useAppSelector((state) => state.booking);
  const [docsError, setDocsError] = useState<string | null>(null);
  const [docsSaved, setDocsSaved] = useState(false);
  const [docsSaving, setDocsSaving] = useState(false);

  useEffect(() => {
    dispatch(fetchReservations(undefined));
    return () => {
      dispatch(resetFmmConcierge());
      dispatch(clearPreCheckoutForm());
    };
  }, [dispatch]);

  const reservation = useMemo(() => {
    const id = Number(reservationId);
    if (!Number.isInteger(id)) return null;
    return reservations.find((item) => item.id === id) || null;
  }, [reservationId, reservations]);

  const showFmm =
    reservation &&
    (reservation.needsFmm || isMexicoMarina(reservation.marina.country));
  const showArrivalDocs = Boolean(reservation?.needsArrivalDocs);
  const arrivalSteps = useMemo(
    () => preCheckoutSteps.filter((step) => !isFmmPreCheckoutStep(step)),
    [preCheckoutSteps],
  );

  useEffect(() => {
    if (!reservation) return;
    let cancelled = false;
    const load = async () => {
      dispatch(clearPreCheckoutForm());
      await dispatch(fetchPreCheckoutSteps(reservation.marina.id));
      dispatch(fetchBookingReviewItems(reservation.id));
      const result = await dispatch(
        fetchBookingPreCheckoutSubmissions(reservation.id),
      );
      if (
        !cancelled &&
        fetchBookingPreCheckoutSubmissions.fulfilled.match(result)
      ) {
        dispatch(hydratePreCheckoutFromSubmissions(result.payload));
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [dispatch, reservation?.id, reservation?.marina.id]);

  const packetReady = isFmmArrivalPacketReady(fmmSession);
  const statusLabel = fmmSession?.status || reservation?.fmmStatus || null;
  const docsComplete =
    arrivalSteps.length > 0 &&
    arrivalSteps.every((step) =>
      isPreCheckoutStepComplete(step, preCheckoutResponses, fileUploads),
    );

  const handleSaveArrivalDocs = async () => {
    if (!reservation) return;
    if (!docsComplete) {
      setDocsError(t("guest.arrival.fillRequiredError"));
      setDocsSaved(false);
      return;
    }
    setDocsSaving(true);
    setDocsError(null);
    try {
      const submissions = buildPreCheckoutSubmissionsFromState(
        arrivalSteps,
        fileUploads,
        preCheckoutResponses,
      );
      await dispatch(
        savePreCheckoutSubmissions({
          bookingId: reservation.id,
          submissions,
        }),
      ).unwrap();
      setDocsSaved(true);
      dispatch(fetchReservations(undefined));
      dispatch(fetchBookingReviewItems(reservation.id));
    } catch (err: unknown) {
      logger.error("[ReservationArrival] save docs failed", err);
      setDocsError(
        translateError(
          typeof err === "string" ? err : t("guest.arrival.saveFailedError"),
        ),
      );
      setDocsSaved(false);
    } finally {
      setDocsSaving(false);
    }
  };

  return (
    <Layout>
      <MetaHelmet
        title={t("guest.arrival.metaTitle")}
        description={t("guest.arrival.metaDescription")}
        keywords="docknow FMM, Mexico arrival, immigration forms, marina documents"
        url={typeof window !== "undefined" ? window.location.href : ""}
        type="website"
        noindex={true}
      />

      <div className="min-h-screen bg-navy-50/40">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
          <div className="flex items-center justify-between gap-4">
            <Link to="/reservations">
              <Button
                type="button"
                variant="outline"
                className="h-10 rounded-xl border-navy-200 font-semibold"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                {t("guest.arrival.backToReservations")}
              </Button>
            </Link>
            <Badge className="bg-ocean-100 text-ocean-800 border-ocean-200 uppercase tracking-wider text-[11px] font-bold">
              {t("guest.arrival.preArrival")}
            </Badge>
          </div>

          {isLoading && !reservation ? (
            <ReservationContextSkeleton />
          ) : !reservation ? (
            <Card className="border-none shadow-sm">
              <CardContent className="py-12 text-center">
                <p className="text-xl font-bold text-navy-900 mb-2">
                  {t("guest.arrival.notFoundTitle")}
                </p>
                <Link to="/reservations">
                  <Button className="bg-gradient-ocean text-white">
                    {t("guest.arrival.returnToReservations")}
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ) : !showFmm && !showArrivalDocs ? (
            <Card className="border-none shadow-sm">
              <CardContent className="py-12 text-center space-y-4">
                <p className="text-xl font-bold text-navy-900">
                  {t("guest.arrival.noFormsTitle")}
                </p>
                <p className="text-navy-500">
                  {t("guest.arrival.noFormsBody")}
                </p>
                <Link to="/reservations">
                  <Button variant="outline">
                    {t("guest.arrival.backToReservationsShort")}
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="rounded-2xl border border-white bg-white p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h1 className="text-2xl font-bold text-navy-900 flex items-center gap-2">
                      <FileText className="h-6 w-6 text-ocean-600" />
                      {showFmm && showArrivalDocs
                        ? t("guest.arrival.titleCombined")
                        : showFmm
                          ? t("guest.arrival.titleFmm")
                          : t("guest.arrival.titleDocs")}
                    </h1>
                    <p className="text-navy-500 text-sm mt-1">
                      {t("guest.arrival.intro")}
                    </p>
                  </div>
                  {showArrivalDocs ? (
                    <Badge
                      className={`border ${
                        reservation.arrivalDocsStatus === "complete"
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                          : "bg-amber-50 text-amber-800 border-amber-200"
                      }`}
                    >
                      {translateArrivalDocsStatus(
                        (reservation.arrivalDocsStatus ||
                          "not_started") as ArrivalDocsStatus,
                        t,
                      )}
                    </Badge>
                  ) : statusLabel ? (
                    <Badge
                      className={`border ${
                        packetReady
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                          : "bg-ocean-50 text-ocean-800 border-ocean-200"
                      }`}
                    >
                      {translateFmmStatus(statusLabel as FmmConciergeStatus, t)}
                    </Badge>
                  ) : (
                    <Badge className="border bg-amber-50 text-amber-800 border-amber-200">
                      {t("guest.arrival.notStarted")}
                    </Badge>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                  <div className="flex items-center gap-2 text-navy-700">
                    <MapPin className="h-4 w-4 text-ocean-500" />
                    {reservation.marina.name}
                  </div>
                  <div className="flex items-center gap-2 text-navy-700">
                    <Ship className="h-4 w-4 text-ocean-500" />
                    {reservation.boat.name}
                  </div>
                  <div className="flex items-center gap-2 text-navy-700">
                    <Calendar className="h-4 w-4 text-ocean-500" />
                    {formatAdminDate(reservation.checkInDate)}
                  </div>
                </div>
              </div>

              {showArrivalDocs ? (
                <div className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-6 shadow-sm space-y-4">
                  <div>
                    <h2 className="text-lg font-bold text-navy-900">
                      {t("guest.arrival.marinaPaperwork")}
                    </h2>
                    <p className="text-sm text-navy-500 mt-1">
                      {t("guest.arrival.marinaPaperworkDescription")}
                    </p>
                  </div>
                  {!reviewItemsLoading && reviewItems.length > 0 && (
                    <div className="rounded-xl border border-border bg-muted/30 p-3 space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {t("guest.arrival.reviewStatusHeading")}
                      </p>
                      {reviewItems.map((item) => {
                        const missing = isDocReviewItemMissing(item);
                        return (
                        <div
                          key={item.id}
                          className="flex items-start justify-between gap-2 text-sm"
                        >
                          <div className="min-w-0">
                            <p className="font-medium text-foreground truncate">
                              {item.fieldLabel}
                            </p>
                            {missing && (
                              <p className="text-xs text-muted-foreground mt-0.5">
                                {t("guest.arrival.uploadRequired")}
                              </p>
                            )}
                            {item.rejectionReason && (
                              <p className="text-xs text-destructive mt-0.5">
                                {item.rejectionReason}
                              </p>
                            )}
                          </div>
                          <Badge variant="outline" className="shrink-0 text-[10px]">
                            {translateDocReviewStatus(
                              item.reviewStatus,
                              missing,
                              t,
                            )}
                          </Badge>
                        </div>
                        );
                      })}
                    </div>
                  )}
                  {bookingLoading && arrivalSteps.length === 0 ? (
                    <ArrivalDocsSkeleton />
                  ) : (
                    <PreCheckoutStepsForm
                      steps={arrivalSteps}
                      onError={setDocsError}
                    />
                  )}
                  {docsError ? (
                    <p className="text-sm text-destructive">
                      {translateError(docsError)}
                    </p>
                  ) : null}
                  {docsSaved ? (
                    <p className="text-sm text-emerald-700">
                      {t("guest.arrival.saveSuccess")}
                    </p>
                  ) : null}
                  <Button
                    type="button"
                    onClick={handleSaveArrivalDocs}
                    disabled={docsSaving}
                    className="h-11 rounded-xl bg-gradient-to-r from-ocean-600 to-ocean-700 text-white font-semibold"
                  >
                    {docsSaving ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        {t("guest.arrival.saving")}
                      </>
                    ) : (
                      t("guest.arrival.saveButton")
                    )}
                  </Button>
                </div>
              ) : null}

              {showFmm ? (
                <div className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-6 shadow-sm">
                  <FmmConciergeWizard
                    marina={{
                      id: reservation.marina.id,
                      name: reservation.marina.name,
                      city: reservation.marina.city,
                      state: reservation.marina.state,
                      country: reservation.marina.country,
                      address: reservation.marina.address,
                      slug: reservation.marina.slug,
                    }}
                    arrivalDate={String(reservation.checkInDate).split("T")[0]}
                    vesselName={reservation.boat.name}
                    vesselRegistration={reservation.boat.registration}
                    bookingId={reservation.id}
                  />
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default ReservationArrival;
