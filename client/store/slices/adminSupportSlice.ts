import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";
import type { RootState } from "../index";
import type { SupportTicket, SupportTicketStatus } from "@shared/api";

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
}

const initialState: AdminSupportState = {
  tickets: [],
  total: 0,
  loading: false,
  error: null,
  filters: { status: "", category: "", priority: "", search: "" },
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
      });
  },
});

export const { setAdminSupportFilters, clearAdminSupportError } =
  adminSupportSlice.actions;
export default adminSupportSlice.reducer;
