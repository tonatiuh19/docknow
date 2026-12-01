/**
 * BookingFlow — inline (non-modal) multi-step booking.
 * Rendered directly inside MarinaDetail when "Reserve" is pressed.
 * Steps: boat → pre-checkout (if any, excluding FMM) → payment → result
 * Mexico FMM Concierge is post-checkout on /reservations/:id/arrival
 */

import React, { useState, useEffect, useRef } from "react";
import { useGuestLocale } from "@/i18n/useGuestLocale";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Check,
  AlertCircle,
  Loader2,
  Plus,
  Ship,
  MapPin,
  Clock,
  Anchor,
  Layers,
  Wrench,
  CreditCard,
  CheckCircle,
  XCircle,
  Trash2,
  Camera,
  Lock,
  Shield,
  FileText,
  Star,
  Sparkles,
  ChevronDown,
  CalendarDays,
} from "lucide-react";
import {
  Elements,
  useStripe,
  useElements,
  PaymentElement,
} from "@stripe/react-stripe-js";
import Confetti from "react-confetti";
import { stripePromise } from "@/lib/stripe";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  fetchUserBoats,
  fetchBoatTypes,
  createBoat,
  fetchPreCheckoutSteps,
  createPaymentIntent,
  createBookingRequest,
  fetchSavedPaymentMethods,
  createSetupIntent,
  confirmBooking,
  savePreCheckoutSubmissions,
  buildPreCheckoutSubmissionsFromState,
  setSelectedBoat,
  setPaymentStatus,
  setPaymentError,
  clearBookingState,
  clearSetupIntentClientSecret,
  resetPaymentAttempt,
  clearError,
  fetchBookingQuote,
  updateBoatDimensions,
} from "@/store/slices/bookingSlice";
import type { MarinaPricingSettings } from "@shared/api";
import { feetInputToMeters, formatFeetFromMeters } from "@shared/units";
import { RootState } from "@/store";
import { createImagePreviewUrl } from "@/lib/fileUpload";
import { uploadBoatPhoto } from "@/lib/cdnUpload";
import { logger } from "@/lib/logger";
import { BookingServiceType, BOOKING_SERVICE_TYPES } from "@shared/api";
import { isMexicoMarina } from "@shared/fmm";
import {
  canFillPreCheckoutLater,
  isFmmPreCheckoutStep,
  isPreCheckoutStepComplete,
} from "@shared/preCheckout";
import PreCheckoutStepsForm from "@/components/PreCheckoutStepsForm";
import { resetFmmConcierge } from "@/store/slices/fmmConciergeSlice";
import {
  parseLocalDate,
  scrollToSelector,
} from "@/lib/utils";
import {
  bookingFlowContentPadClass,
  bookingFlowShowsStickyActions,
  bookingFlowShowsStickyChrome,
} from "@/lib/bookingFlowLayout";

// ─── Types ────────────────────────────────────────────────────────────────────
interface BookingFlowProps {
  marina: any;
  slip: any;
  dateRange: { checkIn: string | null; checkOut: string | null };
  totalCost: number;
  serviceFee: number;
  serviceType: BookingServiceType;
  pricingSettings?: MarinaPricingSettings;
  user: any;
  onBack: () => void;
}

type FlowStep = "boat" | "pre-checkout" | "payment" | "result";

const StripeForm: React.FC<{
  totalCost: number;
  onSuccess: (id: string) => void | Promise<void>;
  onError: (msg: string) => void;
  onProcessing: (p: boolean) => void;
}> = ({ totalCost, onSuccess, onError, onProcessing }) => {
  const { t, formatDashboardCurrencyPrecise } = useGuestLocale();
  const stripe = useStripe();
  const elements = useElements();
  const [ready, setReady] = useState(false);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (!elements) return;
    const el = elements.getElement("payment");
    el?.on("ready", () => setReady(true));
  }, [elements]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements || !ready) {
      onError(t("site.booking.errors.paymentNotReady"));
      return;
    }
    setProcessing(true);
    onProcessing(true);
    logger.info("[BookingFlow][StripeForm] confirmPayment:start", {
      totalCost,
    });
    try {
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        redirect: "if_required",
      });
      if (error) {
        logger.error("[BookingFlow][StripeForm] confirmPayment:error", {
          message: error.message,
          code: (error as any)?.code,
        });
        setProcessing(false);
        onProcessing(false);
        onError(error.message ?? t("site.booking.errors.paymentFailed"));
        return;
      }
      if (paymentIntent?.status === "succeeded") {
        logger.info("[BookingFlow][StripeForm] confirmPayment:succeeded", {
          paymentIntentId: paymentIntent.id,
          status: paymentIntent.status,
        });
        await onSuccess(paymentIntent.id);
        return;
      }
      logger.warn("[BookingFlow][StripeForm] confirmPayment:non-success", {
        paymentIntentId: paymentIntent?.id,
        status: paymentIntent?.status,
      });
      setProcessing(false);
      onProcessing(false);
      onError(t("site.booking.errors.paymentIncomplete"));
    } catch (err: any) {
      logger.error("[BookingFlow][StripeForm] confirmPayment:throw", {
        message: err?.message,
      });
      setProcessing(false);
      onProcessing(false);
      onError(err.message ?? t("site.booking.errors.unexpected"));
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
        <PaymentElement />
      </div>
      <button
        type="submit"
        disabled={!stripe || !ready || processing}
        className="w-full h-12 rounded-xl bg-gradient-to-r from-ocean-600 to-ocean-700 text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed hover:from-ocean-700 hover:to-ocean-800 transition-all shadow-md shadow-ocean-600/20"
      >
        {processing ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            {t("site.booking.payment.processing")}
          </>
        ) : !ready ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            {t("site.booking.payment.loading")}
          </>
        ) : (
          <>
            <Lock className="h-4 w-4" />
            {t("site.booking.payment.payNow", {
              amount: formatDashboardCurrencyPrecise(totalCost, BOOKING_CHARGE_CURRENCY),
            })}
          </>
        )}
      </button>
    </form>
  );
};

const SetupPaymentMethodForm: React.FC<{
  onSuccess: () => void;
  onError: (msg: string) => void;
  onProcessing: (p: boolean) => void;
}> = ({ onSuccess, onError, onProcessing }) => {
  const { t } = useGuestLocale();
  const stripe = useStripe();
  const elements = useElements();
  const [ready, setReady] = useState(false);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (!elements) return;
    const el = elements.getElement("payment");
    el?.on("ready", () => setReady(true));
  }, [elements]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements || !ready) {
      onError(t("site.booking.errors.formNotReady"));
      return;
    }

    setProcessing(true);
    onProcessing(true);
    try {
      const { error, setupIntent } = await stripe.confirmSetup({
        elements,
        redirect: "if_required",
      });

      setProcessing(false);
      onProcessing(false);

      if (error) {
        onError(error.message ?? t("site.booking.errors.saveMethodFailed"));
        return;
      }

      if (setupIntent?.status === "succeeded") {
        onSuccess();
      }
    } catch (err: any) {
      setProcessing(false);
      onProcessing(false);
      onError(
        err.message ?? t("site.booking.errors.saveMethodUnexpected"),
      );
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
        <PaymentElement />
      </div>
      <button
        type="submit"
        disabled={!stripe || !ready || processing}
        className="w-full h-12 rounded-xl bg-gradient-to-r from-ocean-600 to-ocean-700 text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed hover:from-ocean-700 hover:to-ocean-800 transition-all shadow-md shadow-ocean-600/20"
      >
        {processing ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            {t("site.booking.payment.savingMethod")}
          </>
        ) : (
          <>
            <Lock className="h-4 w-4" />
            {t("site.booking.payment.saveMethod")}
          </>
        )}
      </button>
    </form>
  );
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const SVC_ICON: Record<BookingServiceType, React.ReactNode> = {
  slip: <Anchor className="h-4 w-4" />,
  dry_stack: <Layers className="h-4 w-4" />,
  shipyard_maintenance: <Wrench className="h-4 w-4" />,
};

/** i18n keys for the step indicator (resolved with t() at render). */
const STEP_LABEL_KEYS: Record<FlowStep, string> = {
  boat: "site.booking.steps.boat",
  "pre-checkout": "site.booking.steps.preCheckout",
  payment: "site.booking.steps.payment",
  result: "site.booking.steps.result",
};

/**
 * Booking amounts (quote, payment intent, setup flow) are charged in USD by the
 * API (`currency: "usd"`), independent of the marina's display currency_code.
 */
const BOOKING_CHARGE_CURRENCY = "USD";

/** Same output as formatLocalDate, but in the guest's language. */
const formatLocalDateIn = (
  iso: string | null,
  appLocale: string,
  options: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
    year: "numeric",
  },
) => {
  if (!iso) return "—";
  const date = parseLocalDate(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(
    appLocale === "es" ? "es-MX" : "en-US",
    options,
  );
};

const getNights = (checkIn: string | null, checkOut: string | null) => {
  if (!checkIn || !checkOut) return 0;
  const start = parseLocalDate(checkIn);
  const end = parseLocalDate(checkOut);
  return Math.max(
    0,
    Math.round((end.getTime() - start.getTime()) / 86_400_000),
  );
};

const toNumber = (value: unknown): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const SUMMARY_FALLBACK_IMAGES = [
  "https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=1200&q=80",
  "https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=1200&q=80",
  "https://images.unsplash.com/photo-1566737236500-c8ac43014a8e?w=1200&q=80",
];

// ─── Main component ───────────────────────────────────────────────────────────

const BookingFlow: React.FC<BookingFlowProps> = ({
  marina,
  slip,
  dateRange,
  totalCost,
  serviceFee,
  serviceType,
  pricingSettings,
  user,
  onBack,
}) => {
  const { t, appLocale, formatDashboardCurrencyPrecise } = useGuestLocale();
  const fmtDate = (iso: string | null) => formatLocalDateIn(iso, appLocale);
  const fmtShort = (iso: string | null) =>
    formatLocalDateIn(iso, appLocale, { month: "short", day: "numeric" });
  const fmtMoney = (value: number | null | undefined) =>
    formatDashboardCurrencyPrecise(value, BOOKING_CHARGE_CURRENCY);
  const dispatch = useAppDispatch();
  const {
    boats,
    boatTypes,
    preCheckoutSteps,
    selectedBoat,
    preCheckoutResponses,
    fileUploads,
    paymentClientSecret,
    setupIntentClientSecret,
    paymentMethods,
    defaultPaymentMethodId,
    bookingId,
    paymentStatus,
    paymentError,
    isLoading,
    error,
    quote,
    quoteLoading,
    quoteError,
  } = useAppSelector((s: RootState) => s.booking);
  const { user: currentUser } = useAppSelector((s: RootState) => s.auth);

  const nights = getNights(dateRange.checkIn, dateRange.checkOut);
  const useFeet = (pricingSettings?.dimension_unit ?? "feet") === "feet";
  const isDynamicPricing = pricingSettings?.pricing_model === "per_foot_tiered";
  const displayTotal = quote?.totalAmount ?? totalCost;
  const displayServiceFee = quote?.serviceFee ?? serviceFee;
  const displaySubtotal = quote?.marinaSubtotal ?? totalCost - serviceFee;
  const displayTax = quote?.taxAmount ?? 0;
  const displayTaxLabel = quote?.taxLabel ?? pricingSettings?.tax_label ?? t("site.booking.price.tax");
  const unitPrice = quote?.pricePerDay ?? toNumber(slip?.pricePerDay ?? marina?.price_per_day ?? 0);
  const electricityNote =
    pricingSettings?.electricity_billing_mode &&
    pricingSettings.electricity_billing_mode !== "none" &&
    pricingSettings.electricity_rate_per_kwh
      ? t("pricing.electricityDisclaimer", {
          rate: pricingSettings.electricity_rate_per_kwh.toFixed(2),
        })
      : null;

  const boatNeedsDimensions = (b: { width_meters?: number; draft_meters?: number }) =>
    isDynamicPricing &&
    (!b.width_meters ||
      b.width_meters <= 0 ||
      !b.draft_meters ||
      b.draft_meters <= 0);

  const allowedBoatTypeIds = pricingSettings?.allowed_boat_type_ids ?? [];
  const filteredBoatTypes =
    allowedBoatTypeIds.length > 0
      ? boatTypes.filter((t) => allowedBoatTypeIds.includes(t.id))
      : boatTypes;

  // ── Step state ─────────────────────────────────────────────────────────────
  const [step, setStep] = useState<FlowStep>("boat");
  const [showAddBoat, setShowAddBoat] = useState(false);
  const [showOptional, setShowOptional] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [boatPhotoFile, setBoatPhotoFile] = useState<File | null>(null);
  const [boatPhotoPreview, setBoatPhotoPreview] = useState<string | null>(null);
  const [boatPhotoUploading, setBoatPhotoUploading] = useState(false);
  const [selectedSavedPaymentMethodId, setSelectedSavedPaymentMethodId] =
    useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [summaryImageIndex, setSummaryImageIndex] = useState(0);
  const [isSummaryCarouselPaused, setIsSummaryCarouselPaused] = useState(false);
  /** Local latch so result UI never flashes failed → success from Redux races. */
  const [resultOutcome, setResultOutcome] = useState<
    "success" | "failure" | null
  >(null);
  const [chargingSavedMethod, setChargingSavedMethod] = useState(false);
  const [dimensionEditBoat, setDimensionEditBoat] = useState<any | null>(null);
  const [dimWidth, setDimWidth] = useState("");
  const [dimDraft, setDimDraft] = useState("");
  const [savingDimensions, setSavingDimensions] = useState(false);
  /**
   * The exact "charged but not confirmed" message dispatched to paymentError, so the
   * result screen can detect it without matching English text.
   */
  const [chargedUnconfirmedError, setChargedUnconfirmedError] = useState<
    string | null
  >(null);

  const emptyBoat = {
    boat_name: "",
    boat_type_id: "",
    manufacturer: "",
    model: "",
    year: "",
    length_meters: "",
    width_meters: "",
    draft_meters: "",
    home_marina: "",
    registration_number: "",
    insurance_provider: "",
    insurance_policy_number: "",
  };
  const [newBoat, setNewBoat] = useState(emptyBoat);

  // ── Init ───────────────────────────────────────────────────────────────────
  useEffect(() => {
    dispatch(clearBookingState());
    dispatch(resetFmmConcierge());
    dispatch(fetchUserBoats());
    dispatch(fetchBoatTypes());
    dispatch(fetchPreCheckoutSteps(marina.id));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [marina.id, dispatch]);

  useEffect(() => {
    if (
      !selectedBoat?.id ||
      !dateRange.checkIn ||
      !dateRange.checkOut ||
      nights < 1
    ) {
      return;
    }
    dispatch(
      fetchBookingQuote({
        marinaId: marina.id,
        boatId: selectedBoat.id,
        checkIn: dateRange.checkIn.split("T")[0],
        checkOut: dateRange.checkOut.split("T")[0],
        slipId: slip?.id ? slip.id : undefined,
        serviceType,
      }),
    );
  }, [
    dispatch,
    marina.id,
    selectedBoat?.id,
    dateRange.checkIn,
    dateRange.checkOut,
    nights,
    slip?.id,
    serviceType,
  ]);

  // ── Wizard step list (FMM Concierge is post-checkout, excluded here) ───────
  const checkoutPreCheckoutSteps = preCheckoutSteps.filter(
    (s: any) => !isFmmPreCheckoutStep(s),
  );
  const needsMexicoFmmNotice = isMexicoMarina(marina.country);

  const steps: FlowStep[] = [
    "boat",
    ...(checkoutPreCheckoutSteps.length > 0
      ? (["pre-checkout"] as FlowStep[])
      : []),
    "payment",
  ];
  const currentStepIdx = steps.indexOf(step === "result" ? "payment" : step);

  // ── Boat fit check (only matters for slip) ─────────────────────────────────
  const boatFits = (b: any) =>
    serviceType !== "slip" ||
    !slip?.id ||
    pricingSettings?.slip_selection === "host_assigns" ||
    (b.length_meters <= slip.length &&
      b.width_meters <= slip.width &&
      b.draft_meters <= slip.depth);

  // ── Pre-checkout required-fields check ────────────────────────────────────
  const preCheckoutComplete = () =>
    checkoutPreCheckoutSteps.every((step: any) =>
      isPreCheckoutStepComplete(step, preCheckoutResponses, fileUploads),
    );

  const canDeferCheckoutSteps = canFillPreCheckoutLater(
    checkoutPreCheckoutSteps,
    preCheckoutResponses,
    fileUploads,
  );

  const continueFromBoat = () => {
    if (!selectedBoat) return;
    if (boatNeedsDimensions(selectedBoat)) {
      setValidationError(t("pricing.completeDimensionsBody"));
      setDimensionEditBoat(selectedBoat);
      return;
    }
    dispatch(clearError());
    setStep(checkoutPreCheckoutSteps.length > 0 ? "pre-checkout" : "payment");
  };

  const continueFromPreCheckout = () => {
    if (!preCheckoutComplete()) {
      setValidationError(t("site.booking.errors.requiredFields"));
      return;
    }
    setValidationError(null);
    dispatch(clearError());
    setStep("payment");
  };

  const continueFromPreCheckoutLater = () => {
    setValidationError(null);
    dispatch(clearError());
    setStep("payment");
  };

  const showStickyActions = bookingFlowShowsStickyActions(step);
  const showStickyChrome = bookingFlowShowsStickyChrome(step);
  const checkoutChromePad = bookingFlowContentPadClass(step);

  // ── Handlers ───────────────────────────────────────────────────────────────

  const handleAddBoat = async (e: React.FormEvent) => {
    e.preventDefault();
    let photoUrl: string | undefined;
    if (boatPhotoFile) {
      setBoatPhotoUploading(true);
      try {
        photoUrl = await uploadBoatPhoto(boatPhotoFile, "temp");
      } catch {
      } finally {
        setBoatPhotoUploading(false);
      }
    }
    const lengthMeters = useFeet
      ? feetInputToMeters(String(newBoat.length_meters)) ?? 0
      : +newBoat.length_meters;
    const widthMeters = useFeet
      ? feetInputToMeters(String(newBoat.width_meters)) ?? 0
      : +(newBoat.width_meters || "0");
    const draftMeters = useFeet
      ? feetInputToMeters(String(newBoat.draft_meters)) ?? 0
      : +(newBoat.draft_meters || "0");
    const payload = {
      boat_name: newBoat.boat_name,
      boat_type_id: newBoat.boat_type_id ? +newBoat.boat_type_id : undefined,
      manufacturer: newBoat.manufacturer || undefined,
      model: newBoat.model || undefined,
      year: newBoat.year ? +newBoat.year : undefined,
      length_meters: lengthMeters,
      width_meters: widthMeters,
      draft_meters: draftMeters,
      home_marina: newBoat.home_marina || undefined,
      registration_number: newBoat.registration_number || undefined,
      insurance_provider: newBoat.insurance_provider || undefined,
      insurance_policy_number: newBoat.insurance_policy_number || undefined,
      photo_url: photoUrl,
    };
    const result = await dispatch(createBoat(payload));
    if (createBoat.fulfilled.match(result)) {
      setShowAddBoat(false);
      setBoatPhotoFile(null);
      setBoatPhotoPreview(null);
      setNewBoat(emptyBoat);
      setValidationError(null);
    } else {
      setValidationError(t("site.booking.errors.saveBoat"));
    }
  };

  const handleBookingRequestSuccess = async (resolvedBookingId: number) => {
    logger.info("[BookingFlow] bookingRequest:success", {
      bookingId: resolvedBookingId,
    });
    setResultOutcome("success");
    setChargingSavedMethod(false);
    dispatch(setPaymentStatus("succeeded"));
    setStep("result");
    const submissions = buildPreCheckoutSubmissionsFromState(
      checkoutPreCheckoutSteps,
      fileUploads,
      preCheckoutResponses,
    );
    const saveResult = await dispatch(
      savePreCheckoutSubmissions({
        bookingId: resolvedBookingId,
        submissions,
      }),
    );
    if (!savePreCheckoutSubmissions.fulfilled.match(saveResult)) {
      logger.error("[BookingFlow] savePreCheckoutSubmissions:failed", {
        bookingId: resolvedBookingId,
        error: (saveResult as { payload?: unknown }).payload,
      });
    }
  };

  const handlePaymentSuccess = async (
    paymentIntentId: string,
    explicitBookingId?: number,
  ) => {
    const resolvedBookingId = explicitBookingId ?? bookingId;
    if (!resolvedBookingId) {
      logger.error("[BookingFlow] confirmBooking:missing-booking-id", {
        paymentIntentId,
        explicitBookingId,
        storeBookingId: bookingId,
      });
      setChargingSavedMethod(false);
      setResultOutcome("failure");
      dispatch(
        setPaymentError(t("site.booking.errors.missingReservation")),
      );
      setStep("result");
      return;
    }
    logger.info("[BookingFlow] confirmBooking:start", {
      bookingId: resolvedBookingId,
      paymentIntentId,
    });
    dispatch(setPaymentStatus("processing"));
    const result = await dispatch(
      confirmBooking({ bookingId: resolvedBookingId, paymentIntentId }),
    );
    if (confirmBooking.fulfilled.match(result)) {
      logger.info("[BookingFlow] confirmBooking:success", {
        bookingId: resolvedBookingId,
        paymentIntentId,
      });
      setResultOutcome("success");
      setChargingSavedMethod(false);
      dispatch(setPaymentStatus("succeeded"));
      setStep("result");
      const submissions = buildPreCheckoutSubmissionsFromState(
        checkoutPreCheckoutSteps,
        fileUploads,
        preCheckoutResponses,
      );
      const saveResult = await dispatch(
        savePreCheckoutSubmissions({
          bookingId: resolvedBookingId,
          submissions,
        }),
      );
      if (!savePreCheckoutSubmissions.fulfilled.match(saveResult)) {
        logger.error("[BookingFlow] savePreCheckoutSubmissions:failed", {
          bookingId: resolvedBookingId,
          error: (saveResult as { payload?: unknown }).payload,
        });
      }
    } else {
      logger.error("[BookingFlow] confirmBooking:failed", {
        bookingId: resolvedBookingId,
        paymentIntentId,
        error: (result as any)?.payload,
      });
      setChargingSavedMethod(false);
      setResultOutcome("failure");
      const chargedUnconfirmedMessage = t("site.booking.errors.confirmFailed", {
        bookingId: resolvedBookingId,
      });
      setChargedUnconfirmedError(chargedUnconfirmedMessage);
      dispatch(setPaymentError(chargedUnconfirmedMessage));
      setStep("result");
    }
  };

  useEffect(() => {
    if (step === "payment") {
      logger.info("[BookingFlow] fetchSavedPaymentMethods:start", {
        bookingId,
      });
      dispatch(fetchSavedPaymentMethods());
    }
  }, [step, dispatch]);

  useEffect(() => {
    if (selectedSavedPaymentMethodId) return;
    const preferred = defaultPaymentMethodId || paymentMethods[0]?.id || null;
    setSelectedSavedPaymentMethodId(preferred);
  }, [paymentMethods, defaultPaymentMethodId, selectedSavedPaymentMethodId]);

  const galleryFromString =
    typeof marina?.gallery_image_urls === "string"
      ? marina.gallery_image_urls
          .split(",")
          .map((url: string) => url.trim())
          .filter(Boolean)
      : [];

  const galleryFromArray = Array.isArray(marina?.gallery_image_urls)
    ? marina.gallery_image_urls
        .map((url: unknown) => String(url || "").trim())
        .filter(Boolean)
    : [];

  const imagesFromObjects = Array.isArray(marina?.images)
    ? marina.images
        .map((img: any) =>
          typeof img === "string" ? img : (img?.url as string | undefined),
        )
        .filter((img: string | undefined): img is string => Boolean(img))
    : [];

  const marinaImages = Array.from(
    new Set(
      [
        marina?.primary_image_url,
        marina?.cover_image_url,
        ...imagesFromObjects,
        ...galleryFromString,
        ...galleryFromArray,
      ].filter(Boolean) as string[],
    ),
  );

  const summaryImages =
    marinaImages.length > 0 ? marinaImages : SUMMARY_FALLBACK_IMAGES;

  const summaryImage = summaryImages[summaryImageIndex] || null;

  useEffect(() => {
    setSummaryImageIndex(0);
  }, [marina?.id]);

  useEffect(() => {
    if (summaryImageIndex <= summaryImages.length - 1) return;
    setSummaryImageIndex(0);
  }, [summaryImageIndex, summaryImages.length]);

  useEffect(() => {
    if (summaryImages.length < 2 || isSummaryCarouselPaused) return;
    const id = window.setInterval(() => {
      setSummaryImageIndex((idx) =>
        idx === summaryImages.length - 1 ? 0 : idx + 1,
      );
    }, 4200);
    return () => window.clearInterval(id);
  }, [summaryImages.length, isSummaryCarouselPaused]);

  useEffect(() => {
    if (!validationError || step !== "pre-checkout") return;
    scrollToSelector("#booking-flow-validation-error");
  }, [validationError, step]);

  const isChargedUnconfirmed =
    !!paymentError && paymentError === chargedUnconfirmedError;

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div
      className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 ${checkoutChromePad}`}
    >
      {/* ── Step indicator only (back is handled by the parent sticky nav) ── */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-8">
        {/* Step progress */}
        {step !== "result" && (
          <div className="flex items-center gap-2">
            {steps.map((s, i) => {
              const active = s === step;
              const done = i < currentStepIdx;
              return (
                <React.Fragment key={s}>
                  <div className="flex items-center gap-1.5">
                    <div
                      className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                        done
                          ? "bg-emerald-500 text-white"
                          : active
                            ? "bg-ocean-600 text-white shadow-sm"
                            : "bg-gray-100 text-gray-400"
                      }`}
                    >
                      {done ? <Check className="h-3.5 w-3.5" /> : i + 1}
                    </div>
                    <span
                      className={`hidden sm:block text-xs font-medium ${
                        active
                          ? "text-gray-900"
                          : done
                            ? "text-emerald-600"
                            : "text-gray-400"
                      }`}
                    >
                      {t(STEP_LABEL_KEYS[s])}
                    </span>
                  </div>
                  {i < steps.length - 1 && (
                    <div
                      className={`w-6 sm:w-12 h-0.5 rounded-full ${i < currentStepIdx ? "bg-emerald-400" : "bg-gray-200"}`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Two-column layout ─────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* ── LEFT: Booking summary sidebar ───────────────────────────────── */}
        <div className="order-2 lg:order-1 lg:col-span-1">
          <div className="lg:sticky lg:top-24 rounded-2xl border border-gray-200 shadow-lg overflow-hidden bg-white">
            {/* Marina hero */}
            <div
              className="relative h-36"
              onMouseEnter={() => setIsSummaryCarouselPaused(true)}
              onMouseLeave={() => setIsSummaryCarouselPaused(false)}
            >
              {summaryImage ? (
                <AnimatePresence mode="wait">
                  <motion.img
                    key={`summary-image-${summaryImageIndex}`}
                    src={summaryImage}
                    alt={marina.name}
                    initial={{ opacity: 0.25, scale: 1.03 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0.25, scale: 1.02 }}
                    transition={{ duration: 0.35 }}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                </AnimatePresence>
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-navy-800 to-ocean-800" />
              )}

              {summaryImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setSummaryImageIndex((idx) =>
                        idx === 0 ? summaryImages.length - 1 : idx - 1,
                      )
                    }
                    aria-label={t("site.booking.summary.previousImage")}
                    className="absolute top-2 right-9 z-20 h-6 w-6 rounded-full bg-black/30 text-white hover:bg-black/45 flex items-center justify-center"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSummaryImageIndex((idx) =>
                        idx === summaryImages.length - 1 ? 0 : idx + 1,
                      )
                    }
                    aria-label={t("site.booking.summary.nextImage")}
                    className="absolute top-2 right-2 z-20 h-6 w-6 rounded-full bg-black/30 text-white hover:bg-black/45 flex items-center justify-center"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>

                  <div className="absolute bottom-2 right-3 z-20 flex items-center gap-1">
                    {summaryImages.slice(0, 5).map((_, idx) => (
                      <button
                        key={`summary-dot-${idx}`}
                        type="button"
                        onClick={() => setSummaryImageIndex(idx)}
                        aria-label={t("site.booking.summary.goToImage", {
                          index: idx + 1,
                        })}
                        className={`h-1.5 rounded-full transition-all ${idx === summaryImageIndex ? "w-4 bg-white" : "w-1.5 bg-white/65"}`}
                      />
                    ))}
                  </div>
                </>
              )}

              <div className="absolute inset-0 bg-gradient-to-t from-navy-950/85 via-navy-900/40 to-transparent" />
              <div className="absolute bottom-3 left-4 right-4">
                <div className="flex items-center gap-1.5 mb-1">
                  <span className="flex items-center gap-1 text-white/70 text-[10px] font-semibold uppercase tracking-wider">
                    {SVC_ICON[serviceType]}
                    {t(`site.booking.serviceTypes.${serviceType}`, {
                      defaultValue: BOOKING_SERVICE_TYPES[serviceType]?.label,
                    })}
                  </span>
                </div>
                <p className="text-white font-bold text-sm line-clamp-1">
                  {marina.name}
                </p>
                <p className="text-white/55 text-xs">
                  <MapPin className="inline h-3 w-3 mr-0.5" />
                  {marina.city}
                  {marina.state ? `, ${marina.state}` : ""}
                </p>
              </div>
            </div>

            {/* Details */}
            <div className="p-5 space-y-4">
              {/* Date range */}
              <div className="grid grid-cols-2 gap-3">
                {[
                  [t("site.booking.summary.checkIn"), fmtShort(dateRange.checkIn)],
                  [t("site.booking.summary.checkOut"), fmtShort(dateRange.checkOut)],
                ].map(([lbl, val]) => (
                  <div
                    key={lbl}
                    className="rounded-xl bg-gray-50 border border-gray-100 p-3"
                  >
                    <p className="text-gray-400 text-xs mb-0.5">{lbl}</p>
                    <p className="text-gray-900 font-semibold text-sm">{val}</p>
                  </div>
                ))}
              </div>

              {/* Nights */}
              <div className="flex items-center justify-between rounded-xl bg-gray-50 border border-gray-100 px-3 py-2.5">
                <div className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 text-gray-400" />
                  <span className="text-gray-600 text-sm">
                    {t("site.booking.summary.nights", { count: nights })}
                  </span>
                </div>
                {slip?.slipNumber && slip.slipNumber !== "N/A" && (
                  <div className="flex items-center gap-1.5">
                    <Anchor className="h-3.5 w-3.5 text-gray-400" />
                    <span className="text-gray-600 text-sm">
                      {t("site.booking.summary.slip", { slip: slip.slipNumber })}
                    </span>
                  </div>
                )}
              </div>

              {/* Selected boat — appears after step 1 */}
              <AnimatePresence>
                {selectedBoat && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="flex items-center gap-3 rounded-xl bg-ocean-50 border border-ocean-200 p-3"
                  >
                    <div className="h-9 w-9 rounded-lg bg-ocean-100 flex items-center justify-center shrink-0">
                      <Ship className="h-4 w-4 text-ocean-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-ocean-800 font-semibold text-sm truncate">
                        {selectedBoat.boat_name}
                      </p>
                      <p className="text-ocean-600 text-xs truncate">
                        {selectedBoat.boat_type}
                      </p>
                    </div>
                    <div className="h-5 w-5 rounded-full bg-emerald-500 flex items-center justify-center shrink-0">
                      <Check className="h-3 w-3 text-white" />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Price breakdown */}
              <div className="space-y-2 pt-2 border-t border-gray-100">
                {quoteLoading && isDynamicPricing ? (
                  <p className="text-xs text-gray-500">
                    {t("site.booking.price.calculating")}
                  </p>
                ) : quoteError && isDynamicPricing ? (
                  <p className="text-xs text-destructive">{quoteError}</p>
                ) : (
                  <>
                    {isDynamicPricing && quote ? (
                      <>
                        <div className="flex justify-between text-sm text-gray-600">
                          <span>
                            {t("site.booking.price.perFootLine", {
                              length: quote.lengthFeet,
                              rate: fmtMoney(quote.ratePerFootUsd),
                              count: nights,
                            })}
                          </span>
                          <span>{fmtMoney(displaySubtotal)}</span>
                        </div>
                        {displayTax > 0 && (
                          <div className="flex justify-between text-sm text-gray-600">
                            <span>
                              {t("site.booking.price.taxLine", {
                                label: displayTaxLabel,
                                rate: ((quote.taxRate ?? 0) * 100).toFixed(0),
                              })}
                            </span>
                            <span>{fmtMoney(displayTax)}</span>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="flex justify-between text-sm text-gray-600">
                        <span>
                          {t("site.booking.price.nightlyLine", {
                            price: fmtMoney(unitPrice),
                            count: nights,
                          })}
                        </span>
                        <span>{fmtMoney(displaySubtotal)}</span>
                      </div>
                    )}
                    {displayServiceFee > 0 && (
                      <div className="flex justify-between text-sm text-gray-600">
                        <span>{t("site.booking.price.serviceFee", { rate: 10 })}</span>
                        <span>{fmtMoney(displayServiceFee)}</span>
                      </div>
                    )}
                    {electricityNote && (
                      <p className="text-xs text-gray-500">{electricityNote}</p>
                    )}
                    <div className="flex justify-between font-bold text-gray-900 text-base pt-2 border-t border-gray-100">
                      <span>{t("site.booking.price.total")}</span>
                      <span>{fmtMoney(displayTotal)}</span>
                    </div>
                  </>
                )}
              </div>

              {/* Trust */}
              <div className="space-y-2 pt-2 border-t border-gray-100">
                {(
                  [
                    [Shield, t("site.booking.trust.securePayment")],
                    [Star, t("site.booking.trust.freeCancellation")],
                    [Sparkles, t("site.booking.trust.instantConfirmation")],
                  ] as const
                ).map(([Icon, text]) => (
                  <div key={text} className="flex items-center gap-2">
                    <Icon className="h-3.5 w-3.5 text-gray-300 shrink-0" />
                    <span className="text-gray-400 text-xs">{text}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ── RIGHT: booking steps form ────────────────────────────────────── */}
        <div className="order-1 lg:order-2 lg:col-span-2">
          <AnimatePresence mode="wait">
            {/* ════════════════ STEP 1: Boat ════════════════ */}
            {step === "boat" && (
              <motion.div
                key="boat"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">
                    {t("site.booking.boat.title")}
                  </h2>
                  <p className="text-gray-500 text-sm mt-1">
                    {serviceType === "slip"
                      ? t("site.booking.boat.subtitleSlip")
                      : t("site.booking.boat.subtitleOther")}
                  </p>
                </div>

                {/* Existing boats */}
                {boats.length > 0 && (
                  <div className="space-y-3">
                    {boats.map((boat) => {
                      const fits = boatFits(boat);
                      const selected = selectedBoat?.id === boat.id;
                      return (
                        <motion.button
                          key={boat.id}
                          type="button"
                          onClick={() => {
                            if (!fits) return;
                            dispatch(clearError());
                            if (boatNeedsDimensions(boat)) {
                              setDimensionEditBoat(boat);
                              setDimWidth("");
                              setDimDraft("");
                              return;
                            }
                            setDimensionEditBoat(null);
                            dispatch(setSelectedBoat(boat));
                          }}
                          disabled={!fits}
                          whileHover={fits ? { scale: 1.005 } : {}}
                          whileTap={fits ? { scale: 0.997 } : {}}
                          className={`w-full text-left p-4 rounded-2xl border-2 transition-all duration-200 ${
                            selected
                              ? "border-ocean-500 bg-ocean-50 shadow-sm"
                              : fits
                                ? "border-gray-200 bg-white hover:border-ocean-300 hover:bg-ocean-50/30"
                                : "border-red-100 bg-red-50/20 opacity-50 cursor-not-allowed"
                          }`}
                        >
                          <div className="flex items-center gap-4">
                            <div
                              className={`h-12 w-12 rounded-xl flex items-center justify-center shrink-0 ${selected ? "bg-ocean-600" : "bg-gray-100"}`}
                            >
                              <Ship
                                className={`h-6 w-6 ${selected ? "text-white" : "text-gray-500"}`}
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p
                                className={`font-semibold ${selected ? "text-ocean-700" : "text-gray-900"}`}
                              >
                                {boat.boat_name}
                              </p>
                              <p className="text-sm text-gray-500">
                                {boat.boat_type}
                                {boat.manufacturer
                                  ? ` · ${boat.manufacturer}`
                                  : ""}
                                {boat.model ? ` ${boat.model}` : ""}
                                {boat.year ? ` (${boat.year})` : ""}
                              </p>
                              <p className="text-xs text-gray-400 mt-0.5">
                                {useFeet
                                  ? formatFeetFromMeters(boat.length_meters)
                                  : `${boat.length_meters}m`}{" "}
                                ×{" "}
                                {useFeet
                                  ? formatFeetFromMeters(boat.width_meters)
                                  : `${boat.width_meters}m`}{" "}
                                ·{" "}
                                {t("site.booking.boat.draftSuffix", {
                                  value: boat.draft_meters,
                                })}
                              </p>
                            </div>
                            {!fits ? (
                              <Badge className="bg-red-100 text-red-600 border-0 shrink-0">
                                {t("site.booking.boat.tooLarge")}
                              </Badge>
                            ) : selected ? (
                              <div className="h-8 w-8 rounded-full bg-ocean-600 flex items-center justify-center shrink-0">
                                <Check className="h-4 w-4 text-white" />
                              </div>
                            ) : null}
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                )}

                {dimensionEditBoat && (
                  <div className="rounded-2xl border border-ocean-200 bg-ocean-50/50 p-4 space-y-3">
                    <p className="font-semibold text-gray-900">
                      {t("pricing.completeDimensionsTitle")}
                    </p>
                    <p className="text-sm text-gray-600">
                      {t("pricing.completeDimensionsBody")} —{" "}
                      <span className="font-medium">{dimensionEditBoat.boat_name}</span>
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label>{t("pricing.beamLabel")} (m)</Label>
                        <Input
                          type="number"
                          step="0.1"
                          className="mt-1"
                          value={dimWidth}
                          onChange={(e) => setDimWidth(e.target.value)}
                        />
                      </div>
                      <div>
                        <Label>{t("pricing.draftLabel")} (m)</Label>
                        <Input
                          type="number"
                          step="0.1"
                          className="mt-1"
                          value={dimDraft}
                          onChange={(e) => setDimDraft(e.target.value)}
                        />
                      </div>
                    </div>
                    <Button
                      type="button"
                      disabled={savingDimensions}
                      onClick={async () => {
                        const w = Number(dimWidth);
                        const d = Number(dimDraft);
                        if (!Number.isFinite(w) || w <= 0 || !Number.isFinite(d) || d <= 0) {
                          setValidationError(t("pricing.completeDimensionsBody"));
                          return;
                        }
                        setSavingDimensions(true);
                        const result = await dispatch(
                          updateBoatDimensions({
                            boatId: dimensionEditBoat.id,
                            widthMeters: w,
                            draftMeters: d,
                          }),
                        );
                        setSavingDimensions(false);
                        if (updateBoatDimensions.fulfilled.match(result)) {
                          dispatch(setSelectedBoat(result.payload));
                          setDimensionEditBoat(null);
                          setValidationError(null);
                        }
                      }}
                    >
                      {savingDimensions
                        ? t("site.booking.boat.saving")
                        : t("pricing.saveDimensions")}
                    </Button>
                  </div>
                )}

                {/* Add boat form */}
                {showAddBoat ? (
                  <motion.form
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    onSubmit={handleAddBoat}
                    className="space-y-4 rounded-2xl border border-gray-200 bg-gray-50 p-6"
                  >
                    <h3 className="font-semibold text-gray-900 text-lg">
                      {t("site.booking.boat.addTitle")}
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="sm:col-span-2">
                        <Label className="text-xs font-semibold text-gray-700 mb-1.5 block">
                          {t("site.booking.boat.name")} <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          value={newBoat.boat_name}
                          onChange={(e) =>
                            setNewBoat({
                              ...newBoat,
                              boat_name: e.target.value,
                            })
                          }
                          placeholder={t("site.booking.boat.namePlaceholder")}
                          required
                          className="rounded-xl border-gray-200"
                        />
                      </div>
                      <div>
                        <Label className="text-xs font-semibold text-gray-700 mb-1.5 block">
                          {t("site.booking.boat.type")} <span className="text-red-500">*</span>
                        </Label>
                        <Select
                          value={newBoat.boat_type_id}
                          onValueChange={(v) =>
                            setNewBoat({ ...newBoat, boat_type_id: v })
                          }
                          required
                        >
                          <SelectTrigger className="rounded-xl border-gray-200">
                            <SelectValue
                              placeholder={t("site.booking.boat.typePlaceholder")}
                            />
                          </SelectTrigger>
                          <SelectContent>
                            {filteredBoatTypes.map((t) => (
                              <SelectItem key={t.id} value={t.id.toString()}>
                                {t.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="text-xs font-semibold text-gray-700 mb-1.5 block">
                          {t("site.booking.boat.year")}
                        </Label>
                        <Input
                          type="number"
                          min="1900"
                          max={new Date().getFullYear()}
                          value={newBoat.year}
                          onChange={(e) =>
                            setNewBoat({ ...newBoat, year: e.target.value })
                          }
                          placeholder={t("site.booking.boat.yearPlaceholder")}
                          className="rounded-xl border-gray-200"
                        />
                      </div>
                      <div>
                        <Label className="text-xs font-semibold text-gray-700 mb-1.5 block">
                          {t("site.booking.boat.manufacturer")}
                        </Label>
                        <Input
                          value={newBoat.manufacturer}
                          onChange={(e) =>
                            setNewBoat({
                              ...newBoat,
                              manufacturer: e.target.value,
                            })
                          }
                          placeholder={t("site.booking.boat.manufacturerPlaceholder")}
                          className="rounded-xl border-gray-200"
                        />
                      </div>
                      <div>
                        <Label className="text-xs font-semibold text-gray-700 mb-1.5 block">
                          {t("site.booking.boat.model")}
                        </Label>
                        <Input
                          value={newBoat.model}
                          onChange={(e) =>
                            setNewBoat({ ...newBoat, model: e.target.value })
                          }
                          placeholder={t("site.booking.boat.modelPlaceholder")}
                          className="rounded-xl border-gray-200"
                        />
                      </div>
                    </div>

                    {/* Dimensions */}
                    <div>
                      <Label className="text-xs font-semibold text-gray-700 mb-1.5 block">
                        {t("site.booking.boat.dimensions")}{" "}
                        <span className="text-red-500">*</span>
                      </Label>
                      <div className="grid grid-cols-3 gap-3">
                        {[
                          [t("site.booking.boat.length"), "length_meters", useFeet ? "40" : "15.0"],
                          [t("site.booking.boat.beam"), "width_meters", useFeet ? "14" : "4.5"],
                          [t("site.booking.boat.draft"), "draft_meters", useFeet ? "6" : "2.0"],
                        ].map(([lbl, key, ph]) => (
                          <div key={key}>
                            <p className="text-xs text-gray-500 mb-1">
                              {lbl} {useFeet ? "(ft)" : "(m)"}
                            </p>
                            <Input
                              type="number"
                              step="0.1"
                              value={(newBoat as any)[key]}
                              onChange={(e) =>
                                setNewBoat({
                                  ...newBoat,
                                  [key]: e.target.value,
                                })
                              }
                              placeholder={ph}
                              required
                              className="rounded-xl border-gray-200"
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Photo */}
                    <div>
                      <Label className="text-xs font-semibold text-gray-700 mb-1.5 block">
                        {t("site.booking.boat.photo")}
                      </Label>
                      <input
                        ref={photoInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          setBoatPhotoFile(f);
                          try {
                            setBoatPhotoPreview(await createImagePreviewUrl(f));
                          } catch {}
                        }}
                      />
                      {boatPhotoPreview ? (
                        <div className="relative h-32 rounded-xl overflow-hidden">
                          <img
                            src={boatPhotoPreview}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setBoatPhotoFile(null);
                              setBoatPhotoPreview(null);
                            }}
                            aria-label={t("site.booking.boat.removePhoto")}
                            className="absolute right-2 top-2 rounded-full bg-black/50 p-1 text-white hover:bg-black/70"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => photoInputRef.current?.click()}
                          className="flex h-24 w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-gray-200 text-sm text-gray-400 hover:border-ocean-400 hover:bg-ocean-50/30 hover:text-ocean-600 transition-colors"
                        >
                          <Camera className="h-4 w-4" />{" "}
                          {t("site.booking.boat.uploadPhoto")}
                        </button>
                      )}
                    </div>

                    {/* Optional details */}
                    <Collapsible
                      open={showOptional}
                      onOpenChange={setShowOptional}
                    >
                      <CollapsibleTrigger className="flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-gray-800 transition-colors">
                        <ChevronDown
                          className={`h-4 w-4 transition-transform ${showOptional ? "rotate-180" : ""}`}
                        />
                        {showOptional
                          ? t("site.booking.boat.hideOptional")
                          : t("site.booking.boat.showOptional")}
                      </CollapsibleTrigger>
                      <CollapsibleContent className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {[
                          [
                            t("site.booking.boat.homeMarina"),
                            "home_marina",
                            t("site.booking.boat.homeMarinaPlaceholder"),
                          ],
                          [
                            t("site.booking.boat.registration"),
                            "registration_number",
                            t("site.booking.boat.registrationPlaceholder"),
                          ],
                          [
                            t("site.booking.boat.insuranceProvider"),
                            "insurance_provider",
                            t("site.booking.boat.insuranceProviderPlaceholder"),
                          ],
                          [
                            t("site.booking.boat.insurancePolicy"),
                            "insurance_policy_number",
                            t("site.booking.boat.insurancePolicyPlaceholder"),
                          ],
                        ].map(([lbl, key, ph]) => (
                          <Input
                            key={key}
                            placeholder={`${lbl} — ${ph}`}
                            value={(newBoat as any)[key]}
                            onChange={(e) =>
                              setNewBoat({ ...newBoat, [key]: e.target.value })
                            }
                            className="rounded-xl border-gray-200"
                          />
                        ))}
                      </CollapsibleContent>
                    </Collapsible>

                    <div className="flex flex-wrap gap-3 pt-2">
                      <button
                        type="submit"
                        disabled={isLoading || boatPhotoUploading}
                        className="flex-1 min-h-12 h-auto py-2 rounded-xl bg-ocean-600 text-white text-sm font-semibold transition hover:bg-ocean-700 disabled:opacity-40"
                      >
                        {isLoading || boatPhotoUploading
                          ? t("site.booking.boat.adding")
                          : t("site.booking.boat.add")}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowAddBoat(false);
                          setShowOptional(false);
                        }}
                        className="h-12 px-6 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 transition hover:bg-gray-50"
                      >
                        {t("site.booking.boat.cancel")}
                      </button>
                    </div>
                  </motion.form>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowAddBoat(true)}
                    className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-gray-200 text-sm font-medium text-gray-500 transition hover:border-ocean-400 hover:bg-ocean-50/30 hover:text-ocean-700"
                  >
                    <Plus className="h-4 w-4" /> {t("site.booking.boat.addNew")}
                  </button>
                )}

                {error && (
                  <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {error}
                  </div>
                )}

                {needsMexicoFmmNotice && (
                  <div className="flex items-start gap-3 rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900">
                    <FileText className="h-5 w-5 shrink-0 text-sky-600 mt-0.5" />
                    <div>
                      <p className="font-semibold">{t("site.booking.boat.fmmTitle")}</p>
                      <p className="mt-0.5 text-sky-800/90">
                        {t("site.booking.boat.fmmBody")}
                      </p>
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* ════════════════ STEP 2: Pre-checkout ════════════════ */}
            {step === "pre-checkout" && (
              <motion.div
                key="pre-checkout"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">
                    {t("site.booking.preCheckout.title")}
                  </h2>
                  <p className="text-gray-500 text-sm mt-1">
                    {canDeferCheckoutSteps
                      ? t("site.booking.preCheckout.subtitleDeferrable")
                      : t("site.booking.preCheckout.subtitleRequired")}
                  </p>
                </div>

                {(error || validationError) && (
                  <div
                    id="booking-flow-validation-error"
                    className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {validationError || error}
                  </div>
                )}

                <PreCheckoutStepsForm
                  steps={checkoutPreCheckoutSteps}
                  onError={setValidationError}
                />

              </motion.div>
            )}

            {/* ════════════════ STEP 3: Payment ════════════════ */}
            {step === "payment" && (
              <motion.div
                key="payment"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">
                    {t("site.booking.payment.title")}
                  </h2>
                  <p className="text-gray-500 text-sm mt-1">
                    {t("site.booking.payment.subtitle")}
                  </p>
                </div>

                {/* Recap for mobile */}
                <div className="lg:hidden rounded-2xl border border-gray-100 bg-gray-50 p-4 space-y-3 text-sm">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-gray-400 text-xs">
                        {t("site.booking.summary.checkIn")}
                      </p>
                      <p className="font-semibold text-gray-900">
                        {fmtDate(dateRange.checkIn)}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-xs">
                        {t("site.booking.summary.checkOut")}
                      </p>
                      <p className="font-semibold text-gray-900">
                        {fmtDate(dateRange.checkOut)}
                      </p>
                    </div>
                  </div>
                  <div className="flex justify-between border-t border-gray-200 pt-3 font-bold text-gray-900">
                    <span>{t("site.booking.price.total")}</span>
                    <span>{fmtMoney(displayTotal)}</span>
                  </div>
                </div>

                {chargingSavedMethod || paymentStatus === "processing" ? (
                  <div className="rounded-2xl border border-ocean-200 bg-ocean-50/40 p-10 text-center">
                    <Loader2 className="mx-auto mb-4 h-10 w-10 animate-spin text-ocean-600" />
                    <p className="text-base font-semibold text-gray-900">
                      {t("site.booking.payment.submitting")}
                    </p>
                    <p className="mt-1 text-sm text-gray-500">
                      {t("site.booking.payment.keepOpen")}
                    </p>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center">
                    <div className="mx-auto mb-4 h-16 w-16 rounded-2xl bg-ocean-50 flex items-center justify-center">
                      <CreditCard className="h-8 w-8 text-ocean-600" />
                    </div>
                    <p className="text-gray-500 text-sm mb-2">
                      {paymentMethods.length > 0
                        ? t("site.booking.payment.selectSaved")
                        : t("site.booking.payment.addToContinue")}
                    </p>
                    <p className="text-gray-400 text-xs mb-6">
                      {t("site.booking.payment.estimatedNote", {
                        total: fmtMoney(displayTotal),
                        count: nights,
                      })}
                    </p>

                    {paymentMethods.length > 0 ? (
                      <div className="space-y-4 text-left max-w-xl mx-auto">
                        <div className="space-y-2">
                          {paymentMethods.map((pm) => (
                            <button
                              key={pm.id}
                              type="button"
                              onClick={() =>
                                setSelectedSavedPaymentMethodId(pm.id)
                              }
                              className={`w-full rounded-xl border px-4 py-3 flex items-center justify-between transition ${selectedSavedPaymentMethodId === pm.id ? "border-ocean-500 bg-ocean-50" : "border-gray-200 bg-white hover:border-ocean-300"}`}
                            >
                              <div className="flex items-center gap-3">
                                <div className="h-8 w-8 rounded-lg bg-gray-100 flex items-center justify-center">
                                  <CreditCard className="h-4 w-4 text-gray-500" />
                                </div>
                                <div>
                                  <p className="text-sm font-semibold text-gray-900 capitalize">
                                    {pm.brand} •••• {pm.last4}
                                  </p>
                                  <p className="text-xs text-gray-500">
                                    {t("site.booking.payment.expires", {
                                      month: pm.expMonth,
                                      year: pm.expYear,
                                    })}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                {pm.isDefault && (
                                  <Badge className="bg-gray-100 text-gray-700 border-0">
                                    {t("site.booking.payment.default")}
                                  </Badge>
                                )}
                                {selectedSavedPaymentMethodId === pm.id && (
                                  <Check className="h-4 w-4 text-ocean-600" />
                                )}
                              </div>
                            </button>
                          ))}
                        </div>

                        <div className="flex flex-wrap gap-3 justify-center">
                          <button
                            type="button"
                            disabled={
                              isLoading || !selectedSavedPaymentMethodId
                            }
                            onClick={async () => {
                              if (
                                !selectedBoat ||
                                !currentUser ||
                                !selectedSavedPaymentMethodId
                              )
                                return;
                              setChargingSavedMethod(true);
                              setResultOutcome(null);
                              dispatch(setPaymentStatus("processing"));
                              try {
                                const result = await dispatch(
                                  createBookingRequest({
                                    marinaId: marina.id,
                                    boatId: selectedBoat.id,
                                    slipId:
                                      serviceType === "slip" && slip?.id
                                        ? slip.id
                                        : undefined,
                                    paymentMethodId:
                                      selectedSavedPaymentMethodId,
                                    checkIn: dateRange.checkIn!.split("T")[0],
                                    checkOut: dateRange.checkOut!.split("T")[0],
                                    specialRequests:
                                      Object.entries(preCheckoutResponses)
                                        .length > 0
                                        ? Object.entries(preCheckoutResponses)
                                            .map(([k, v]) => `${k}: ${v}`)
                                            .join("; ")
                                        : undefined,
                                    serviceType,
                                  }),
                                );

                                if (
                                  !createBookingRequest.fulfilled.match(result)
                                ) {
                                  setChargingSavedMethod(false);
                                  setResultOutcome("failure");
                                  dispatch(setPaymentStatus("failed"));
                                  return;
                                }

                                await handleBookingRequestSuccess(
                                  result.payload.bookingId,
                                );
                              } catch (err: any) {
                                setChargingSavedMethod(false);
                                setResultOutcome("failure");
                                dispatch(setPaymentStatus("failed"));
                                dispatch(
                                  setPaymentError(
                                    err?.message ||
                                      t("site.booking.errors.submitRequest"),
                                  ),
                                );
                              }
                            }}
                            className="inline-flex h-12 items-center gap-2 rounded-xl bg-gradient-to-r from-ocean-600 to-ocean-700 px-8 text-white font-semibold text-sm transition hover:from-ocean-700 hover:to-ocean-800 disabled:opacity-40 shadow-md shadow-ocean-600/20"
                          >
                            {isLoading ? (
                              <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                {t("site.booking.payment.processing")}
                              </>
                            ) : (
                              <>
                                {t("site.booking.payment.submitRequest")}
                                <ChevronRight className="h-4 w-4" />
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={isLoading}
                            onClick={() => dispatch(createSetupIntent())}
                            className="inline-flex h-12 items-center gap-2 rounded-xl border border-gray-200 px-6 text-gray-700 font-semibold text-sm transition hover:bg-gray-50 disabled:opacity-40"
                          >
                            <Plus className="h-4 w-4" />{" "}
                            {t("site.booking.payment.addNewCard")}
                          </button>
                        </div>
                      </div>
                    ) : setupIntentClientSecret ? (
                      <div className="max-w-xl mx-auto text-left">
                        <Elements
                          stripe={stripePromise}
                          options={{
                            clientSecret: setupIntentClientSecret,
                            // Stripe's card fields, labels and its own errors follow the site language.
                            locale: appLocale === "es" ? "es-419" : "en",
                            appearance: {
                              theme: "stripe",
                              variables: {
                                colorPrimary: "#0369a1",
                                borderRadius: "8px",
                              },
                            },
                          }}
                        >
                          <SetupPaymentMethodForm
                            onSuccess={() => {
                              dispatch(clearSetupIntentClientSecret());
                              dispatch(fetchSavedPaymentMethods());
                            }}
                            onError={(e) => dispatch(setPaymentError(e))}
                            onProcessing={(p) =>
                              dispatch(
                                setPaymentStatus(p ? "processing" : "idle"),
                              )
                            }
                          />
                        </Elements>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={isLoading}
                        onClick={() => dispatch(createSetupIntent())}
                        className="inline-flex h-12 items-center gap-2 rounded-xl bg-gradient-to-r from-ocean-600 to-ocean-700 px-10 text-white font-semibold text-sm transition hover:from-ocean-700 hover:to-ocean-800 disabled:opacity-40 shadow-md shadow-ocean-600/20"
                      >
                        {isLoading ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            {t("site.booking.payment.preparing")}
                          </>
                        ) : (
                          <>
                            {t("site.booking.payment.addPaymentMethod")}
                            <ChevronRight className="h-4 w-4" />
                          </>
                        )}
                      </button>
                    )}
                  </div>
                )}

                {(error || paymentError) &&
                  paymentStatus !== "succeeded" &&
                  resultOutcome !== "success" && (
                  <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {paymentError || error}
                  </div>
                )}

                <button
                  type="button"
                  disabled={
                    paymentStatus === "processing" || chargingSavedMethod
                  }
                  onClick={() =>
                    setStep(
                      checkoutPreCheckoutSteps.length > 0
                        ? "pre-checkout"
                        : "boat",
                    )
                  }
                  className="flex items-center gap-1.5 text-sm font-medium text-gray-400 hover:text-gray-700 transition disabled:opacity-30"
                >
                  <ChevronLeft className="h-4 w-4" />{" "}
                  {t("site.booking.payment.back")}
                </button>
              </motion.div>
            )}

            {/* ════════════════ STEP 4: Result ════════════════ */}
            {step === "result" && (
              <motion.div
                key="result"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
              >
                {(resultOutcome === "success" ||
                  paymentStatus === "succeeded") && (
                  <>
                    <Confetti
                      width={window.innerWidth}
                      height={window.innerHeight}
                      recycle={false}
                      numberOfPieces={220}
                      gravity={0.08}
                    />
                    <div className="py-12 text-center">
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{
                          delay: 0.2,
                          type: "spring",
                          stiffness: 200,
                        }}
                        className="mx-auto mb-6 h-24 w-24 rounded-full bg-emerald-100 flex items-center justify-center"
                      >
                        <CheckCircle
                          className="h-13 w-13 text-emerald-600"
                          style={{ height: 52, width: 52 }}
                        />
                      </motion.div>
                      <motion.h2
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.4 }}
                        className="text-3xl font-bold text-gray-900 mb-2"
                      >
                        {t("site.booking.result.successTitle")}
                      </motion.h2>
                      <motion.p
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.6 }}
                        className="text-gray-500 mb-8 max-w-sm mx-auto"
                      >
                        {t("site.booking.result.successBody")}
                      </motion.p>

                      <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.8 }}
                        className="mx-auto max-w-sm rounded-2xl border border-gray-200 bg-gray-50 p-6 text-left mb-8"
                      >
                        <h4 className="font-semibold text-gray-900 mb-4">
                          {t("site.booking.result.summaryTitle")}
                        </h4>
                        <div className="space-y-2.5 text-sm">
                          {[
                            [t("site.booking.result.bookingId"), `#${bookingId}`],
                            [t("site.booking.result.marina"), marina.name],
                            ...(slip?.slipNumber && slip.slipNumber !== "N/A"
                              ? [[t("site.booking.result.slip"), slip.slipNumber]]
                              : []),
                            [t("site.booking.result.checkIn"), fmtDate(dateRange.checkIn)],
                            [t("site.booking.result.checkOut"), fmtDate(dateRange.checkOut)],
                            [
                              t("site.booking.result.duration"),
                              t("site.booking.summary.nights", { count: nights }),
                            ],
                          ].map(([label, value]) => (
                            <div key={label} className="flex justify-between">
                              <span className="text-gray-500">{label}</span>
                              <span className="font-medium text-gray-900">
                                {value}
                              </span>
                            </div>
                          ))}
                          <div className="flex justify-between font-bold text-gray-900 pt-3 border-t border-gray-200 text-base">
                            <span>{t("site.booking.price.estimatedTotal")}</span>
                            <span className="text-ocean-600">
                              {fmtMoney(totalCost)}
                            </span>
                          </div>
                        </div>
                      </motion.div>

                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 1.0 }}
                        className="flex flex-col sm:flex-row justify-center gap-3"
                      >
                        {needsMexicoFmmNotice && bookingId ? (
                          <button
                            type="button"
                            onClick={() =>
                              window.location.assign(
                                `/reservations/${bookingId}/arrival`,
                              )
                            }
                            className="h-12 px-8 rounded-xl bg-gradient-to-r from-ocean-600 to-ocean-700 text-white font-semibold text-sm transition hover:from-ocean-700 hover:to-ocean-800 shadow-md inline-flex items-center justify-center gap-2"
                          >
                            <FileText className="h-4 w-4" />
                            {t("site.booking.result.completeFmm")}
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={onBack}
                          className="h-12 px-8 rounded-xl border-2 border-gray-200 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                        >
                          {t("site.booking.result.backToMarina")}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            window.location.assign("/reservations")
                          }
                          className={`h-12 px-8 rounded-xl text-sm font-semibold transition ${
                            needsMexicoFmmNotice
                              ? "border-2 border-gray-200 text-gray-700 hover:bg-gray-50"
                              : "bg-gradient-to-r from-ocean-600 to-ocean-700 text-white hover:from-ocean-700 hover:to-ocean-800 shadow-md"
                          }`}
                        >
                          {t("site.booking.result.viewReservations")}
                        </button>
                      </motion.div>
                    </div>
                  </>
                )}

                {resultOutcome !== "success" &&
                  paymentStatus !== "succeeded" &&
                  (resultOutcome === "failure" ||
                    paymentStatus === "failed") && (
                  <div className="py-12 text-center">
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{
                        delay: 0.2,
                        type: "spring",
                        stiffness: 200,
                      }}
                      className="mx-auto mb-6 h-24 w-24 rounded-full bg-red-100 flex items-center justify-center"
                    >
                      <XCircle
                        className="text-red-600"
                        style={{ height: 52, width: 52 }}
                      />
                    </motion.div>
                    <h2 className="text-3xl font-bold text-gray-900 mb-2">
                      {isChargedUnconfirmed
                        ? t("site.booking.result.notConfirmedTitle")
                        : t("site.booking.result.failedTitle")}
                    </h2>
                    <p className="text-gray-500 mb-6">
                      {isChargedUnconfirmed
                        ? t("site.booking.result.notConfirmedBody")
                        : t("site.booking.result.failedBody")}
                    </p>
                    {paymentError && (
                      <div className="mx-auto max-w-sm rounded-xl border border-red-200 bg-red-50 p-4 mb-6">
                        <p className="text-sm text-red-700">{paymentError}</p>
                      </div>
                    )}
                    <div className="flex flex-wrap justify-center gap-3">
                      {isChargedUnconfirmed ? (
                        <button
                          type="button"
                          onClick={() =>
                            window.location.assign("/reservations")
                          }
                          className="h-12 px-6 rounded-xl bg-ocean-600 text-white text-sm font-semibold transition hover:bg-ocean-700"
                        >
                          {t("site.booking.result.viewReservations")}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setResultOutcome(null);
                            setChargingSavedMethod(false);
                            dispatch(resetPaymentAttempt());
                            setStep("payment");
                          }}
                          className="h-12 px-6 rounded-xl border-2 border-gray-200 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                        >
                          {t("site.booking.result.tryAgain")}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {showStickyChrome && (
        <footer className="fixed bottom-0 left-0 right-0 z-40 border-t border-gray-100 bg-white/95 backdrop-blur-sm">
          {showStickyActions && (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3">
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (step === "pre-checkout") {
                      setStep("boat");
                      setValidationError(null);
                      return;
                    }
                    onBack();
                  }}
                  className="flex h-12 items-center gap-1.5 px-5 rounded-xl border-2 border-gray-200 text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
                >
                  <ChevronLeft className="h-4 w-4" />{" "}
                  {t("site.booking.actions.back")}
                </button>
                <button
                  type="button"
                  onClick={
                    step === "pre-checkout"
                      ? continueFromPreCheckout
                      : continueFromBoat
                  }
                  disabled={step === "boat" && !selectedBoat}
                  className="flex-1 h-12 rounded-xl bg-gradient-to-r from-ocean-600 to-ocean-700 text-white font-semibold text-sm transition hover:from-ocean-700 hover:to-ocean-800 disabled:opacity-30 disabled:cursor-not-allowed shadow-md shadow-ocean-600/20 flex items-center justify-center gap-2"
                >
                  {t("site.booking.actions.continue")}{" "}
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              {step === "pre-checkout" && canDeferCheckoutSteps && (
                <button
                  type="button"
                  onClick={continueFromPreCheckoutLater}
                  className="mt-2 w-full text-center text-sm font-medium text-gray-500 hover:text-gray-800 transition"
                >
                  {t("site.booking.actions.fillLater")}
                </button>
              )}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 px-4 pt-2.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] text-xs text-gray-400">
            <span>© {new Date().getFullYear()} DockNow</span>
            <a href="/privacy" className="hover:text-gray-600 transition-colors">
              {t("site.booking.footer.privacy")}
            </a>
            <a href="/terms" className="hover:text-gray-600 transition-colors">
              {t("site.booking.footer.terms")}
            </a>
            <a href="/support" className="hover:text-gray-600 transition-colors">
              {t("site.booking.footer.support")}
            </a>
            <span className="flex items-center gap-1">
              <Lock className="h-3 w-3" /> {t("site.booking.footer.secureCheckout")}
            </span>
          </div>
        </footer>
      )}
    </div>
  );
};

export default BookingFlow;
