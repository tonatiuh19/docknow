import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";
import type { RootState } from "../index";
import type {
  AdminSupportThreadResponse,
  SupportTicket,
  SupportTicketStatus,
} from "@shared/api";

// ─── Thunks ──────────────────────────────────────────────────────────────────

export const fetchAdminTickets = createAsyncThunk(
  "adminSupport/fetchTickets",
  async (
    params: {
      status?: string;
      category?: string;
      priority?: string;
      search?: string;
      limit?: number;
      offset?: number;
    } = {},
    { getState, rejectWithValue },
  ) => {
    try {
      const { hostAuth } = getState() as RootState;
      const { data } = await axios.get("/api/support/admin/tickets", {
        params,
        headers: { Authorization: `Bearer ${hostAuth.sessionToken}` },
      });
      if (!data.success) throw new Error("Failed to load tickets");
      return {
        tickets: data.data as SupportTicket[],
        total: data.total as number,
      };
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to fetch support tickets",
      );
    }
  },
);

export const updateTicketStatus = createAsyncThunk(
  "adminSupport/updateStatus",
  async (
    {
      ticketNumber,
      status,
    }: { ticketNumber: string; status: SupportTicketStatus },
    { getState, rejectWithValue },
  ) => {
    try {
      const { hostAuth } = getState() as RootState;
      const { data } = await axios.patch(
        `/api/support/admin/tickets/${ticketNumber}/status`,
        { status },
        { headers: { Authorization: `Bearer ${hostAuth.sessionToken}` } },
      );
      if (!data.success) throw new Error("Failed to update status");
      return { ticketNumber, status };
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to update ticket status",
      );
    }
  },
);

export const fetchAdminSupportThread = createAsyncThunk(
  "adminSupport/fetchThread",
  async (ticketNumber: string, { getState, rejectWithValue }) => {
    try {
      const { hostAuth } = getState() as RootState;
      const { data } = await axios.get<AdminSupportThreadResponse>(
        `/api/support/admin/tickets/${encodeURIComponent(ticketNumber)}/thread`,
        { headers: { Authorization: `Bearer ${hostAuth.sessionToken}` } },
      );
      return data.data;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to load ticket",
      );
    }
  },
);

export const replyAdminSupportTicket = createAsyncThunk(
  "adminSupport/reply",
  async (
    {
      ticketNumber,
      message,
      internal,
    }: { ticketNumber: string; message: string; internal: boolean },
    { getState, dispatch, rejectWithValue },
  ) => {
    try {
      const { hostAuth } = getState() as RootState;
      await axios.post(
        `/api/support/admin/tickets/${encodeURIComponent(ticketNumber)}/messages`,
        { message, is_internal_note: internal },
        { headers: { Authorization: `Bearer ${hostAuth.sessionToken}` } },
      );
      await dispatch(fetchAdminSupportThread(ticketNumber));
      return { ticketNumber, internal };
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to send reply",
      );
    }
  },
);

// ─── State ───────────────────────────────────────────────────────────────────

interface AdminSupportState {
  tickets: SupportTicket[];
  total: number;
  loading: boolean;
  error: string | null;
  filters: {
    status: string;
    category: string;
    priority: string;
    search: string;
  };
  thread: AdminSupportThreadResponse["data"] | null;
  threadLoading: boolean;
  threadError: string | null;
  replying: boolean;
}

const initialState: AdminSupportState = {
  tickets: [],
  total: 0,
  loading: false,
  error: null,
  filters: { status: "", category: "", priority: "", search: "" },
  thread: null,
  threadLoading: false,
  threadError: null,
  replying: false,
};

// ─── Slice ───────────────────────────────────────────────────────────────────

const adminSupportSlice = createSlice({
  name: "adminSupport",
  initialState,
  reducers: {
    setAdminSupportFilters(state, action) {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearAdminSupportError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAdminTickets.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAdminTickets.fulfilled, (state, action) => {
        state.loading = false;
        state.tickets = action.payload.tickets;
        state.total = action.payload.total;
      })
      .addCase(fetchAdminTickets.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      .addCase(updateTicketStatus.fulfilled, (state, action) => {
        const { ticketNumber, status } = action.payload;
        const ticket = state.tickets.find(
          (t) => t.ticket_number === ticketNumber,
        );
        if (ticket) ticket.status = status;
        if (state.thread?.ticket.ticket_number === ticketNumber) {
          state.thread.ticket.status = status;
        }
      })
      .addCase(fetchAdminSupportThread.pending, (state, action) => {
        state.threadLoading = true;
        state.threadError = null;
        if (state.thread?.ticket.ticket_number !== action.meta.arg) {
          state.thread = null;
        }
      })
      .addCase(fetchAdminSupportThread.fulfilled, (state, action) => {
        state.threadLoading = false;
        state.thread = action.payload;
      })
      .addCase(fetchAdminSupportThread.rejected, (state, action) => {
        state.threadLoading = false;
        state.threadError = action.payload as string;
      })
      .addCase(replyAdminSupportTicket.pending, (state) => {
        state.replying = true;
        state.threadError = null;
      })
      .addCase(replyAdminSupportTicket.fulfilled, (state, action) => {
        state.replying = false;
        if (!action.payload.internal) {
          const ticket = state.tickets.find(
            (t) => t.ticket_number === action.payload.ticketNumber,
          );
          if (ticket && (ticket.status === "open" || ticket.status === "in_progress")) {
            ticket.status = "waiting_response";
          }
        }
      })
      .addCase(replyAdminSupportTicket.rejected, (state, action) => {
        state.replying = false;
        state.threadError = action.payload as string;
      });
  },
});

export const { setAdminSupportFilters, clearAdminSupportError } =
  adminSupportSlice.actions;
export default adminSupportSlice.reducer;
