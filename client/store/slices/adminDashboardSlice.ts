import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";
import type { HostDashboardStats } from "@shared/hostDashboard";
import type { RootState } from "../index";
import { toApiErrorMessage } from "@/lib/utils";

interface AdminDashboardState {
  stats: HostDashboardStats | null;
  isLoading: boolean;
  error: string | null;
  marinaId: number | null;
  /** Latest in-flight request id — used to drop stale responses when switching marinas. */
  activeRequestId: string | null;
}

const initialState: AdminDashboardState = {
  stats: null,
  isLoading: false,
  error: null,
  marinaId: null,
  activeRequestId: null,
};

export const fetchDashboardStats = createAsyncThunk(
  "adminDashboard/fetchStats",
  async (marinaId: number | null | undefined, { getState, rejectWithValue }) => {
    try {
      const { hostAuth } = getState() as RootState;
      const token = hostAuth.sessionToken;
      const resolvedMarinaId =
        marinaId != null && Number.isFinite(Number(marinaId)) && Number(marinaId) > 0
          ? Number(marinaId)
          : null;

      const { data } = await axios.get<HostDashboardStats>(
        "/api/host/dashboard/stats",
        {
          headers: { Authorization: `Bearer ${token}` },
          params: resolvedMarinaId ? { marinaId: resolvedMarinaId } : undefined,
        },
      );

      return { stats: data, marinaId: resolvedMarinaId };
    } catch (error: unknown) {
      return rejectWithValue(
        toApiErrorMessage(error, "Failed to fetch dashboard statistics"),
      );
    }
  },
);

const adminDashboardSlice = createSlice({
  name: "adminDashboard",
  initialState,
  reducers: {
    clearDashboardError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDashboardStats.pending, (state, action) => {
        state.isLoading = true;
        state.error = null;
        state.activeRequestId = action.meta.requestId;
      })
      .addCase(fetchDashboardStats.fulfilled, (state, action) => {
        if (action.meta.requestId !== state.activeRequestId) return;
        state.isLoading = false;
        state.stats = action.payload.stats;
        state.marinaId = action.payload.marinaId;
        state.error = null;
      })
      .addCase(fetchDashboardStats.rejected, (state, action) => {
        if (action.meta.requestId !== state.activeRequestId) return;
        state.isLoading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearDashboardError } = adminDashboardSlice.actions;
export default adminDashboardSlice.reducer;
