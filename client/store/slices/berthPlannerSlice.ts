import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import type { RootState } from "@/store";
import { opsRequest } from "@/store/slices/opsHttp";
import type {
  BerthAbsence,
  BerthRequestSummary,
  PlannerOccupancy,
  PlannerSlip,
} from "@shared/marinaOps";

type ThunkCfg = { rejectValue: string; state: RootState };

export interface PlannerData {
  from: string;
  to: string;
  slips: PlannerSlip[];
  occupancy: PlannerOccupancy[];
  requests: BerthRequestSummary[];
}

interface BerthPlannerState {
  data: PlannerData | null;
  dataLoading: boolean;
  absences: BerthAbsence[];
  absencesLoading: boolean;
  saving: boolean;
  error: string | null;
}

const initialState: BerthPlannerState = {
  data: null,
  dataLoading: false,
  absences: [],
  absencesLoading: false,
  saving: false,
  error: null,
};

export const fetchPlannerData = createAsyncThunk<
  PlannerData,
  { marinaId: number; from: string; to: string },
  ThunkCfg
>("berthPlanner/fetchData", async (params, { getState, rejectWithValue }) => {
  const r = await opsRequest<PlannerData>(
    getState,
    { url: "/api/host/berth-planner/data", params },
    "Could not load berth planner",
  );
  return r.ok ? r.data : rejectWithValue(r.error);
});

export const fetchBerthAbsences = createAsyncThunk<
  BerthAbsence[],
  { marinaId: number; includePast?: boolean },
  ThunkCfg
>("berthPlanner/fetchAbsences", async ({ marinaId, includePast }, { getState, rejectWithValue }) => {
  const r = await opsRequest<{ absences: BerthAbsence[] }>(
    getState,
    {
      url: "/api/host/berth-absences",
      params: { marinaId, includePast: includePast ? 1 : undefined },
    },
    "Could not load away periods",
  );
  return r.ok ? r.data.absences : rejectWithValue(r.error);
});

export const createBerthAbsence = createAsyncThunk<
  BerthAbsence[],
  {
    marinaId: number;
    slipId: number;
    bookingId?: number | null;
    fromDate: string;
    toDate: string;
    reason?: string;
    allowSublet: boolean;
  },
  ThunkCfg
>("berthPlanner/createAbsence", async (body, { getState, rejectWithValue }) => {
  const r = await opsRequest<{ absences: BerthAbsence[] }>(
    getState,
    { url: "/api/host/berth-absences", method: "POST", data: body },
    "Could not save away period",
  );
  return r.ok ? r.data.absences : rejectWithValue(r.error);
});

export const deleteBerthAbsence = createAsyncThunk<
  number,
  { marinaId: number; absenceId: number },
  ThunkCfg
>("berthPlanner/deleteAbsence", async ({ marinaId, absenceId }, { getState, rejectWithValue }) => {
  const r = await opsRequest<unknown>(
    getState,
    { url: `/api/host/berth-absences/${absenceId}`, method: "DELETE", params: { marinaId } },
    "Could not remove away period",
  );
  return r.ok ? absenceId : rejectWithValue(r.error);
});

const berthPlannerSlice = createSlice({
  name: "berthPlanner",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchPlannerData.pending, (state) => {
        state.dataLoading = true;
        state.error = null;
      })
      .addCase(fetchPlannerData.fulfilled, (state, action) => {
        state.dataLoading = false;
        state.data = action.payload;
      })
      .addCase(fetchPlannerData.rejected, (state, action) => {
        state.dataLoading = false;
        state.error = action.payload || "Could not load berth planner";
      })
      .addCase(fetchBerthAbsences.pending, (state) => {
        state.absencesLoading = true;
      })
      .addCase(fetchBerthAbsences.fulfilled, (state, action) => {
        state.absencesLoading = false;
        state.absences = action.payload;
      })
      .addCase(fetchBerthAbsences.rejected, (state, action) => {
        state.absencesLoading = false;
        state.error = action.payload || "Could not load away periods";
      })
      .addCase(createBerthAbsence.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createBerthAbsence.fulfilled, (state, action) => {
        state.saving = false;
        state.absences = action.payload;
      })
      .addCase(createBerthAbsence.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Could not save away period";
      })
      .addCase(deleteBerthAbsence.fulfilled, (state, action) => {
        state.absences = state.absences.filter((a) => a.id !== action.payload);
      })
      .addCase(deleteBerthAbsence.rejected, (state, action) => {
        state.error = action.payload || "Could not remove away period";
      });
  },
});

export default berthPlannerSlice.reducer;
