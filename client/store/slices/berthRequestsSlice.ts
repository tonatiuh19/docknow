import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import type { RootState } from "@/store";
import { opsRequest } from "@/store/slices/opsHttp";
import type {
  BerthRequestChannel,
  BerthRequestDetail,
  BerthRequestStatus,
  BerthRequestSummary,
  BerthUtility,
} from "@shared/marinaOps";

type ThunkCfg = { rejectValue: string; state: RootState };

export interface BerthRequestInput {
  marinaId: number;
  userId?: number;
  newClient?: { fullName: string; email: string; phone?: string };
  boatId?: number;
  newBoat?: {
    name: string;
    lengthMeters: number;
    widthMeters?: number | null;
    draftMeters?: number | null;
    boatTypeId?: number | null;
    registrationNumber?: string | null;
  };
  arrivalDate: string;
  departureDate: string;
  departurePort?: string;
  arrivalPort?: string;
  channel: BerthRequestChannel;
  status?: BerthRequestStatus;
  utilities: BerthUtility[];
  services: Array<{ addonId: number; quantity: number }>;
  berthPricePerDay?: number | null;
  paymentStatus?: "unpaid" | "deposit" | "paid";
  paymentMethod?: string;
  notes?: string;
  internalNotes?: string;
}

export type BerthRequestPatch = Partial<
  Omit<BerthRequestInput, "marinaId" | "userId" | "newClient" | "boatId" | "newBoat">
> & { declineReason?: string };

interface BerthRequestsState {
  list: BerthRequestSummary[];
  statusCounts: Record<string, number>;
  listLoading: boolean;
  detail: BerthRequestDetail | null;
  detailLoading: boolean;
  saving: boolean;
  error: string | null;
}

const initialState: BerthRequestsState = {
  list: [],
  statusCounts: {},
  listLoading: false,
  detail: null,
  detailLoading: false,
  saving: false,
  error: null,
};

export const fetchBerthRequests = createAsyncThunk<
  { requests: BerthRequestSummary[]; statusCounts: Record<string, number> },
  { marinaId: number; status?: string; q?: string },
  ThunkCfg
>("berthRequests/fetchList", async (params, { getState, rejectWithValue }) => {
  const r = await opsRequest<{
    requests: BerthRequestSummary[];
    statusCounts: Record<string, number>;
  }>(getState, { url: "/api/host/berth-requests", params }, "Could not load requests");
  return r.ok ? r.data : rejectWithValue(r.error);
});

export const fetchBerthRequestDetail = createAsyncThunk<
  BerthRequestDetail,
  { marinaId: number; publicId: string },
  ThunkCfg
>("berthRequests/fetchDetail", async ({ marinaId, publicId }, { getState, rejectWithValue }) => {
  const r = await opsRequest<{ request: BerthRequestDetail }>(
    getState,
    { url: `/api/host/berth-requests/${publicId}`, params: { marinaId } },
    "Could not load request",
  );
  return r.ok ? r.data.request : rejectWithValue(r.error);
});

export const createBerthRequest = createAsyncThunk<BerthRequestDetail, BerthRequestInput, ThunkCfg>(
  "berthRequests/create",
  async (body, { getState, rejectWithValue }) => {
    const r = await opsRequest<{ request: BerthRequestDetail }>(
      getState,
      { url: "/api/host/berth-requests", method: "POST", data: body },
      "Could not create request",
    );
    return r.ok ? r.data.request : rejectWithValue(r.error);
  },
);

export const updateBerthRequest = createAsyncThunk<
  BerthRequestDetail,
  { marinaId: number; publicId: string; patch: BerthRequestPatch },
  ThunkCfg
>("berthRequests/update", async ({ marinaId, publicId, patch }, { getState, rejectWithValue }) => {
  const r = await opsRequest<{ request: BerthRequestDetail }>(
    getState,
    { url: `/api/host/berth-requests/${publicId}`, method: "PATCH", data: { marinaId, ...patch } },
    "Could not update request",
  );
  return r.ok ? r.data.request : rejectWithValue(r.error);
});

export const setBerthRequestAssignments = createAsyncThunk<
  BerthRequestDetail,
  {
    marinaId: number;
    publicId: string;
    segments: Array<{ slipId: number; fromDate: string; toDate: string }>;
  },
  ThunkCfg
>("berthRequests/assign", async ({ marinaId, publicId, segments }, { getState, rejectWithValue }) => {
  const r = await opsRequest<{ request: BerthRequestDetail }>(
    getState,
    {
      url: `/api/host/berth-requests/${publicId}/assignments`,
      method: "PUT",
      data: { marinaId, segments },
    },
    "Could not assign berths",
  );
  return r.ok ? r.data.request : rejectWithValue(r.error);
});

export const convertBerthRequest = createAsyncThunk<
  { request: BerthRequestDetail; bookingIds: number[] },
  { marinaId: number; publicId: string },
  ThunkCfg
>("berthRequests/convert", async ({ marinaId, publicId }, { getState, rejectWithValue }) => {
  const r = await opsRequest<{ request: BerthRequestDetail; bookingIds: number[] }>(
    getState,
    { url: `/api/host/berth-requests/${publicId}/convert`, method: "POST", data: { marinaId } },
    "Could not create booking",
  );
  return r.ok ? r.data : rejectWithValue(r.error);
});

export const requestBerthDocuments = createAsyncThunk<
  { request: BerthRequestDetail; emailed: boolean },
  {
    marinaId: number;
    publicId: string;
    names: string[];
    message?: string;
    notifyEmail: boolean;
    notifySms: boolean;
  },
  ThunkCfg
>("berthRequests/requestDocs", async ({ publicId, ...body }, { getState, rejectWithValue }) => {
  const r = await opsRequest<{ request: BerthRequestDetail; emailed: boolean }>(
    getState,
    { url: `/api/host/berth-requests/${publicId}/documents`, method: "POST", data: body },
    "Could not request documents",
  );
  return r.ok ? r.data : rejectWithValue(r.error);
});

export const updateBerthRequestDocument = createAsyncThunk<
  BerthRequestDetail,
  {
    marinaId: number;
    publicId: string;
    docId: number;
    status?: "requested" | "received" | "approved" | "rejected";
    remove?: boolean;
  },
  ThunkCfg
>("berthRequests/updateDoc", async ({ publicId, docId, ...body }, { getState, rejectWithValue }) => {
  const r = await opsRequest<{ request: BerthRequestDetail }>(
    getState,
    {
      url: `/api/host/berth-requests/${publicId}/documents/${docId}`,
      method: "PATCH",
      data: body,
    },
    "Could not update document",
  );
  return r.ok ? r.data.request : rejectWithValue(r.error);
});

const berthRequestsSlice = createSlice({
  name: "berthRequests",
  initialState,
  reducers: {
    clearBerthRequestDetail: (state) => {
      state.detail = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchBerthRequests.pending, (state) => {
        state.listLoading = true;
        state.error = null;
      })
      .addCase(fetchBerthRequests.fulfilled, (state, action) => {
        state.listLoading = false;
        state.list = action.payload.requests;
        state.statusCounts = action.payload.statusCounts;
      })
      .addCase(fetchBerthRequests.rejected, (state, action) => {
        state.listLoading = false;
        state.error = action.payload || "Could not load requests";
      })
      .addCase(fetchBerthRequestDetail.pending, (state) => {
        state.detailLoading = true;
      })
      .addCase(fetchBerthRequestDetail.fulfilled, (state, action) => {
        state.detailLoading = false;
        state.detail = action.payload;
      })
      .addCase(fetchBerthRequestDetail.rejected, (state, action) => {
        state.detailLoading = false;
        state.error = action.payload || "Could not load request";
      });
    const upsert = (state: BerthRequestsState, detail: BerthRequestDetail) => {
      state.detail = detail;
      const idx = state.list.findIndex((r) => r.publicId === detail.publicId);
      if (idx >= 0) state.list[idx] = detail;
      else state.list.unshift(detail);
    };
    for (const thunk of [
      createBerthRequest,
      updateBerthRequest,
      setBerthRequestAssignments,
      updateBerthRequestDocument,
    ]) {
      builder
        .addCase(thunk.pending, (state) => {
          state.saving = true;
          state.error = null;
        })
        .addCase(thunk.fulfilled, (state, action) => {
          state.saving = false;
          upsert(state, action.payload as BerthRequestDetail);
        })
        .addCase(thunk.rejected, (state, action) => {
          state.saving = false;
          state.error = (action.payload as string) || "Could not save request";
        });
    }
    for (const thunk of [convertBerthRequest, requestBerthDocuments]) {
      builder
        .addCase(thunk.pending, (state) => {
          state.saving = true;
          state.error = null;
        })
        .addCase(thunk.fulfilled, (state, action) => {
          state.saving = false;
          upsert(state, action.payload.request);
        })
        .addCase(thunk.rejected, (state, action) => {
          state.saving = false;
          state.error = (action.payload as string) || "Could not save request";
        });
    }
  },
});

export const { clearBerthRequestDetail } = berthRequestsSlice.actions;
export default berthRequestsSlice.reducer;
