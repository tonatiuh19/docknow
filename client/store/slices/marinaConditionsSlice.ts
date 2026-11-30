import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";
import type { MarinaConditionsPayload } from "@shared/marinaConditions";
import type { RootState } from "../index";
import { toApiErrorMessage } from "@/lib/utils";

interface MarinaConditionsState {
  data: MarinaConditionsPayload | null;
  loading: boolean;
  error: string | null;
  marinaId: number | null;
  /** Latest in-flight request id — used to drop stale responses when switching marinas. */
  activeRequestId: string | null;
}

const initialState: MarinaConditionsState = {
  data: null,
  loading: false,
  error: null,
  marinaId: null,
  activeRequestId: null,
};

export const fetchMarinaConditions = createAsyncThunk(
  "marinaConditions/fetch",
  async (marinaId: number, { getState, rejectWithValue }) => {
    try {
      const { hostAuth } = getState() as RootState;
      const token = hostAuth.sessionToken;
      const { data } = await axios.get<MarinaConditionsPayload>(
        "/api/host/marina-conditions",
        {
          headers: { Authorization: `Bearer ${token}` },
          params: { marinaId },
        },
      );
      return data;
    } catch (error: unknown) {
      return rejectWithValue(
        toApiErrorMessage(error, "Failed to load marina conditions"),
      );
    }
  },
);

const marinaConditionsSlice = createSlice({
  name: "marinaConditions",
  initialState,
  reducers: {
    clearMarinaConditions: (state) => {
      state.data = null;
      state.error = null;
      state.marinaId = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMarinaConditions.pending, (state, action) => {
        state.loading = true;
        state.error = null;
        state.activeRequestId = action.meta.requestId;
      })
      .addCase(fetchMarinaConditions.fulfilled, (state, action) => {
        if (action.meta.requestId !== state.activeRequestId) return;
        state.loading = false;
        state.data = action.payload;
        state.marinaId = action.payload.marina.id;
        state.error = null;
      })
      .addCase(fetchMarinaConditions.rejected, (state, action) => {
        if (action.meta.requestId !== state.activeRequestId) return;
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearMarinaConditions } = marinaConditionsSlice.actions;
export default marinaConditionsSlice.reducer;
