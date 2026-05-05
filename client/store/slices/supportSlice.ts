import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";
import type { RootState } from "../index";
import type {
  SupportTicket,
  SupportTicketDetail,
  CreateSupportTicketRequest,
  CreateSupportTicketResponse,
  SupportTicketsApiResponse,
  SupportTicketDetailApiResponse,
  CreateSupportTicketApiResponse,
} from "@shared/api";

// ─── Thunks ──────────────────────────────────────────────────────────────────

export const createSupportTicket = createAsyncThunk(
  "support/createTicket",
  async (payload: CreateSupportTicketRequest, { rejectWithValue }) => {
    try {
      const { data } = await axios.post<CreateSupportTicketApiResponse>(
        "/api/support/tickets",
        payload,
      );
      if (!data.success || !data.data)
        throw new Error("Failed to create ticket");
      return data.data;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to submit support ticket",
      );
    }
  },
);

export const fetchMyTickets = createAsyncThunk(
  "support/fetchMyTickets",
  async (_, { getState, rejectWithValue }) => {
    try {
      const { auth } = getState() as RootState;
      const { data } = await axios.get<SupportTicketsApiResponse>(
        "/api/support/tickets/my-tickets",
        { headers: { Authorization: `Bearer ${auth.token}` } },
      );
      if (!data.success || !data.data)
        throw new Error("Failed to load tickets");
      return data.data;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to fetch your tickets",
      );
    }
  },
);

export const fetchTicketDetails = createAsyncThunk(
  "support/fetchTicketDetails",
  async (ticketNumber: string, { rejectWithValue }) => {
    try {
      const { data } = await axios.get<SupportTicketDetailApiResponse>(
        `/api/support/tickets/${ticketNumber}`,
      );
      if (!data.success || !data.data) throw new Error("Ticket not found");
      return data.data;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to fetch ticket details",
      );
    }
  },
);

// ─── State ───────────────────────────────────────────────────────────────────

interface SupportState {
  myTickets: SupportTicket[];
  selectedTicket: SupportTicketDetail | null;
  createdTicket: CreateSupportTicketResponse | null;
  loading: boolean;
  submitLoading: boolean;
  error: string | null;
  submitSuccess: boolean;
}

const initialState: SupportState = {
  myTickets: [],
  selectedTicket: null,
  createdTicket: null,
  loading: false,
  submitLoading: false,
  error: null,
  submitSuccess: false,
};

// ─── Slice ───────────────────────────────────────────────────────────────────

const supportSlice = createSlice({
  name: "support",
  initialState,
  reducers: {
    clearSubmitState(state) {
      state.submitSuccess = false;
      state.createdTicket = null;
      state.error = null;
    },
    clearSupportError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // create ticket
    builder
      .addCase(createSupportTicket.pending, (state) => {
        state.submitLoading = true;
        state.error = null;
        state.submitSuccess = false;
      })
      .addCase(createSupportTicket.fulfilled, (state, action) => {
        state.submitLoading = false;
        state.submitSuccess = true;
        state.createdTicket = action.payload;
      })
      .addCase(createSupportTicket.rejected, (state, action) => {
        state.submitLoading = false;
        state.error = action.payload as string;
      });

    // my tickets
    builder
      .addCase(fetchMyTickets.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMyTickets.fulfilled, (state, action) => {
        state.loading = false;
        state.myTickets = action.payload;
      })
      .addCase(fetchMyTickets.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // ticket details
    builder
      .addCase(fetchTicketDetails.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTicketDetails.fulfilled, (state, action) => {
        state.loading = false;
        state.selectedTicket = action.payload;
      })
      .addCase(fetchTicketDetails.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearSubmitState, clearSupportError } = supportSlice.actions;
export default supportSlice.reducer;
