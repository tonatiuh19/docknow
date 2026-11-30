import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import type { RootState } from "@/store";
import { opsRequest } from "@/store/slices/opsHttp";
import type {
  VesselDetail,
  VesselListItem,
  VesselProfile,
  VesselRecordType,
} from "@shared/marinaOps";

type ThunkCfg = { rejectValue: string; state: RootState };

export interface VesselBoatPatch {
  name?: string;
  model?: string | null;
  manufacturer?: string | null;
  boatTypeId?: number | null;
  year?: number | null;
  lengthMeters?: number;
  widthMeters?: number | null;
  draftMeters?: number | null;
  registrationNumber?: string | null;
  homeMarina?: string | null;
  insuranceProvider?: string | null;
  insurancePolicyNumber?: string | null;
  insuranceExpiresOn?: string | null;
}

export interface VesselRecordInput {
  recordId?: number;
  recordType: VesselRecordType;
  title: string;
  subtitle?: string | null;
  email?: string | null;
  phone?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  details?: string | null;
}

export interface NewVesselInput {
  marinaId: number;
  userId?: number;
  newClient?: { fullName: string; email: string; phone?: string };
  boat: {
    name: string;
    lengthMeters: number;
    widthMeters?: number | null;
    draftMeters?: number | null;
    boatTypeId?: number | null;
    registrationNumber?: string | null;
  };
}

interface VesselsState {
  list: VesselListItem[];
  listLoading: boolean;
  detail: VesselDetail | null;
  detailLoading: boolean;
  saving: boolean;
  error: string | null;
}

const initialState: VesselsState = {
  list: [],
  listLoading: false,
  detail: null,
  detailLoading: false,
  saving: false,
  error: null,
};

export const fetchVessels = createAsyncThunk<
  VesselListItem[],
  { marinaId: number; q?: string },
  ThunkCfg
>("vessels/fetchList", async (params, { getState, rejectWithValue }) => {
  const r = await opsRequest<{ vessels: VesselListItem[] }>(
    getState,
    { url: "/api/host/vessels", params },
    "Could not load vessels",
  );
  return r.ok ? r.data.vessels : rejectWithValue(r.error);
});

export const fetchVesselDetail = createAsyncThunk<
  VesselDetail,
  { marinaId: number; boatId: number },
  ThunkCfg
>("vessels/fetchDetail", async ({ marinaId, boatId }, { getState, rejectWithValue }) => {
  const r = await opsRequest<{ vessel: VesselDetail }>(
    getState,
    { url: `/api/host/vessels/${boatId}`, params: { marinaId } },
    "Could not load vessel",
  );
  return r.ok ? r.data.vessel : rejectWithValue(r.error);
});

export const createVessel = createAsyncThunk<VesselDetail, NewVesselInput, ThunkCfg>(
  "vessels/create",
  async (body, { getState, rejectWithValue }) => {
    const r = await opsRequest<{ vessel: VesselDetail }>(
      getState,
      { url: "/api/host/vessels", method: "POST", data: body },
      "Could not create vessel",
    );
    return r.ok ? r.data.vessel : rejectWithValue(r.error);
  },
);

export const updateVessel = createAsyncThunk<
  VesselDetail,
  { marinaId: number; boatId: number; boat?: VesselBoatPatch; profile?: VesselProfile },
  ThunkCfg
>("vessels/update", async ({ boatId, ...body }, { getState, rejectWithValue }) => {
  const r = await opsRequest<{ vessel: VesselDetail }>(
    getState,
    { url: `/api/host/vessels/${boatId}`, method: "PATCH", data: body },
    "Could not save vessel",
  );
  return r.ok ? r.data.vessel : rejectWithValue(r.error);
});

export const saveVesselRecord = createAsyncThunk<
  VesselDetail,
  { marinaId: number; boatId: number; record: VesselRecordInput },
  ThunkCfg
>("vessels/saveRecord", async ({ marinaId, boatId, record }, { getState, rejectWithValue }) => {
  const { recordId, ...fields } = record;
  const r = await opsRequest<{ vessel: VesselDetail }>(
    getState,
    {
      url: recordId
        ? `/api/host/vessels/${boatId}/records/${recordId}`
        : `/api/host/vessels/${boatId}/records`,
      method: recordId ? "PATCH" : "POST",
      data: { marinaId, ...fields },
    },
    "Could not save record",
  );
  return r.ok ? r.data.vessel : rejectWithValue(r.error);
});

export const deleteVesselRecord = createAsyncThunk<
  VesselDetail,
  { marinaId: number; boatId: number; recordId: number },
  ThunkCfg
>("vessels/deleteRecord", async ({ marinaId, boatId, recordId }, { getState, rejectWithValue }) => {
  const r = await opsRequest<{ vessel: VesselDetail }>(
    getState,
    {
      url: `/api/host/vessels/${boatId}/records/${recordId}`,
      method: "DELETE",
      params: { marinaId },
    },
    "Could not delete record",
  );
  return r.ok ? r.data.vessel : rejectWithValue(r.error);
});

const vesselsSlice = createSlice({
  name: "vessels",
  initialState,
  reducers: {
    clearVesselDetail: (state) => {
      state.detail = null;
    },
    clearVesselsError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchVessels.pending, (state) => {
        state.listLoading = true;
        state.error = null;
      })
      .addCase(fetchVessels.fulfilled, (state, action) => {
        state.listLoading = false;
        state.list = action.payload;
      })
      .addCase(fetchVessels.rejected, (state, action) => {
        state.listLoading = false;
        state.error = action.payload || "Could not load vessels";
      })
      .addCase(fetchVesselDetail.pending, (state) => {
        state.detailLoading = true;
        state.error = null;
      })
      .addCase(fetchVesselDetail.fulfilled, (state, action) => {
        state.detailLoading = false;
        state.detail = action.payload;
      })
      .addCase(fetchVesselDetail.rejected, (state, action) => {
        state.detailLoading = false;
        state.error = action.payload || "Could not load vessel";
      });
    for (const thunk of [createVessel, updateVessel, saveVesselRecord, deleteVesselRecord]) {
      builder
        .addCase(thunk.pending, (state) => {
          state.saving = true;
          state.error = null;
        })
        .addCase(thunk.fulfilled, (state, action) => {
          state.saving = false;
          state.detail = action.payload;
        })
        .addCase(thunk.rejected, (state, action) => {
          state.saving = false;
          state.error = (action.payload as string) || "Could not save vessel";
        });
    }
  },
});

export const { clearVesselDetail, clearVesselsError } = vesselsSlice.actions;
export default vesselsSlice.reducer;
