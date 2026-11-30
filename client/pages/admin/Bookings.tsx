import { useEffect, useMemo, useRef, useState } from "react";
import {
  addDays,
  addMonths,
  addWeeks,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subMonths,
  subWeeks,
} from "date-fns";
import { useFormik } from "formik";
import * as Yup from "yup";
import { motion } from "framer-motion";
import { CalendarDays, Lock, Plus, Ship, AlertCircle, Anchor, ArrowRight } from "lucide-react";
import { type FmmConciergeSession } from "@shared/fmm";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminSectionCard from "@/components/admin/AdminSectionCard";
import AdminBookingsCalendar, {
  type AdminCalendarEvent,
  type AdminCalendarEventFocus,
} from "@/components/admin/AdminBookingsCalendar";
import BookingDetailPanel from "@/components/admin/BookingDetailPanel";
import BlockDatePanel from "@/components/admin/BlockDatePanel";
import ManualBookingPanel from "@/components/admin/ManualBookingPanel";
import MetaHelmet from "@/components/MetaHelmet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  createHostBlockedDate,
  createHostManualBooking,
  downloadHostFmmPdf,
  fetchHostBlockedDates,
  fetchHostBookings,
  fetchHostBookingSubmissions,
  fetchHostFmmSession,
  fetchHostMarinasForBookings,
  fetchHostReviewItems,
  reviewHostBookingItem,
  confirmHostBookingAndCharge,
  sendHostDocumentReminder,
  fetchHostSlipsForBookings,
  assignHostBookingSlip,
  reviseHostBookingPricing,
  fetchPostStayCharges,
  createPostStayCharge,
  setFilters,
  clearHostSubmissions,
  clearHostReviewItems,
  type HostSubmissionUpload,
} from "@/store/slices/adminBookingsSlice";
import {
  clearClientPicker,
  fetchHostClientPickerBoats,
} from "@/store/slices/adminClientsSlice";
import {
  selectSelectedPortalMarina,
} from "@/store/slices/hostPortalSlice";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { HostClientListItem } from "@shared/api";
import { useAppLocale } from "@/i18n/useAppLocale";
import { dateFnsLocaleFor } from "@/i18n/format";
import type { TFunction } from "i18next";

type ViewMode = "day" | "week" | "month";

type KpiFilterKey = "all" | "pending_approval" | "check_ins" | "blocked";

function createBlockDateSchema(t: TFunction) {
  return Yup.object({
    marinaId: Yup.number().required(t("validation.marinaRequired")),
    startDate: Yup.string().required(t("validation.startDateRequired")),
  endDate: Yup.string()
      .required(t("validation.endDateRequired"))
    .test(
      "end-after-start",
        t("validation.endDateAfterStart"),
      function (value) {
        const { startDate } = this.parent;
        if (!startDate || !value) return true;
        return new Date(value) >= new Date(startDate);
      },
    ),
    reason: Yup.string().trim().required(t("validation.reasonRequired")).max(255),
  startTime: Yup.string().when("isAllDay", {
    is: false,
      then: (schema) => schema.required(t("validation.startTimeRequired")),
  }),
  endTime: Yup.string().when("isAllDay", {
    is: false,
    then: (schema) =>
      schema
          .required(t("validation.endTimeRequired"))
        .test(
          "end-time-after-start-time",
            t("validation.endTimeAfterStart"),
          function (value) {
            const { startTime, isAllDay } = this.parent;
            if (isAllDay || !startTime || !value) return true;
            return value > startTime;
          },
        ),
  }),
});
}

function createManualBookingSchema(t: TFunction) {
  return Yup.object({
    marinaId: Yup.string().required(t("validation.marinaRequired")),
    slipId: Yup.string().optional(),
    checkIn: Yup.string().required(t("validation.checkInRequired")),
    checkOut: Yup.string()
      .required(t("validation.checkOutRequired"))
      .test(
        "checkout-after-checkin",
        t("validation.checkOutAfterCheckIn"),
        function (value) {
          const { checkIn } = this.parent;
          if (!checkIn || !value) return true;
          return new Date(value) > new Date(checkIn);
        },
      ),
    guestUserId: Yup.number()
      .transform((value, original) =>
        original === "" || original === null || original === undefined
          ? undefined
          : value,
      )
      .required(t("validation.selectRegisteredClient")),
    guestName: Yup.string().trim().required(t("validation.guestNameRequired")),
    guestEmail: Yup.string()
      .trim()
      .email(t("validation.validEmail"))
      .required(t("validation.guestEmailRequired")),
    guestPhone: Yup.string().trim(),
    boatId: Yup.string(),
    boatName: Yup.string().trim().required(t("validation.boatNameRequired")),
    boatLengthMeters: Yup.number()
      .typeError(t("validation.boatLengthRequired"))
      .positive(t("validation.boatLengthPositive"))
      .required(t("validation.boatLengthRequired")),
    pricePerDay: Yup.number()
      .transform((value, original) =>
        original === "" || original === null || original === undefined
          ? undefined
          : value,
      )
      .min(0, t("validation.rateNonNegative"))
      .optional(),
    notes: Yup.string().trim().max(1000),
  });
}

const AdminBookings = () => {
  const {
    t,
    appLocale,
    formatAdminDate,
  } = useAppLocale();
  const dateFnsLocale = dateFnsLocaleFor(appLocale);
  const blockDateSchema = useMemo(() => createBlockDateSchema(t), [t]);
  const manualBookingSchema = useMemo(() => createManualBookingSchema(t), [t]);
  const dispatch = useAppDispatch();
  const {
    bookings,
    blockedDates,
    marinas,
    slips,
    isLoading,
    creatingBlock,
    creatingBooking,
    error,
    filters,
    submissions: preCheckoutSubmissions,
    submissionsLoading,
    submissionsError,
    reviewItems,
    reviewItemsLoading,
    reviewItemsError,
    canConfirmBooking,
    confirmingBooking,
    confirmBookingError,
    reviewingItemId,
    sendingDocumentReminder,
    documentReminderError,
    documentReminderSuccess,
    postStayCharges,
    assigningSlip,
    revisingPricing,
    addingPostStayCharge,
  } = useAppSelector((state) => state.adminBookings);
  const sessionToken = useAppSelector((state) => state.hostAuth.sessionToken);
  const pickerBoats = useAppSelector(
    (state) => state.adminClients.picker.boats,
  );
  const pickerBoatsLoading = useAppSelector(
    (state) => state.adminClients.picker.boatsLoading,
  );
  const selectedPortalMarina = useAppSelector(selectSelectedPortalMarina);

  const [viewMode, setViewMode] = useState<ViewMode>("month");
  const [cursorDate, setCursorDate] = useState(new Date());
  const [eventFocus, setEventFocus] = useState<AdminCalendarEventFocus>("all");
  const [calendarFocusDay, setCalendarFocusDay] = useState<Date | undefined>();
  const blockedSectionRef = useRef<HTMLDivElement>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [isBlockModalOpen, setIsBlockModalOpen] = useState(false);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState(1);
  const [selectedBookingId, setSelectedBookingId] = useState<number | null>(
    null,
  );
  const [fmmSession, setFmmSession] = useState<FmmConciergeSession | null>(null);
  const [fmmLoading, setFmmLoading] = useState(false);

  useEffect(() => {
    dispatch(fetchHostBlockedDates(undefined));
    dispatch(fetchHostMarinasForBookings());
    dispatch(fetchHostSlipsForBookings(undefined));
  }, [dispatch]);

  const blockFormik = useFormik({
    initialValues: {
      marinaId: "",
      slipId: "",
      startDate: format(new Date(), "yyyy-MM-dd"),
      endDate: format(new Date(), "yyyy-MM-dd"),
      reason: "",
      isAllDay: true,
      startTime: "",
      endTime: "",
    },
    validationSchema: blockDateSchema,
    onSubmit: async (values, { resetForm }) => {
      const result = await dispatch(
        createHostBlockedDate({
          marinaId: Number(values.marinaId),
          slipId: values.slipId ? Number(values.slipId) : null,
          startDate: values.startDate,
          endDate: values.endDate,
          reason: values.reason,
          isAllDay: values.isAllDay,
          startTime: values.isAllDay ? undefined : values.startTime,
          endTime: values.isAllDay ? undefined : values.endTime,
        }),
      );
      if (createHostBlockedDate.fulfilled.match(result)) {
        await dispatch(fetchHostBlockedDates(undefined));
        setIsBlockModalOpen(false);
        setWizardStep(1);
        resetForm();
      }
    },
  });

  const bookingFormik = useFormik({
    initialValues: {
      marinaId: "",
      slipId: "",
      checkIn: format(new Date(), "yyyy-MM-dd"),
      checkOut: format(addDays(new Date(), 1), "yyyy-MM-dd"),
      guestUserId: "" as number | "",
      guestName: "",
      guestEmail: "",
      guestPhone: "",
      boatId: "",
      boatName: "",
      boatLengthMeters: "",
      boatWidthMeters: "",
      boatDraftMeters: "",
      pricePerDay: "",
      notes: "",
    },
    validationSchema: manualBookingSchema,
    onSubmit: async (values, { resetForm, setFieldError }) => {
      const marina = marinas.find((m) => String(m.id) === values.marinaId);
      const hostAssigns = marina?.slip_selection === "host_assigns";
      if (!hostAssigns && !values.slipId) {
        setFieldError("slipId", t("validation.slipRequired"));
        return;
      }
      const result = await dispatch(
        createHostManualBooking({
          marinaId: Number(values.marinaId),
          ...(values.slipId ? { slipId: Number(values.slipId) } : {}),
          checkIn: values.checkIn,
          checkOut: values.checkOut,
          guestName: values.guestName.trim(),
          guestEmail: values.guestEmail.trim(),
          guestPhone: values.guestPhone.trim() || undefined,
          userId: Number(values.guestUserId),
          boatName: values.boatName.trim(),
          boatLengthMeters: Number(values.boatLengthMeters),
          ...(values.boatWidthMeters
            ? { boatWidthMeters: Number(values.boatWidthMeters) }
            : {}),
          ...(values.boatDraftMeters
            ? { boatDraftMeters: Number(values.boatDraftMeters) }
            : {}),
          pricePerDay: values.pricePerDay
            ? Number(values.pricePerDay)
            : undefined,
          notes: values.notes.trim() || undefined,
        }),
      );
      if (createHostManualBooking.fulfilled.match(result)) {
        const marinaParam =
          filters.marinaId === "all" ? undefined : Number(filters.marinaId);
        await dispatch(
          fetchHostBookings({
            marinaId: marinaParam,
          }),
        );
        setIsBookingModalOpen(false);
        resetForm();
      }
    },
  });

  useEffect(() => {
    const marinaParam =
      filters.marinaId === "all" ? undefined : Number(filters.marinaId);
    dispatch(
      fetchHostBookings({
        marinaId: marinaParam,
      }),
    );
  }, [dispatch, filters.marinaId]);

  useEffect(() => {
    if (!selectedPortalMarina?.id) return;
    const marinaValue = String(selectedPortalMarina.id);
    if (filters.marinaId !== marinaValue) {
      dispatch(setFilters({ marinaId: marinaValue }));
      dispatch(fetchHostBlockedDates({ marinaId: selectedPortalMarina.id }));
    }
  }, [dispatch, filters.marinaId, selectedPortalMarina?.id]);

  useEffect(() => {
    const marinaId =
      blockFormik.values.marinaId || bookingFormik.values.marinaId;
    if (marinaId) {
      dispatch(
        fetchHostSlipsForBookings({
          marinaId: Number(marinaId),
        }),
      );
    }
  }, [blockFormik.values.marinaId, bookingFormik.values.marinaId, dispatch]);

  useEffect(() => {
    if (!isBookingModalOpen) return;
    const userId = Number(bookingFormik.values.guestUserId);
    if (!Number.isInteger(userId) || userId <= 0) return;
    dispatch(fetchHostClientPickerBoats(userId));
  }, [dispatch, isBookingModalOpen, bookingFormik.values.guestUserId]);

  useEffect(() => {
    if (!isBookingModalOpen) return;
    if (!bookingFormik.values.guestUserId || pickerBoatsLoading) return;
    if (bookingFormik.values.boatName || bookingFormik.values.boatId) return;
    if (pickerBoats.length !== 1) return;
    const boat = pickerBoats[0];
    bookingFormik.setFieldValue("boatId", String(boat.id));
    bookingFormik.setFieldValue("boatName", boat.name);
    bookingFormik.setFieldValue(
      "boatLengthMeters",
      boat.length_meters != null ? String(boat.length_meters) : "",
    );
  }, [
    isBookingModalOpen,
    bookingFormik.values.guestUserId,
    bookingFormik.values.boatName,
    bookingFormik.values.boatId,
    pickerBoats,
    pickerBoatsLoading,
  ]);

  const applySelectedClient = (client: HostClientListItem) => {
    bookingFormik.setFieldValue("guestUserId", client.id);
    bookingFormik.setFieldTouched("guestUserId", true);
    bookingFormik.setFieldValue("guestName", client.full_name);
    bookingFormik.setFieldValue("guestEmail", client.email);
    bookingFormik.setFieldValue("guestPhone", client.phone || "");
    bookingFormik.setFieldValue("boatId", "");
    bookingFormik.setFieldValue("boatName", "");
    bookingFormik.setFieldValue("boatLengthMeters", "");
  };

  const scopeBookings = useMemo(() => {
    return bookings.filter((booking) => {
      const matchesSearch =
        booking.guest_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        booking.marina_name?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesMarina =
        filters.marinaId === "all" ||
        String(booking.marina_id) === filters.marinaId;
      return matchesSearch && matchesMarina;
    });
  }, [bookings, searchTerm, filters.marinaId]);

  const filteredBlockedDates = useMemo(() => {
    return blockedDates.filter((item) => {
      if (filters.marinaId === "all") return true;
      return String(item.marina_id) === filters.marinaId;
    });
  }, [blockedDates, filters.marinaId]);

  const selectedBooking = useMemo(() => {
    if (!selectedBookingId) return null;
    return bookings.find((booking) => booking.id === selectedBookingId) || null;
  }, [bookings, selectedBookingId]);

  useEffect(() => {
    if (!selectedBooking?.id || !sessionToken) {
      dispatch(clearHostSubmissions());
      dispatch(clearHostReviewItems());
      setFmmSession(null);
      setFmmLoading(false);
      return;
    }

    let isCancelled = false;
    dispatch(fetchHostBookingSubmissions(selectedBooking.id));
    dispatch(fetchHostReviewItems(selectedBooking.id));
    dispatch(fetchPostStayCharges(selectedBooking.id));

    const fetchFmm = async () => {
      setFmmLoading(true);
      try {
        const result = await dispatch(fetchHostFmmSession(selectedBooking.id));
        if (!isCancelled) {
          if (fetchHostFmmSession.fulfilled.match(result)) {
            setFmmSession(result.payload as FmmConciergeSession | null);
          } else {
            setFmmSession(null);
          }
        }
      } catch {
        if (!isCancelled) setFmmSession(null);
      } finally {
        if (!isCancelled) setFmmLoading(false);
      }
    };

    fetchFmm();
    return () => {
      isCancelled = true;
    };
  }, [selectedBooking?.id, sessionToken, dispatch]);

  const selectedBookingMarinaSlips = useMemo(() => {
    if (!selectedBooking?.marina_id) return [];
    return slips
      .filter((s) => s.marina_id === selectedBooking.marina_id)
      .map((s) => ({ id: s.id, slip_number: s.slip_number }));
  }, [slips, selectedBooking?.marina_id]);

  const uploadedFiles = useMemo(() => {
    const dedup = new Map<string, HostSubmissionUpload & { step_name?: string }>();
    preCheckoutSubmissions.forEach((submission) => {
      (submission.uploads || []).forEach((upload) => {
        const dedupKey = `${upload.id}-${upload.file_path}`;
        if (!dedup.has(dedupKey)) {
          dedup.set(dedupKey, {
            ...upload,
            step_name: submission.step_name,
          });
        }
      });
    });
    return Array.from(dedup.values());
  }, [preCheckoutSubmissions]);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, AdminCalendarEvent[]>();

    scopeBookings.forEach((booking) => {
      const start = parseISO(booking.check_in_date);
      const end = parseISO(booking.check_out_date);
      let current = startOfDay(start);
      while (current <= end) {
        const key = format(current, "yyyy-MM-dd");
        const list = map.get(key) || [];
        const isCheckIn = isSameDay(current, start);
        const isCheckOut = isSameDay(current, end);
        list.push({
          id: `booking-${booking.id}-${key}`,
          label:
            booking.booking_origin === "crm"
              ? t("admin.bookings.blocked.manualBookingLabel", {
                  guest: booking.guest_name,
                  id: booking.id,
                })
              : t("admin.bookings.blocked.bookingLabel", {
                  guest: booking.guest_name,
                  id: booking.id,
                }),
          type: "booking",
          bookingId: booking.id,
          status: booking.status,
          guestName: booking.guest_name,
          marinaName: booking.marina_name,
          slipNumber: booking.slip_number,
          boatName: booking.boat_name,
          boatLength: booking.boat_length,
          boatType: booking.boat_type,
          totalDays: booking.total_days,
          isCheckIn,
          isCheckOut,
        });
        map.set(key, list);
        current = addDays(current, 1);
      }
    });

    filteredBlockedDates.forEach((block) => {
      const key = format(parseISO(block.blocked_date), "yyyy-MM-dd");
      const list = map.get(key) || [];
      list.push({
        id: `blocked-${block.id}`,
        label: t("admin.bookings.blocked.blockedLabel", {
          reason: block.reason,
        }),
        type: "blocked",
        blockReason: block.reason,
        marinaName: block.marina_name,
        slipNumber: block.slip_number,
        blockTime: block.is_all_day
          ? t("admin.bookings.blocked.allDay")
          : `${block.start_time || "--"} – ${block.end_time || "--"}`,
      });
      map.set(key, list);
    });

    return map;
  }, [scopeBookings, filteredBlockedDates, t]);

  const visibleDays = useMemo(() => {
    if (viewMode === "day") {
      return [startOfDay(cursorDate)];
    }
    if (viewMode === "week") {
      const start = startOfWeek(cursorDate, { weekStartsOn: 1 });
      return Array.from({ length: 7 }, (_, index) => addDays(start, index));
    }

    const monthStart = startOfMonth(cursorDate);
    const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
    const gridEnd = endOfWeek(endOfMonth(cursorDate), { weekStartsOn: 1 });
    const days: Date[] = [];
    let current = gridStart;
    while (current <= gridEnd) {
      days.push(current);
      current = addDays(current, 1);
    }
    return days;
  }, [viewMode, cursorDate]);

  const handlePrev = () => {
    if (viewMode === "day") setCursorDate(addDays(cursorDate, -1));
    if (viewMode === "week") setCursorDate(subWeeks(cursorDate, 1));
    if (viewMode === "month") setCursorDate(subMonths(cursorDate, 1));
  };

  const handleNext = () => {
    if (viewMode === "day") setCursorDate(addDays(cursorDate, 1));
    if (viewMode === "week") setCursorDate(addWeeks(cursorDate, 1));
    if (viewMode === "month") setCursorDate(addMonths(cursorDate, 1));
  };

  const selectedMarinaSlips = slips.filter(
    (slip) =>
      !blockFormik.values.marinaId ||
      Number(blockFormik.values.marinaId) === slip.marina_id,
  );
  const bookingMarinaSlips = slips.filter(
    (slip) =>
      !bookingFormik.values.marinaId ||
      Number(bookingFormik.values.marinaId) === slip.marina_id,
  );
  const selectedBookingMarina = marinas.find(
    (marina) => String(marina.id) === bookingFormik.values.marinaId,
  );
  const hostAssignsSlipForBooking =
    selectedBookingMarina?.slip_selection === "host_assigns";
  const tieredMarinaForBooking =
    selectedBookingMarina?.pricing_model === "per_foot_tiered";

  const calendarStats = useMemo(() => {
    const pendingApproval = scopeBookings.filter(
      (b) => b.status === "pending_approval",
    ).length;
    const confirmed = scopeBookings.filter(
      (b) => b.status === "confirmed",
    ).length;
    const checkInsInView = visibleDays.filter((day) =>
      scopeBookings.some((b) =>
        isSameDay(parseISO(b.check_in_date), day),
      ),
    ).length;
    return {
      total: scopeBookings.length,
      pendingApproval,
      confirmed,
      blocked: filteredBlockedDates.length,
      checkInsInView,
    };
  }, [scopeBookings, filteredBlockedDates.length, visibleDays]);

  const isKpiActive = (key: KpiFilterKey) => {
    switch (key) {
      case "all":
        return filters.status === "all" && eventFocus === "all";
      case "pending_approval":
        return filters.status === "pending_approval";
      case "check_ins":
        return eventFocus === "check_ins";
      case "blocked":
        return eventFocus === "blocked";
      default:
        return false;
    }
  };

  const handleKpiClick = (key: KpiFilterKey) => {
    switch (key) {
      case "all":
        dispatch(setFilters({ status: "all" }));
        setEventFocus("all");
        break;
      case "pending_approval": {
        const nextStatus =
          filters.status === "pending_approval" ? "all" : "pending_approval";
        dispatch(setFilters({ status: nextStatus }));
        setEventFocus("all");
        break;
      }
      case "check_ins": {
        const nextFocus = eventFocus === "check_ins" ? "all" : "check_ins";
        setEventFocus(nextFocus);
        if (nextFocus === "check_ins") {
          dispatch(setFilters({ status: "all" }));
          setViewMode("week");
          const firstCheckInDay = visibleDays.find((day) =>
            scopeBookings.some((b) =>
              isSameDay(parseISO(b.check_in_date), day),
            ),
          );
          if (firstCheckInDay) {
            setCursorDate(firstCheckInDay);
            setCalendarFocusDay(firstCheckInDay);
          }
        }
        break;
      }
      case "blocked": {
        const nextFocus = eventFocus === "blocked" ? "all" : "blocked";
        setEventFocus(nextFocus);
        if (nextFocus === "blocked") {
          blockedSectionRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }
        break;
      }
    }
  };

  const activeFilterLabel = useMemo(() => {
    if (filters.status === "pending_approval") {
      return t("admin.bookings.filterLabels.awaitingReview");
    }
    if (eventFocus === "check_ins") {
      return t("admin.bookings.filterLabels.arrivalsInPeriod");
    }
    if (eventFocus === "blocked") {
      return t("admin.bookings.filterLabels.blockedOnly");
    }
    return null;
  }, [filters.status, eventFocus, t]);

  const periodLabel = useMemo(() => {
    if (viewMode === "day") {
      return format(cursorDate, "PPP", { locale: dateFnsLocale });
    }
    if (viewMode === "week") {
      const start = startOfWeek(cursorDate, { weekStartsOn: 1 });
      return `${format(start, "MMM d", { locale: dateFnsLocale })} – ${format(addDays(start, 6), "MMM d, yyyy", { locale: dateFnsLocale })}`;
    }
    return format(cursorDate, "MMMM yyyy", { locale: dateFnsLocale });
  }, [viewMode, cursorDate, dateFnsLocale]);

  return (
    <AdminLayout>
      <MetaHelmet
        title={t("admin.bookings.metaTitle")}
        description={t("admin.bookings.metaDescription")}
        noindex
      />

      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <p className="text-sm font-medium text-muted-foreground">
              {format(new Date(), "EEEE, MMMM d", { locale: dateFnsLocale })}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {t("admin.bookings.pageTitle")}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {selectedPortalMarina
                ? t("admin.bookings.scheduleForMarina", {
                    marina: selectedPortalMarina.name,
                  })
                : t("admin.bookings.scheduleDefault")}
            </p>
          </motion.div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setIsBookingModalOpen(true)}>
              <Ship className="mr-2 h-4 w-4" />
              {t("admin.bookings.addBooking")}
            </Button>
            <Button onClick={() => setIsBlockModalOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              {t("admin.bookings.blockDates")}
            </Button>
          </div>
        </div>

        {selectedPortalMarina && (
          <p className="-mt-2 text-sm text-muted-foreground">
            {t("admin.bookings.showingScheduleFor")}{" "}
            <span className="font-medium text-foreground">
              {selectedPortalMarina.name}
            </span>
          </p>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(
            [
              {
                key: "all" as const,
                label: t("admin.bookings.kpi.reservations"),
                value: calendarStats.total,
                icon: CalendarDays,
                cta: t("admin.bookings.kpi.showAll"),
                activeCta: t("admin.bookings.kpi.showingAll"),
              },
              {
                key: "pending_approval" as const,
                label: t("admin.bookings.kpi.awaitingReview"),
                value: calendarStats.pendingApproval,
                icon: AlertCircle,
                cta: t("admin.bookings.kpi.filterQueue"),
                activeCta: t("admin.bookings.kpi.queueFiltered"),
              },
              {
                key: "check_ins" as const,
                label: t("admin.bookings.kpi.checkInsInView"),
                value: calendarStats.checkInsInView,
                icon: Anchor,
                cta: t("admin.bookings.kpi.showArrivals"),
                activeCta: t("admin.bookings.kpi.arrivalsOnly"),
              },
              {
                key: "blocked" as const,
                label: t("admin.bookings.kpi.blockedDates"),
                value: calendarStats.blocked,
                icon: Lock,
                cta: t("admin.bookings.kpi.viewBlocks"),
                activeCta: t("admin.bookings.kpi.blocksHighlighted"),
              },
            ] as const
          ).map((stat, index) => {
            const active = isKpiActive(stat.key);
            return (
              <motion.button
                key={stat.key}
                type="button"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                onClick={() => handleKpiClick(stat.key)}
                className={cn(
                  "rounded-2xl border bg-card p-4 text-left shadow-sm transition-all",
                  "hover:border-primary/30 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "border-primary/40 ring-1 ring-primary/20"
                    : "border-border",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      {stat.label}
                    </p>
                    <p className="mt-1 text-2xl font-bold text-foreground">
                      {stat.value}
                    </p>
              </div>
                  <div
                    className={cn(
                      "flex h-10 w-10 items-center justify-center rounded-xl",
                      active ? "bg-primary text-primary-foreground" : "bg-primary/10 text-primary",
                    )}
                  >
                    <stat.icon className="h-5 w-5" />
                  </div>
                </div>
                <p
                  className={cn(
                    "mt-3 flex items-center gap-1 text-xs font-medium",
                    active ? "text-primary" : "text-muted-foreground",
                  )}
                >
                  {active ? stat.activeCta : stat.cta}
                  <ArrowRight className="h-3 w-3" />
                </p>
              </motion.button>
            );
          })}
            </div>

        {activeFilterLabel && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-primary/20 bg-primary/5 px-3 py-2">
            <Badge variant="outline" className="border-primary/30 text-primary">
              {t("admin.bookings.filterActive")}
            </Badge>
            <span className="text-sm text-foreground">{activeFilterLabel}</span>
              <Button
              type="button"
              variant="ghost"
              size="sm"
              className="ml-auto h-7 text-xs"
              onClick={() => handleKpiClick("all")}
            >
              {t("admin.bookings.clearFilter")}
              </Button>
            </div>
        )}

        <AdminSectionCard
          title={t("admin.bookings.schedule.title")}
          description={t("admin.bookings.schedule.description")}
        >
          <div className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-3">
            <Input
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder={t("admin.bookings.schedule.searchPlaceholder")}
            />
            <Select
              value={filters.status}
              onValueChange={(value) => {
                dispatch(setFilters({ status: value }));
                setEventFocus("all");
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder={t("admin.bookings.schedule.statusPlaceholder")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("status.booking.allStatuses")}</SelectItem>
                <SelectItem value="confirmed">{t("status.booking.confirmed")}</SelectItem>
                <SelectItem value="pending_approval">
                  {t("status.booking.pending_approval")}
                </SelectItem>
                <SelectItem value="pending">{t("status.booking.pending")}</SelectItem>
                <SelectItem value="cancelled">{t("status.booking.cancelled")}</SelectItem>
                <SelectItem value="completed">{t("status.booking.completed")}</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={filters.marinaId}
              onValueChange={(value) => {
                dispatch(setFilters({ marinaId: value }));
                if (value === "all") {
                  dispatch(fetchHostBlockedDates(undefined));
                } else {
                  dispatch(fetchHostBlockedDates({ marinaId: Number(value) }));
                }
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder={t("admin.bookings.schedule.marinaPlaceholder")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("admin.bookings.schedule.allMarinas")}</SelectItem>
                {marinas.map((marina) => (
                  <SelectItem key={marina.id} value={String(marina.id)}>
                    {marina.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
              </div>

          <AdminBookingsCalendar
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            cursorDate={cursorDate}
            onCursorDateChange={setCursorDate}
            visibleDays={visibleDays}
            eventsByDay={eventsByDay}
            loading={isLoading}
            onSelectBooking={setSelectedBookingId}
            onPrev={handlePrev}
            onNext={handleNext}
            periodLabel={periodLabel}
            statusFilter={filters.status}
            eventFocus={eventFocus}
            focusDay={calendarFocusDay}
          />
        </AdminSectionCard>

        <div ref={blockedSectionRef}>
          <AdminSectionCard
            title={t("admin.bookings.blocked.title")}
            description={t("admin.bookings.blocked.configured", {
              count: filteredBlockedDates.length,
            })}
          >
            {filteredBlockedDates.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t("admin.bookings.blocked.empty")}
              </p>
            ) : (
              <div className="space-y-2">
                {filteredBlockedDates.slice(0, 8).map((block) => (
                  <div
                    key={block.id}
                  className="flex items-center justify-between rounded-xl border border-border bg-background/60 p-3"
                  >
                    <div>
                    <p className="text-sm font-semibold text-foreground">
                        {block.marina_name}{" "}
                        {block.slip_number
                        ? `· ${t("admin.bookings.blocked.slipLabel", {
                            number: block.slip_number,
                          })}`
                        : `· ${t("admin.bookings.blocked.allSlips")}`}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatAdminDate(block.blocked_date, "PPP")} ·{" "}
                        {block.reason}
                      </p>
                    </div>
                    <Badge variant="outline" className="text-xs">
                      {block.is_all_day
                      ? t("admin.bookings.blocked.allDay")
                      : `${block.start_time || "--"} – ${block.end_time || "--"}`}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          <AdminErrorMessage error={error} className="mt-3" />
          </AdminSectionCard>
                </div>

        <BlockDatePanel
          open={isBlockModalOpen}
          onOpenChange={(open) => {
            setIsBlockModalOpen(open);
            if (!open) setWizardStep(1);
          }}
          formik={blockFormik}
          wizardStep={wizardStep}
          onWizardStepChange={setWizardStep}
          marinas={marinas}
          slips={slips}
          creating={creatingBlock}
        />

        <ManualBookingPanel
          open={isBookingModalOpen}
          onOpenChange={(open) => {
            setIsBookingModalOpen(open);
            if (!open) {
              bookingFormik.resetForm();
              dispatch(clearClientPicker());
            }
          }}
          formik={bookingFormik}
          marinas={marinas}
          slips={bookingMarinaSlips}
          pickerBoats={pickerBoats}
          pickerBoatsLoading={pickerBoatsLoading}
          creating={creatingBooking}
          error={error}
          onSelectClient={applySelectedClient}
          onMarinaChange={(value) => {
            bookingFormik.setFieldValue("marinaId", value);
            bookingFormik.setFieldValue("slipId", "");
            bookingFormik.setFieldValue("pricePerDay", "");
            bookingFormik.setFieldValue("guestUserId", "");
            bookingFormik.setFieldValue("guestName", "");
            bookingFormik.setFieldValue("guestEmail", "");
            bookingFormik.setFieldValue("guestPhone", "");
            bookingFormik.setFieldValue("boatId", "");
            bookingFormik.setFieldValue("boatName", "");
            bookingFormik.setFieldValue("boatLengthMeters", "");
            dispatch(clearClientPicker());
          }}
          hostAssignsSlip={hostAssignsSlipForBooking}
          showTieredDimensions={tieredMarinaForBooking}
        />

        <BookingDetailPanel
          open={Boolean(selectedBooking)}
          onClose={() => setSelectedBookingId(null)}
          booking={selectedBooking}
          fmmSession={fmmSession}
          fmmLoading={fmmLoading}
          uploadedFiles={uploadedFiles}
          submissionsLoading={submissionsLoading}
          submissionsError={submissionsError}
          reviewItems={reviewItems}
          reviewItemsLoading={reviewItemsLoading}
          reviewItemsError={reviewItemsError}
          reviewingItemId={reviewingItemId}
          canConfirmBooking={
            canConfirmBooking &&
            selectedBooking?.pricing_revision_status !== "pending_guest"
          }
          confirmingBooking={confirmingBooking}
          confirmBookingError={confirmBookingError}
          onReview={(payload) => {
            if (!selectedBooking?.id) return;
            dispatch(
              reviewHostBookingItem({
                bookingId: selectedBooking.id,
                payload,
              }),
            );
          }}
          onConfirmAndCharge={async () => {
            if (!selectedBooking?.id) return;
            const result = await dispatch(
              confirmHostBookingAndCharge(selectedBooking.id),
            );
            if (confirmHostBookingAndCharge.fulfilled.match(result)) {
              dispatch(fetchHostBookings(undefined));
              setSelectedBookingId(null);
            }
          }}
          onDownloadFmm={async () => {
                            if (!selectedBooking?.id) return;
                            const result = await dispatch(
                              downloadHostFmmPdf(selectedBooking.id),
                            );
                            if (downloadHostFmmPdf.fulfilled.match(result)) {
                              const link = document.createElement("a");
                              link.href = `data:application/pdf;base64,${result.payload.contentBase64}`;
                              link.download = result.payload.filename;
                              document.body.appendChild(link);
                              link.click();
                              document.body.removeChild(link);
                            }
                          }}
          onSendDocumentReminder={() => {
            if (!selectedBooking?.id) return;
            dispatch(sendHostDocumentReminder(selectedBooking.id));
          }}
          sendingDocumentReminder={sendingDocumentReminder}
          documentReminderError={documentReminderError}
          documentReminderSuccess={documentReminderSuccess}
          marinaSlips={selectedBookingMarinaSlips}
          assigningSlip={assigningSlip}
          onAssignSlip={(slipId) => {
            if (!selectedBooking?.id) return;
            dispatch(
              assignHostBookingSlip({
                bookingId: selectedBooking.id,
                slipId,
              }),
            ).then((result) => {
              if (assignHostBookingSlip.fulfilled.match(result)) {
                dispatch(fetchHostBookings(undefined));
              }
            });
          }}
          postStayCharges={postStayCharges}
          addingPostStayCharge={addingPostStayCharge}
          onAddPostStayCharge={(payload) => {
            if (!selectedBooking?.id) return;
            dispatch(
              createPostStayCharge({
                bookingId: selectedBooking.id,
                ...payload,
              }),
            ).then((result) => {
              if (createPostStayCharge.fulfilled.match(result)) {
                dispatch(fetchPostStayCharges(selectedBooking.id));
              }
            });
          }}
          revisingPricing={revisingPricing}
          onRevisePricing={async (payload) => {
            if (!selectedBooking?.id) return;
            const result = await dispatch(
              reviseHostBookingPricing({
                bookingId: selectedBooking.id,
                ...payload,
              }),
            );
            if (reviseHostBookingPricing.fulfilled.match(result)) {
              dispatch(fetchHostBookings(undefined));
            }
          }}
        />

      </div>
    </AdminLayout>
  );
};

export default AdminBookings;
