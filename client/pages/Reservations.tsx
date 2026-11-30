import React, { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { Link } from "react-router-dom";
import { useGuestLocale } from "@/i18n/useGuestLocale";
import { translateDocReviewListSummary } from "@/lib/bookingReviewI18n";
import { translateBookingRequestStatus } from "@/lib/bookingReviewI18n";
import {
  translateArrivalDocsCta,
  translateArrivalDocsStatus,
  translateArrivalDocsSubtitle,
} from "@/lib/preCheckoutI18n";
import {
  translateFmmCtaSubtitle,
  translateFmmCtaTitle,
} from "@/lib/fmmI18n";
import Layout from "@/components/Layout";
import MetaHelmet from "@/components/MetaHelmet";
import { ReservationsPageSkeleton } from "@/components/ui/page-skeletons";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { AnimatePresence, motion } from "framer-motion";
import {
  Calendar,
  MapPin,
  Clock,
  Anchor,
  Layers,
  Wrench,
  Plus,
  Filter,
  ArrowRight,
  Loader2,
  Ship,
  AlertCircle,
  MessageSquareText,
  FileText,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  fetchReservations,
  respondToPricingRevision,
  setStatusFilter,
  type Reservation,
} from "@/store/slices/reservationsSlice";
import { isMexicoMarina } from "@shared/fmm";
import type { ArrivalDocsStatus } from "@shared/preCheckout";
import type { FmmConciergeStatus } from "@shared/fmm";
import ReservationsTripMap from "@/components/ReservationsTripMap";
import { parseLocalDate } from "@/lib/utils";

const Reservations = () => {
  const dispatch = useAppDispatch();
  const { t, translateError, dateFnsLocale, formatAdminDate } =
    useGuestLocale();
  const {
    filteredReservations,
    selectedStatus,
    isLoading,
    error,
  } = useAppSelector((state) => state.reservations);

  const [statusFilter, setStatusFilterLocal] = useState("all");
  const [serviceTypeFilter, setServiceTypeFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(min-width: 1024px)").matches,
  );

  useEffect(() => {
    dispatch(
      fetchReservations(statusFilter === "all" ? undefined : statusFilter),
    );
  }, [dispatch, statusFilter]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const apply = () => setIsDesktop(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  const handleStatusFilterChange = (status: string) => {
    setStatusFilterLocal(status);
    dispatch(setStatusFilter(status));
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "confirmed":
        return "bg-accent/10 text-accent border-accent/30";
      case "pending":
        return "bg-secondary text-secondary-foreground border-border";
      case "pending_approval":
        return "bg-primary/10 text-primary border-primary/30";
      case "cancelled":
        return "bg-destructive/10 text-destructive border-destructive/30";
      case "completed":
        return "bg-muted text-muted-foreground border-border";
      default:
        return "bg-muted text-foreground border-border";
    }
  };

  const getStatusLabel = (status: string) =>
    translateBookingRequestStatus(status, t);

  const formatDate = (dateString: string) => formatAdminDate(dateString);

  const formatShortRange = (checkIn: string, checkOut: string) => {
    const inD = parseLocalDate(checkIn);
    const outD = parseLocalDate(checkOut);
    const sameMonth =
      inD.getMonth() === outD.getMonth() &&
      inD.getFullYear() === outD.getFullYear();
    if (sameMonth) {
      return `${format(inD, "MMM d", { locale: dateFnsLocale })} – ${format(outD, "d", { locale: dateFnsLocale })}`;
    }
    return `${formatDate(checkIn)} – ${formatDate(checkOut)}`;
  };

  const getServiceTypeMeta = (serviceType?: string) => {
    switch (serviceType) {
      case "dry_stack":
        return {
          label: t("guest.reservations.serviceType.dry_stack"),
          className: "bg-primary/10 text-primary border-primary/30",
          icon: Layers,
        };
      case "shipyard_maintenance":
        return {
          label: t("guest.reservations.serviceType.shipyard_maintenance"),
          className: "bg-muted text-muted-foreground border-border",
          icon: Wrench,
        };
      default:
        return {
          label: t("guest.reservations.serviceType.slip"),
          className: "bg-ocean-50 text-ocean-800 border-ocean-200",
          icon: Anchor,
        };
    }
  };

  const displayedReservations = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return filteredReservations.filter((reservation) => {
      const matchesServiceType =
        serviceTypeFilter === "all" ||
        reservation.serviceType === serviceTypeFilter;

      const matchesSearch =
        !normalizedSearch ||
        reservation.marina.name.toLowerCase().includes(normalizedSearch) ||
        reservation.marina.city.toLowerCase().includes(normalizedSearch);

      return matchesServiceType && matchesSearch;
    });
  }, [filteredReservations, serviceTypeFilter, searchTerm]);

  const { upcomingTrips, previousTrips, upcomingCount } = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const upcoming: Reservation[] = [];
    const previous: Reservation[] = [];

    for (const reservation of displayedReservations) {
      const checkOut = parseLocalDate(reservation.checkOutDate);
      checkOut.setHours(0, 0, 0, 0);
      const isPast =
        checkOut < today ||
        reservation.status === "completed" ||
        reservation.status === "cancelled";
      if (isPast) previous.push(reservation);
      else upcoming.push(reservation);
    }

    return {
      upcomingTrips: upcoming,
      previousTrips: previous,
      upcomingCount: upcoming.length,
    };
  }, [displayedReservations]);

  useEffect(() => {
    if (displayedReservations.length === 0) {
      setSelectedId(null);
      return;
    }
    if (
      selectedId == null ||
      !displayedReservations.some((r) => r.id === selectedId)
    ) {
      setSelectedId(displayedReservations[0].id);
    }
  }, [displayedReservations, selectedId]);

  const selected = useMemo(
    () => displayedReservations.find((r) => r.id === selectedId) || null,
    [displayedReservations, selectedId],
  );

  const selectTrip = (id: number) => {
    setSelectedId(id);
    if (!isDesktop) {
      setMobileDetailOpen(true);
    }
  };

  const needsFmm = (reservation: Reservation) =>
    (reservation.needsFmm || isMexicoMarina(reservation.marina.country)) &&
    reservation.status !== "cancelled";

  const needsArrivalDocs = (reservation: Reservation) =>
    Boolean(reservation.needsArrivalDocs) &&
    reservation.status !== "cancelled";

  const docReviewHint = (reservation: Reservation) =>
    reservation.docReviewSummary
      ? translateDocReviewListSummary(
          reservation.docReviewSummary,
          reservation.status,
          t,
        )
      : null;

  const daysUntil = (checkIn: string) => {
    const start = parseLocalDate(checkIn);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    start.setHours(0, 0, 0, 0);
    return Math.round(
      (start.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
    );
  };

  const renderTripListItem = (reservation: Reservation, index: number) => {
    const serviceTypeMeta = getServiceTypeMeta(reservation.serviceType);
    const ServiceTypeIcon = serviceTypeMeta.icon;
    const isSelected = reservation.id === selectedId;
    const fmm = needsFmm(reservation);
    const arrivalDocs = needsArrivalDocs(reservation);
    const reviewHint = docReviewHint(reservation);

    return (
      <motion.button
        key={reservation.id}
        type="button"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: Math.min(index * 0.03, 0.24) }}
        onClick={() => selectTrip(reservation.id)}
        className={`group flex w-full items-center gap-3.5 rounded-2xl border p-2.5 text-left transition-all duration-200 ${
          isSelected
            ? "border-ocean-400 bg-white shadow-md shadow-ocean-600/12 ring-2 ring-ocean-500/25"
            : "border-transparent bg-white/80 shadow-sm hover:border-navy-100 hover:bg-white hover:shadow-md"
        }`}
      >
        <div className="relative h-[72px] w-[72px] shrink-0 overflow-hidden rounded-xl bg-navy-900 sm:h-20 sm:w-20">
          {reservation.marina.coverImageUrl ? (
            <img
              src={reservation.marina.coverImageUrl}
              alt=""
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-ocean-700 to-navy-900">
              <ServiceTypeIcon className="h-6 w-6 text-white/45" />
            </div>
          )}
          {fmm ? (
            <span className="absolute bottom-1 right-1 inline-flex items-center rounded-md bg-navy-950/75 px-1 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white backdrop-blur-sm">
              FMM
            </span>
          ) : arrivalDocs ? (
            <span className="absolute bottom-1 right-1 inline-flex items-center rounded-md bg-navy-950/75 px-1 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white backdrop-blur-sm">
              {t("guest.reservations.badgeDocs")}
            </span>
          ) : null}
        </div>

        <div className="min-w-0 flex-1 py-0.5">
          <div className="flex items-start justify-between gap-2">
            <p className="truncate text-[15px] font-bold leading-snug text-navy-900">
              {reservation.marina.city || reservation.marina.name}
            </p>
            <Badge
              className={`${getStatusColor(reservation.status)} border shrink-0 text-[10px] px-2 py-0`}
            >
              {getStatusLabel(reservation.status)}
            </Badge>
          </div>
          <p className="mt-0.5 truncate text-sm text-navy-500">
            {formatShortRange(
              reservation.checkInDate,
              reservation.checkOutDate,
            )}
          </p>
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <span className="inline-flex min-w-0 items-center gap-1 text-xs text-navy-400">
              <Ship className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{reservation.boat?.name}</span>
            </span>
            <span className="shrink-0 text-sm font-bold text-navy-900">
              ${reservation.totalAmount.toFixed(0)}
            </span>
          </div>
          {reviewHint ? (
            <p className="mt-1 truncate text-[11px] font-medium text-primary">
              {reviewHint}
            </p>
          ) : null}
        </div>
      </motion.button>
    );
  };

  const TripDetail = ({ reservation }: { reservation: Reservation }) => {
    const dispatch = useAppDispatch();
    const [revisionBusy, setRevisionBusy] = useState(false);
    const serviceTypeMeta = getServiceTypeMeta(reservation.serviceType);
    const ServiceTypeIcon = serviceTypeMeta.icon;
    const until = daysUntil(reservation.checkInDate);
    const fmm = needsFmm(reservation);
    const arrivalDocs = needsArrivalDocs(reservation);
    const reviewHint = docReviewHint(reservation);

    return (
      <div className="space-y-5">
        <div className="relative h-40 overflow-hidden rounded-2xl bg-navy-900">
          {reservation.marina.coverImageUrl ? (
            <img
              src={reservation.marina.coverImageUrl}
              alt={reservation.marina.name}
              className="h-full w-full object-cover opacity-90"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-ocean-800 via-navy-900 to-navy-950" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-950/30 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-lg font-bold text-white leading-tight">
                  {reservation.marina.name}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-white/75">
                  <MapPin className="h-3.5 w-3.5" />
                  {reservation.marina.city}
                  {reservation.marina.state
                    ? `, ${reservation.marina.state}`
                    : ""}
                </p>
              </div>
              <Badge
                className={`${getStatusColor(reservation.status)} border shrink-0`}
              >
                {getStatusLabel(reservation.status)}
              </Badge>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Badge
            className={`${serviceTypeMeta.className} border inline-flex items-center gap-1.5`}
          >
            <ServiceTypeIcon className="h-3.5 w-3.5" />
            {serviceTypeMeta.label}
          </Badge>
          {reservation.slip?.number ? (
            <Badge className="border border-navy-200 bg-white text-navy-700">
              {t("guest.reservations.slipLabel", {
                number: reservation.slip.number,
              })}
            </Badge>
          ) : null}
          {until >= 0 && until <= 60 ? (
            <Badge className="border border-ocean-200 bg-ocean-50 text-ocean-800">
              {until === 0
                ? t("guest.reservations.arrivingToday")
                : until === 1
                  ? t("guest.reservations.arrivesTomorrow")
                  : t("guest.reservations.inDays", { count: until })}
            </Badge>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-3">
          {[
            {
              label: t("guest.reservations.checkIn"),
              value: formatDate(reservation.checkInDate),
              icon: Calendar,
            },
            {
              label: t("guest.reservations.checkOut"),
              value: formatDate(reservation.checkOutDate),
              icon: Calendar,
            },
            {
              label: t("guest.reservations.nights"),
              value: `${reservation.totalDays}`,
              icon: Clock,
            },
            {
              label: t("guest.reservations.vessel"),
              value: reservation.boat?.name || "—",
              icon: Ship,
            },
          ].map(({ label, value, icon: Icon }) => (
            <div
              key={label}
              className="rounded-xl border border-navy-100 bg-navy-50/60 px-3.5 py-3"
            >
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-navy-400">
                <Icon className="h-3 w-3" />
                {label}
              </p>
              <p className="mt-1 text-sm font-bold text-navy-900 truncate">
                {value}
              </p>
            </div>
          ))}
        </div>

        <div className="flex items-end justify-between rounded-xl border border-navy-100 bg-white px-4 py-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-navy-400">
              {t("guest.reservations.totalPaid")}
            </p>
            <p className="mt-0.5 text-2xl font-black tracking-tight text-navy-900">
              ${reservation.totalAmount.toFixed(2)}
            </p>
          </div>
          <p className="text-xs text-navy-400">#{reservation.id}</p>
        </div>

        {reservation.pricingRevision?.status === "pending_guest" && (
          <div className="rounded-xl border border-ocean-200 bg-ocean-50/80 p-4 space-y-3">
            <p className="font-semibold text-navy-900">
              {t("pricing.revisionBannerTitle")}
            </p>
            <p className="text-sm text-navy-600">
              {t("pricing.revisionBannerBody", {
                marina: reservation.marina.name,
                current: reservation.totalAmount.toFixed(2),
                previous: (
                  reservation.pricingRevision.previousTotalAmount ??
                  reservation.totalAmount
                ).toFixed(2),
              })}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                disabled={revisionBusy}
                onClick={async () => {
                  setRevisionBusy(true);
                  const result = await dispatch(
                    respondToPricingRevision({
                      bookingId: reservation.id,
                      action: "accept",
                    }),
                  );
                  setRevisionBusy(false);
                  if (respondToPricingRevision.fulfilled.match(result)) {
                    dispatch(fetchReservations(undefined));
                  }
                }}
              >
                {t("pricing.revisionAccept")}
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={revisionBusy}
                onClick={async () => {
                  setRevisionBusy(true);
                  const result = await dispatch(
                    respondToPricingRevision({
                      bookingId: reservation.id,
                      action: "decline",
                    }),
                  );
                  setRevisionBusy(false);
                  if (respondToPricingRevision.fulfilled.match(result)) {
                    dispatch(fetchReservations(undefined));
                  }
                }}
              >
                {t("pricing.revisionDecline")}
              </Button>
            </div>
          </div>
        )}

        {reviewHint ? (
          <div className="rounded-xl border border-primary/20 bg-primary/5 px-4 py-3">
            <p className="flex items-start gap-2 text-sm font-medium text-primary">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              {reviewHint}
            </p>
            {reservation.docReviewSummary ? (
              <p className="mt-1 pl-6 text-xs text-muted-foreground">
                {t("guest.reservations.docReviewProgress", {
                  approved: reservation.docReviewSummary.approved,
                  total:
                    reservation.docReviewSummary.requiredTotal ||
                    reservation.docReviewSummary.total,
                })}
              </p>
            ) : null}
          </div>
        ) : null}

        {fmm ? (
          <Link
            to={`/reservations/${reservation.id}/arrival`}
            className="block"
          >
            <div className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-ocean-600 to-ocean-800 p-4 text-white shadow-lg shadow-ocean-600/25 transition hover:shadow-ocean-600/35">
              <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/10" />
              <div className="relative flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold leading-snug">
                    {translateFmmCtaTitle(
                      reservation.fmmStatus as FmmConciergeStatus | null,
                      t,
                    )}
                  </p>
                  <p className="mt-0.5 text-sm text-ocean-100/90">
                    {translateFmmCtaSubtitle(
                      reservation.fmmStatus as FmmConciergeStatus | null,
                      t,
                    )}
                  </p>
                </div>
                <ChevronRight className="mt-1 h-5 w-5 shrink-0 opacity-80 transition group-hover:translate-x-0.5" />
              </div>
            </div>
          </Link>
        ) : null}

        {arrivalDocs ? (
          <Link
            to={`/reservations/${reservation.id}/arrival`}
            className="block"
          >
            <div className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-navy-700 to-navy-950 p-4 text-white shadow-lg shadow-navy-900/20 transition hover:shadow-navy-900/30">
              <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/10" />
              <div className="relative flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold leading-snug">
                    {translateArrivalDocsCta(
                      (reservation.arrivalDocsStatus ||
                        "not_started") as ArrivalDocsStatus,
                      t,
                    )}
                  </p>
                  <p className="mt-0.5 text-sm text-white/80">
                    {translateArrivalDocsStatus(
                      (reservation.arrivalDocsStatus ||
                        "not_started") as ArrivalDocsStatus,
                      t,
                    )}{" "}
                    — {translateArrivalDocsSubtitle(t)}
                  </p>
                </div>
                <ChevronRight className="mt-1 h-5 w-5 shrink-0 opacity-80 transition group-hover:translate-x-0.5" />
              </div>
            </div>
          </Link>
        ) : null}

        <div className="flex flex-col gap-2">
          <Link to={`/discover/${reservation.marina.slug}`}>
            <Button
              variant="outline"
              className="h-11 w-full justify-between rounded-xl border-navy-200 font-semibold"
            >
              {t("guest.reservations.viewMarina")}
              <ExternalLink className="h-4 w-4 text-navy-400" />
            </Button>
          </Link>
          <Link to={`/reservations/${reservation.id}/conversation`}>
            <Button
              variant="outline"
              className="h-11 w-full justify-between rounded-xl border-navy-200 font-semibold"
            >
              <span className="inline-flex items-center gap-2">
                <MessageSquareText className="h-4 w-4 text-ocean-600" />
                {t("guest.reservations.conversation")}
              </span>
              <ChevronRight className="h-4 w-4 text-navy-400" />
            </Button>
          </Link>
        </div>
      </div>
    );
  };

  return (
    <Layout>
      <MetaHelmet
        title={t("guest.reservations.metaTitle")}
        description={t("guest.reservations.metaDescription")}
        keywords="docknow reservations dashboard, marina reservations, dry stack bookings, shipyard bookings, booking management"
        url={typeof window !== "undefined" ? window.location.href : ""}
        type="website"
        noindex={true}
      />
      <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-ocean-50 via-navy-50/40 to-navy-50/20">
        <div className="relative overflow-hidden bg-navy-950 pt-28 pb-16">
          <motion.div
            animate={{ x: [-20, 20], opacity: [0.12, 0.2, 0.12] }}
            transition={{ duration: 14, repeat: Infinity, repeatType: "mirror" }}
            className="absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-ocean-500 blur-[100px]"
          />
          <motion.div
            animate={{ y: [-12, 12], opacity: [0.08, 0.15, 0.08] }}
            transition={{ duration: 11, repeat: Infinity, repeatType: "mirror" }}
            className="absolute -top-10 right-10 h-64 w-64 rounded-full bg-cyan-400 blur-[90px]"
          />
          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between"
            >
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-ocean-300">
                  {t("guest.reservations.guestDashboard")}
                </p>
                <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  {t("guest.reservations.pageTitle")}
                </h1>
                <p className="mt-2 max-w-xl text-ocean-100/75">
                  {upcomingCount > 0
                    ? t("guest.reservations.upcomingSubtitle", {
                        count: upcomingCount,
                      })
                    : t("guest.reservations.upcomingSubtitleEmpty")}
                </p>
              </div>
              <Link to="/discover">
                <Button className="h-11 rounded-xl bg-white px-5 font-semibold text-navy-900 hover:bg-ocean-50">
                  <Plus className="mr-2 h-4 w-4" />
                  {t("guest.reservations.newBooking")}
                </Button>
              </Link>
            </motion.div>
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 }}
            className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
          >
            <div>
              <h2 className="text-xl font-bold text-navy-900">
                {t("guest.reservations.yourTrips")}
              </h2>
              <p className="text-sm text-navy-500">
                {t("guest.reservations.selectTripHint")}
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <Select
                value={serviceTypeFilter}
                onValueChange={setServiceTypeFilter}
              >
                <SelectTrigger className="h-11 w-full rounded-xl border-navy-200 bg-white sm:w-40">
                  <div className="flex items-center gap-2">
                    <Anchor className="h-4 w-4 text-navy-400" />
                    <SelectValue placeholder={t("guest.reservations.serviceFilter")} />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    {t("guest.reservations.allServices")}
                  </SelectItem>
                  <SelectItem value="slip">
                    {t("guest.reservations.marinaSlip")}
                  </SelectItem>
                  <SelectItem value="dry_stack">
                    {t("guest.reservations.dryStack")}
                  </SelectItem>
                  <SelectItem value="shipyard_maintenance">
                    {t("guest.reservations.shipyard")}
                  </SelectItem>
                </SelectContent>
              </Select>
              <Select
                value={statusFilter}
                onValueChange={handleStatusFilterChange}
              >
                <SelectTrigger className="h-11 w-full rounded-xl border-navy-200 bg-white sm:w-44">
                  <div className="flex items-center gap-2">
                    <Filter className="h-4 w-4 text-navy-400" />
                    <SelectValue />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    {t("guest.reservations.allReservations")}
                  </SelectItem>
                  <SelectItem value="confirmed">
                    {t("guest.reservations.bookingStatus.confirmed")}
                  </SelectItem>
                  <SelectItem value="pending">
                    {t("guest.reservations.bookingStatus.pending")}
                  </SelectItem>
                  <SelectItem value="pending_approval">
                    {t("guest.reservations.bookingStatus.pending_approval")}
                  </SelectItem>
                  <SelectItem value="completed">
                    {t("guest.reservations.bookingStatus.completed")}
                  </SelectItem>
                  <SelectItem value="cancelled">
                    {t("guest.reservations.bookingStatus.cancelled")}
                  </SelectItem>
                </SelectContent>
              </Select>
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t("guest.reservations.searchPlaceholder")}
                className="h-11 w-full rounded-xl border border-navy-200 bg-white px-4 text-sm outline-none ring-ocean-500/30 focus:ring-2 sm:w-52"
              />
            </div>
          </motion.div>

          {isLoading && (
            <ReservationsPageSkeleton />
          )}

          {error && !isLoading && (
            <div className="mb-8 rounded-2xl border border-destructive/30 bg-destructive/10 p-6">
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
                <div>
                  <h3 className="font-semibold text-destructive">
                    {t("guest.reservations.loadErrorTitle")}
                  </h3>
                  <p className="mt-1 text-sm text-destructive/80">
                    {translateError(error)}
                  </p>
                  <Button
                    onClick={() => dispatch(fetchReservations(undefined))}
                    size="sm"
                    className="mt-3 bg-destructive hover:bg-destructive/90"
                  >
                    {t("guest.reservations.tryAgain")}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {!isLoading && !error && displayedReservations.length > 0 && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
              {/* Compact trip list — more room for map/details */}
              <div className="lg:col-span-4 xl:col-span-4">
                <div className="space-y-2">
                  {upcomingTrips.map((reservation, index) =>
                    renderTripListItem(reservation, index),
                  )}

                  {previousTrips.length > 0 && (
                    <div className="pt-5 pb-1">
                      <p className="text-xs font-bold uppercase tracking-[0.18em] text-navy-400">
                        {t("guest.reservations.previousTrips")}
                      </p>
                    </div>
                  )}

                  {previousTrips.map((reservation, index) =>
                    renderTripListItem(
                      reservation,
                      upcomingTrips.length + index,
                    ),
                  )}
                </div>
              </div>

              {/* Desktop map + detail — majority of the width */}
              {isDesktop ? (
                <div className="lg:col-span-8 xl:col-span-8">
                  <div className="sticky top-24 space-y-4">
                    <ReservationsTripMap
                      reservations={displayedReservations}
                      selectedId={selectedId}
                      onSelect={selectTrip}
                      className="h-[320px] xl:h-[380px]"
                    />
                    <AnimatePresence mode="wait">
                      {selected ? (
                        <motion.div
                          key={selected.id}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.2 }}
                          className="rounded-2xl border border-navy-100 bg-white p-5 shadow-sm"
                        >
                          <TripDetail reservation={selected} />
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </div>
                </div>
              ) : null}
            </div>
          )}

          {!isLoading &&
            !error &&
            displayedReservations.length > 0 &&
            !isDesktop && (
              <div className="mt-6">
                <ReservationsTripMap
                  reservations={displayedReservations}
                  selectedId={selectedId}
                  onSelect={selectTrip}
                  className="h-[220px]"
                />
                <p className="mt-2 text-center text-xs text-navy-400">
                  {t("guest.reservations.tapMapHint")}
                </p>
              </div>
            )}

          {!isLoading && !error && displayedReservations.length === 0 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              className="rounded-3xl border border-navy-100 bg-white px-8 py-16 text-center shadow-sm"
            >
              <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-ocean-50 text-ocean-600">
                <Calendar className="h-8 w-8" />
              </div>
              <h3 className="text-2xl font-bold text-navy-900">
                {searchTerm.trim() || serviceTypeFilter !== "all"
                  ? t("guest.reservations.emptyNoMatchTitle")
                  : selectedStatus === "all"
                    ? t("guest.reservations.emptyNoneTitle")
                    : t("guest.reservations.emptyFilterTitle", {
                        status: getStatusLabel(selectedStatus),
                      })}
              </h3>
              <p className="mx-auto mt-2 max-w-sm text-navy-500">
                {searchTerm.trim() || serviceTypeFilter !== "all"
                  ? t("guest.reservations.emptyNoMatchBody")
                  : selectedStatus === "all"
                    ? t("guest.reservations.emptyNoneBody")
                    : t("guest.reservations.emptyFilterBody", {
                        status: getStatusLabel(selectedStatus),
                      })}
              </p>
              <Link to="/discover" className="mt-8 inline-block">
                <Button className="h-12 rounded-xl bg-gradient-to-r from-ocean-600 to-ocean-700 px-8 font-semibold text-white">
                  {t("guest.reservations.exploreMarinas")}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </motion.div>
          )}
        </div>
      </div>

      <Sheet open={mobileDetailOpen} onOpenChange={setMobileDetailOpen}>
        <SheetContent
          side="bottom"
          className="max-h-[92vh] overflow-y-auto rounded-t-3xl border-navy-100 p-0"
        >
          <SheetHeader className="border-b border-navy-50 px-5 py-4 text-left">
            <SheetTitle className="text-navy-900">
              {t("guest.reservations.tripDetails")}
            </SheetTitle>
          </SheetHeader>
          <div className="px-5 py-4">
            {selected ? <TripDetail reservation={selected} /> : null}
          </div>
        </SheetContent>
      </Sheet>
    </Layout>
  );
};

export default Reservations;
