import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";
import { toApiErrorMessage } from "@/lib/utils";
import type { RootState } from "../index";
import type {
  DocReviewItemResponse,
  HostReviewItemRequest,
} from "@shared/api";

interface Booking {
  id: number;
  user_id: number;
  slip_id: number | null;
  slip_number: string | null;
  marina_id: number;
  marina_name: string;
  marina_city: string | null;
  guest_name: string;
  guest_email: string;
  guest_phone: string | null;
  boat_id: number | null;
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
  booking_origin?: "checkout" | "crm" | string | null;
  created_at: string;
}

interface BlockedDate {
  id: number;
  marina_id: number;
  marina_name: string;
  slip_id: number | null;
  slip_number: string | null;
  blocked_date: string;
  reason: string;
  start_time: string | null;
  end_time: string | null;
  is_all_day: number;
  created_at: string;
}

interface HostMarina {
  id: number;
  name: string;
  slip_selection?: "guest_required" | "host_assigns";
  pricing_model?: "flat_slip" | "per_foot_tiered";
}

interface HostSlip {
  id: number;
  marina_id: number;
  marina_name: string;
  slip_number: string;
  price_per_day?: number | string;
}

export interface HostSubmissionUpload {
  id: number;
  field_label?: string | null;
  field_name?: string | null;
  file_name: string;
  file_path: string;
  file_type?: string | null;
  uploaded_at?: string | null;
}

export interface HostSubmission {
  id: number;
  step_name?: string;
  uploads?: HostSubmissionUpload[];
}

interface AdminBookingsState {
  bookings: Booking[];
  blockedDates: BlockedDate[];
  marinas: HostMarina[];
  slips: HostSlip[];
  submissions: HostSubmission[];
  submissionsLoading: boolean;
  submissionsError: string | null;
  reviewItems: DocReviewItemResponse[];
  reviewItemsLoading: boolean;
  reviewItemsError: string | null;
  canConfirmBooking: boolean;
  confirmingBooking: boolean;
  confirmBookingError: string | null;
  reviewingItemId: string | null;
  sendingDocumentReminder: boolean;
  documentReminderError: string | null;
  documentReminderSuccess: string | null;
  postStayCharges: Array<{
    id: number;
    charge_type: string;
    description: string;
    amount_usd: number;
    created_at: string;
  }>;
  assigningSlip: boolean;
  revisingPricing: boolean;
  addingPostStayCharge: boolean;
  isLoading: boolean;
  creatingBlock: boolean;
  creatingBooking: boolean;
  error: string | null;
  filters: {
    status: string;
    marinaId: string;
  };
}

const initialState: AdminBookingsState = {
  bookings: [],
  blockedDates: [],
  marinas: [],
  slips: [],
  submissions: [],
  submissionsLoading: false,
  submissionsError: null,
  reviewItems: [],
  reviewItemsLoading: false,
  reviewItemsError: null,
  canConfirmBooking: false,
  confirmingBooking: false,
  confirmBookingError: null,
  reviewingItemId: null,
  sendingDocumentReminder: false,
  documentReminderError: null,
  documentReminderSuccess: null as string | null,
  postStayCharges: [],
  assigningSlip: false,
  revisingPricing: false,
  addingPostStayCharge: false,
  isLoading: false,
  creatingBlock: false,
  creatingBooking: false,
  error: null,
  filters: {
    status: "all",
    marinaId: "all",
  },
};

// Fetch all bookings for host
export const fetchHostBookings = createAsyncThunk(
  "adminBookings/fetchHostBookings",
  async (
    params:
      | {
          status?: string;
          marinaId?: number;
        }
      | undefined,
    { getState, rejectWithValue },
  ) => {
    try {
      const { hostAuth } = getState() as RootState;
      const token = hostAuth.sessionToken;

      const { data } = await axios.get("/api/host/bookings", {
        params,
        headers: { Authorization: `Bearer ${token}` },
      });

      return data.bookings;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to fetch bookings",
      );
    }
  },
);

export const fetchHostBlockedDates = createAsyncThunk(
  "adminBookings/fetchHostBlockedDates",
  async (
    params: { marinaId?: number } | undefined,
    { getState, rejectWithValue },
  ) => {
    try {
      const { hostAuth } = getState() as RootState;
      const token = hostAuth.sessionToken;
      const query = params?.marinaId ? `?marinaId=${params.marinaId}` : "";

      const { data } = await axios.get(`/api/host/blocked-dates${query}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      return data.blockedDates as BlockedDate[];
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to fetch blocked dates",
      );
    }
  },
);

export const fetchHostMarinasForBookings = createAsyncThunk(
  "adminBookings/fetchHostMarinasForBookings",
  async (_, { getState, rejectWithValue }) => {
    try {
      const { hostAuth } = getState() as RootState;
      const token = hostAuth.sessionToken;

      const { data } = await axios.get("/api/host/marinas", {
        headers: { Authorization: `Bearer ${token}` },
      });

      return data.marinas as HostMarina[];
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to fetch marinas",
      );
    }
  },
);

export const fetchHostSlipsForBookings = createAsyncThunk(
  "adminBookings/fetchHostSlipsForBookings",
  async (
    params: { marinaId?: number } | undefined,
    { getState, rejectWithValue },
  ) => {
    try {
      const { hostAuth } = getState() as RootState;
      const token = hostAuth.sessionToken;
      const query = params?.marinaId ? `?marinaId=${params.marinaId}` : "";

      const { data } = await axios.get(`/api/host/slips${query}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      return data.slips as HostSlip[];
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to fetch slips",
      );
    }
  },
);

export const fetchHostBookingSubmissions = createAsyncThunk(
  "adminBookings/fetchHostBookingSubmissions",
  async (bookingId: number, { getState, rejectWithValue }) => {
    try {
      const { hostAuth } = getState() as RootState;
      const token = hostAuth.sessionToken;
      const { data } = await axios.get("/api/host/submissions", {
        params: { bookingId },
        headers: { Authorization: `Bearer ${token}` },
      });
      return (data?.submissions || []) as HostSubmission[];
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error ||
          "Failed to load pre-checkout submissions",
      );
    }
  },
);

export const createHostBlockedDate = createAsyncThunk(
  "adminBookings/createHostBlockedDate",
  async (
    payload: {
      marinaId: number;
      slipId?: number | null;
      startDate: string;
      endDate?: string;
      reason: string;
      isAllDay: boolean;
      startTime?: string;
      endTime?: string;
    },
    { getState, rejectWithValue },
  ) => {
    try {
      const { hostAuth } = getState() as RootState;
      const token = hostAuth.sessionToken;

      await axios.post("/api/host/blocked-dates", payload, {
        headers: { Authorization: `Bearer ${token}` },
      });

      return payload;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to create blocked date",
      );
    }
  },
);

export const createHostManualBooking = createAsyncThunk(
  "adminBookings/createHostManualBooking",
  async (
    payload: {
      marinaId: number;
      slipId?: number | null;
      checkIn: string;
      checkOut: string;
      guestName: string;
      guestEmail: string;
      guestPhone?: string;
      boatName: string;
      boatLengthMeters: number;
      boatWidthMeters?: number;
      boatDraftMeters?: number;
      boatTypeId?: number;
      pricePerDay?: number | null;
      notes?: string;
      userId?: number;
    },
    { getState, rejectWithValue },
  ) => {
    try {
      const { hostAuth } = getState() as RootState;
      const token = hostAuth.sessionToken;
      const { data } = await axios.post("/api/host/bookings", payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return data.bookingId as number;
    } catch (error: unknown) {
      return rejectWithValue(
        toApiErrorMessage(error, "Failed to create booking"),
      );
    }
  },
);

export const fetchHostReviewItems = createAsyncThunk(
  "adminBookings/fetchHostReviewItems",
  async (bookingId: number, { getState, rejectWithValue }) => {
    try {
      const { hostAuth } = getState() as RootState;
      const token = hostAuth.sessionToken;
      const { data } = await axios.get(
        `/api/host/bookings/${bookingId}/review-items`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      return {
        items: (data.items || []) as DocReviewItemResponse[],
        canConfirm: Boolean(data.canConfirm),
      };
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to load review items",
      );
    }
  },
);

export const reviewHostBookingItem = createAsyncThunk(
  "adminBookings/reviewHostBookingItem",
  async (
    {
      bookingId,
      payload,
    }: { bookingId: number; payload: HostReviewItemRequest },
    { getState, rejectWithValue },
  ) => {
    try {
      const { hostAuth } = getState() as RootState;
      const token = hostAuth.sessionToken;
      const { data } = await axios.post(
        `/api/host/bookings/${bookingId}/review-item`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      return {
        items: (data.items || []) as DocReviewItemResponse[],
        canConfirm: Boolean(data.canConfirm),
      };
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to review item",
      );
    }
  },
);

export const sendHostDocumentReminder = createAsyncThunk(
  "adminBookings/sendHostDocumentReminder",
  async (bookingId: number, { getState, rejectWithValue }) => {
    try {
      const { hostAuth } = getState() as RootState;
      const token = hostAuth.sessionToken;
      const { data } = await axios.post(
        `/api/host/bookings/${bookingId}/document-reminder`,
        {},
        { headers: { Authorization: `Bearer ${token}` } },
      );
      return {
        missingCount: Number(data.missingCount || 0),
        guestEmail: String(data.guestEmail || ""),
      };
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to send reminder",
      );
    }
  },
);

export const confirmHostBookingAndCharge = createAsyncThunk(
  "adminBookings/confirmHostBookingAndCharge",
  async (bookingId: number, { getState, rejectWithValue }) => {
    try {
      const { hostAuth } = getState() as RootState;
      const token = hostAuth.sessionToken;
      const { data } = await axios.post(
        `/api/host/bookings/${bookingId}/confirm-and-charge`,
        {},
        { headers: { Authorization: `Bearer ${token}` } },
      );
      return data;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to confirm and charge",
      );
    }
  },
);

export const assignHostBookingSlip = createAsyncThunk(
  "adminBookings/assignHostBookingSlip",
  async (
    { bookingId, slipId }: { bookingId: number; slipId: number },
    { getState, rejectWithValue },
  ) => {
    try {
      const { hostAuth } = getState() as RootState;
      await axios.patch(
        `/api/host/bookings/${bookingId}/slip`,
        { slipId },
        { headers: { Authorization: `Bearer ${hostAuth.sessionToken}` } },
      );
      return { bookingId, slipId };
    } catch (error: unknown) {
      return rejectWithValue(toApiErrorMessage(error, "Failed to assign slip"));
    }
  },
);

export const reviseHostBookingPricing = createAsyncThunk(
  "adminBookings/reviseHostBookingPricing",
  async (
    {
      bookingId,
      lengthMeters,
      widthMeters,
      draftMeters,
      note,
    }: {
      bookingId: number;
      lengthMeters?: number;
      widthMeters?: number;
      draftMeters?: number;
      note?: string;
    },
    { getState, rejectWithValue },
  ) => {
    try {
      const { hostAuth } = getState() as RootState;
      const { data } = await axios.post(
        `/api/host/bookings/${bookingId}/revise-pricing`,
        { lengthMeters, widthMeters, draftMeters, note },
        { headers: { Authorization: `Bearer ${hostAuth.sessionToken}` } },
      );
      return data as {
        revised: boolean;
        totalAmount: number;
        previousTotalAmount: number;
        pricingRevisionStatus: string;
      };
    } catch (error: unknown) {
      return rejectWithValue(
        toApiErrorMessage(error, "Failed to revise pricing"),
      );
    }
  },
);

export const fetchPostStayCharges = createAsyncThunk(
  "adminBookings/fetchPostStayCharges",
  async (bookingId: number, { getState, rejectWithValue }) => {
    try {
      const { hostAuth } = getState() as RootState;
      const { data } = await axios.get(
        `/api/host/bookings/${bookingId}/post-stay-charges`,
        { headers: { Authorization: `Bearer ${hostAuth.sessionToken}` } },
      );
      return (data.charges || []) as Array<{
        id: number;
        charge_type: string;
        description: string;
        amount_usd: number;
        created_at: string;
      }>;
    } catch (error: unknown) {
      return rejectWithValue(toApiErrorMessage(error, "Failed to load charges"));
    }
  },
);

export const createPostStayCharge = createAsyncThunk(
  "adminBookings/createPostStayCharge",
  async (
    {
      bookingId,
      chargeType,
      description,
      amountUsd,
    }: {
      bookingId: number;
      chargeType?: "electricity" | "other";
      description: string;
      amountUsd: number;
    },
    { getState, rejectWithValue },
  ) => {
    try {
      const { hostAuth } = getState() as RootState;
      const { data } = await axios.post(
        `/api/host/bookings/${bookingId}/post-stay-charges`,
        {
          chargeType: chargeType ?? "other",
          description,
          amountUsd,
        },
        { headers: { Authorization: `Bearer ${hostAuth.sessionToken}` } },
      );
      return data.chargeId as number;
    } catch (error: unknown) {
      return rejectWithValue(toApiErrorMessage(error, "Failed to add charge"));
    }
  },
);

export const fetchHostFmmSession = createAsyncThunk(
  "adminBookings/fetchHostFmmSession",
  async (bookingId: number, { getState, rejectWithValue }) => {
    try {
      const { hostAuth } = getState() as RootState;
      const token = hostAuth.sessionToken;
      const { data } = await axios.get("/api/host/fmm/session", {
        params: { bookingId },
        headers: { Authorization: `Bearer ${token}` },
      });
      return data.session || null;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to load FMM session",
      );
    }
  },
);

export const downloadHostFmmPdf = createAsyncThunk(
  "adminBookings/downloadHostFmmPdf",
  async (bookingId: number, { getState, rejectWithValue }) => {
    try {
      const { hostAuth } = getState() as RootState;
      const token = hostAuth.sessionToken;
      const { data } = await axios.post(
        "/api/host/fmm/fmm-pdf",
        { booking_id: bookingId },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      if (!data?.contentBase64 || !data?.filename) {
        return rejectWithValue("Invalid FMM PDF response");
      }
      return {
        filename: data.filename as string,
        contentBase64: data.contentBase64 as string,
      };
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to download FMM PDF",
      );
    }
  },
);

const adminBookingsSlice = createSlice({
  name: "adminBookings",
  initialState,
  reducers: {
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearBookingsError: (state) => {
      state.error = null;
    },
    clearHostSubmissions: (state) => {
      state.submissions = [];
      state.submissionsError = null;
      state.submissionsLoading = false;
    },
    clearHostReviewItems: (state) => {
      state.reviewItems = [];
      state.reviewItemsError = null;
      state.reviewItemsLoading = false;
      state.canConfirmBooking = false;
      state.confirmBookingError = null;
      state.reviewingItemId = null;
      state.sendingDocumentReminder = false;
      state.documentReminderError = null;
      state.documentReminderSuccess = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchHostBookings.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchHostBookings.fulfilled, (state, action) => {
        state.isLoading = false;
        state.bookings = action.payload;
        state.error = null;
      })
      .addCase(fetchHostBookings.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      .addCase(fetchHostBlockedDates.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchHostBlockedDates.fulfilled, (state, action) => {
        state.isLoading = false;
        state.blockedDates = action.payload;
      })
      .addCase(fetchHostBlockedDates.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      .addCase(fetchHostMarinasForBookings.fulfilled, (state, action) => {
        state.marinas = action.payload;
      })
      .addCase(fetchHostSlipsForBookings.fulfilled, (state, action) => {
        state.slips = action.payload;
      })
      .addCase(createHostBlockedDate.pending, (state) => {
        state.creatingBlock = true;
        state.error = null;
      })
      .addCase(createHostBlockedDate.fulfilled, (state) => {
        state.creatingBlock = false;
      })
      .addCase(createHostBlockedDate.rejected, (state, action) => {
        state.creatingBlock = false;
        state.error = action.payload as string;
      })
      .addCase(createHostManualBooking.pending, (state) => {
        state.creatingBooking = true;
        state.error = null;
      })
      .addCase(createHostManualBooking.fulfilled, (state) => {
        state.creatingBooking = false;
      })
      .addCase(createHostManualBooking.rejected, (state, action) => {
        state.creatingBooking = false;
        state.error = action.payload as string;
      })
      .addCase(fetchHostBookingSubmissions.pending, (state) => {
        state.submissionsLoading = true;
        state.submissionsError = null;
      })
      .addCase(fetchHostBookingSubmissions.fulfilled, (state, action) => {
        state.submissionsLoading = false;
        state.submissions = action.payload;
        state.submissionsError = null;
      })
      .addCase(fetchHostBookingSubmissions.rejected, (state, action) => {
        state.submissionsLoading = false;
        state.submissions = [];
        state.submissionsError = action.payload as string;
      })
      .addCase(fetchHostReviewItems.pending, (state) => {
        state.reviewItemsLoading = true;
        state.reviewItemsError = null;
        state.documentReminderError = null;
        state.documentReminderSuccess = null;
      })
      .addCase(fetchHostReviewItems.fulfilled, (state, action) => {
        state.reviewItemsLoading = false;
        state.reviewItems = action.payload.items;
        state.canConfirmBooking = action.payload.canConfirm;
      })
      .addCase(fetchHostReviewItems.rejected, (state, action) => {
        state.reviewItemsLoading = false;
        state.reviewItems = [];
        state.reviewItemsError = action.payload as string;
      })
      .addCase(reviewHostBookingItem.pending, (state, action) => {
        state.reviewingItemId = `${action.meta.arg.payload.itemType}:${action.meta.arg.payload.itemId}`;
      })
      .addCase(reviewHostBookingItem.fulfilled, (state, action) => {
        state.reviewingItemId = null;
        state.reviewItems = action.payload.items;
        state.canConfirmBooking = action.payload.canConfirm;
      })
      .addCase(reviewHostBookingItem.rejected, (state, action) => {
        state.reviewingItemId = null;
        state.reviewItemsError = action.payload as string;
      })
      .addCase(sendHostDocumentReminder.pending, (state) => {
        state.sendingDocumentReminder = true;
        state.documentReminderError = null;
        state.documentReminderSuccess = null;
      })
      .addCase(sendHostDocumentReminder.fulfilled, (state, action) => {
        state.sendingDocumentReminder = false;
        state.documentReminderSuccess = `Reminder sent — ${action.payload.missingCount} missing document${action.payload.missingCount === 1 ? "" : "s"} listed.`;
      })
      .addCase(sendHostDocumentReminder.rejected, (state, action) => {
        state.sendingDocumentReminder = false;
        state.documentReminderError = action.payload as string;
      })
      .addCase(confirmHostBookingAndCharge.pending, (state) => {
        state.confirmingBooking = true;
        state.confirmBookingError = null;
      })
      .addCase(confirmHostBookingAndCharge.fulfilled, (state) => {
        state.confirmingBooking = false;
      })
      .addCase(confirmHostBookingAndCharge.rejected, (state, action) => {
        state.confirmingBooking = false;
        state.confirmBookingError = action.payload as string;
      })
      .addCase(assignHostBookingSlip.pending, (state) => {
        state.assigningSlip = true;
      })
      .addCase(assignHostBookingSlip.fulfilled, (state) => {
        state.assigningSlip = false;
      })
      .addCase(assignHostBookingSlip.rejected, (state) => {
        state.assigningSlip = false;
      })
      .addCase(reviseHostBookingPricing.pending, (state) => {
        state.revisingPricing = true;
      })
      .addCase(reviseHostBookingPricing.fulfilled, (state) => {
        state.revisingPricing = false;
      })
      .addCase(reviseHostBookingPricing.rejected, (state) => {
        state.revisingPricing = false;
      })
      .addCase(fetchPostStayCharges.fulfilled, (state, action) => {
        state.postStayCharges = action.payload;
      })
      .addCase(createPostStayCharge.pending, (state) => {
        state.addingPostStayCharge = true;
      })
      .addCase(createPostStayCharge.fulfilled, (state) => {
        state.addingPostStayCharge = false;
      })
      .addCase(createPostStayCharge.rejected, (state) => {
        state.addingPostStayCharge = false;
      });
  },
});

export const { setFilters, clearBookingsError, clearHostSubmissions, clearHostReviewItems } =
  adminBookingsSlice.actions;
export default adminBookingsSlice.reducer;
