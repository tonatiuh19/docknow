import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import type { RootState } from "@/store";
import { opsRequest } from "@/store/slices/opsHttp";
import type {
  ContractBillingCycle,
  ContractDetail,
  ContractStatus,
  ContractSummary,
  ContractType,
} from "@shared/marinaOps";

type ThunkCfg = { rejectValue: string; state: RootState };

export interface ContractInput {
  marinaId: number;
  userId?: number;
  newClient?: { fullName: string; email: string; phone?: string };
  boatId?: number;
  newBoat?: {
    name: string;
    lengthMeters: number;
    widthMeters?: number | null;
    draftMeters?: number | null;
  };
  slipId?: number | null;
  contractType: ContractType;
  startDate: string;
  endDate: string;
  priceTotal: number;
  billingCycle: ContractBillingCycle;
  language: string;
  policyNote?: string;
  contractNotes?: string;
  internalNotes?: string;
  contractDate?: string;
  signedByHostId?: number | null;
  status?: "draft" | "booked";
}

export type ContractPatch = Partial<
  Omit<ContractInput, "marinaId" | "userId" | "newClient" | "boatId" | "newBoat" | "status">
> & { status?: ContractStatus };

interface ContractsState {
  list: ContractSummary[];
  listLoading: boolean;
  detail: ContractDetail | null;
  detailLoading: boolean;
  saving: boolean;
  error: string | null;
}

const initialState: ContractsState = {
  list: [],
  listLoading: false,
  detail: null,
  detailLoading: false,
  saving: false,
  error: null,
};

type DetailWithWarning = { contract: ContractDetail; bookingError: string | null };

export const fetchContracts = createAsyncThunk<
  ContractSummary[],
  { marinaId: number; status?: string; q?: string },
  ThunkCfg
>("contracts/fetchList", async (params, { getState, rejectWithValue }) => {
  const r = await opsRequest<{ contracts: ContractSummary[] }>(
    getState,
    { url: "/api/host/contracts", params },
    "Could not load contracts",
  );
  return r.ok ? r.data.contracts : rejectWithValue(r.error);
});

export const fetchContractDetail = createAsyncThunk<
  ContractDetail,
  { marinaId: number; publicId: string },
  ThunkCfg
>("contracts/fetchDetail", async ({ marinaId, publicId }, { getState, rejectWithValue }) => {
  const r = await opsRequest<{ contract: ContractDetail }>(
    getState,
    { url: `/api/host/contracts/${publicId}`, params: { marinaId } },
    "Could not load contract",
  );
  return r.ok ? r.data.contract : rejectWithValue(r.error);
});

export const createContract = createAsyncThunk<DetailWithWarning, ContractInput, ThunkCfg>(
  "contracts/create",
  async (body, { getState, rejectWithValue }) => {
    const r = await opsRequest<DetailWithWarning>(
      getState,
      { url: "/api/host/contracts", method: "POST", data: body },
      "Could not create contract",
    );
    return r.ok ? r.data : rejectWithValue(r.error);
  },
);

export const updateContract = createAsyncThunk<
  DetailWithWarning,
  { marinaId: number; publicId: string; patch: ContractPatch },
  ThunkCfg
>("contracts/update", async ({ marinaId, publicId, patch }, { getState, rejectWithValue }) => {
  const r = await opsRequest<DetailWithWarning>(
    getState,
    { url: `/api/host/contracts/${publicId}`, method: "PATCH", data: { marinaId, ...patch } },
    "Could not save contract",
  );
  return r.ok ? r.data : rejectWithValue(r.error);
});

export const deleteContract = createAsyncThunk<
  string,
  { marinaId: number; publicId: string },
  ThunkCfg
>("contracts/delete", async ({ marinaId, publicId }, { getState, rejectWithValue }) => {
  const r = await opsRequest<unknown>(
    getState,
    { url: `/api/host/contracts/${publicId}`, method: "DELETE", params: { marinaId } },
    "Could not delete contract",
  );
  return r.ok ? publicId : rejectWithValue(r.error);
});

export const duplicateContract = createAsyncThunk<
  ContractDetail,
  { marinaId: number; publicId: string },
  ThunkCfg
>("contracts/duplicate", async ({ marinaId, publicId }, { getState, rejectWithValue }) => {
  const r = await opsRequest<{ contract: ContractDetail }>(
    getState,
    { url: `/api/host/contracts/${publicId}/duplicate`, method: "POST", data: { marinaId } },
    "Could not copy contract",
  );
  return r.ok ? r.data.contract : rejectWithValue(r.error);
});

export const saveContractReminder = createAsyncThunk<
  ContractDetail,
  {
    marinaId: number;
    publicId: string;
    reminderId?: number;
    remindOn?: string;
    message?: string;
    isDone?: boolean;
    remove?: boolean;
  },
  ThunkCfg
>(
  "contracts/saveReminder",
  async ({ marinaId, publicId, reminderId, remove, ...body }, { getState, rejectWithValue }) => {
    const base = `/api/host/contracts/${publicId}/reminders`;
    const r = await opsRequest<{ contract: ContractDetail }>(
      getState,
      reminderId
        ? remove
          ? { url: `${base}/${reminderId}`, method: "DELETE", params: { marinaId } }
          : { url: `${base}/${reminderId}`, method: "PATCH", data: { marinaId, ...body } }
        : { url: base, method: "POST", data: { marinaId, ...body } },
      "Could not save reminder",
    );
    return r.ok ? r.data.contract : rejectWithValue(r.error);
  },
);

export const addContractTemporaryExit = createAsyncThunk<
  ContractDetail,
  {
    marinaId: number;
    publicId: string;
    fromDate: string;
    toDate: string;
    reason?: string;
    allowSublet: boolean;
  },
  ThunkCfg
>("contracts/temporaryExit", async ({ publicId, ...body }, { getState, rejectWithValue }) => {
  const r = await opsRequest<{ contract: ContractDetail }>(
    getState,
    { url: `/api/host/contracts/${publicId}/temporary-exits`, method: "POST", data: body },
    "Could not register temporary exit",
  );
  return r.ok ? r.data.contract : rejectWithValue(r.error);
});

export const emailContractClient = createAsyncThunk<
  ContractDetail,
  { marinaId: number; publicId: string; subject: string; message: string },
  ThunkCfg
>("contracts/email", async ({ publicId, ...body }, { getState, rejectWithValue }) => {
  const r = await opsRequest<{ contract: ContractDetail }>(
    getState,
    { url: `/api/host/contracts/${publicId}/email`, method: "POST", data: body },
    "Could not send email",
  );
  return r.ok ? r.data.contract : rejectWithValue(r.error);
});

const contractsSlice = createSlice({
  name: "contracts",
  initialState,
  reducers: {
    clearContractDetail: (state) => {
      state.detail = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchContracts.pending, (state) => {
        state.listLoading = true;
        state.error = null;
      })
      .addCase(fetchContracts.fulfilled, (state, action) => {
        state.listLoading = false;
        state.list = action.payload;
      })
      .addCase(fetchContracts.rejected, (state, action) => {
        state.listLoading = false;
        state.error = action.payload || "Could not load contracts";
      })
      .addCase(fetchContractDetail.pending, (state) => {
        state.detailLoading = true;
      })
      .addCase(fetchContractDetail.fulfilled, (state, action) => {
        state.detailLoading = false;
        state.detail = action.payload;
      })
      .addCase(fetchContractDetail.rejected, (state, action) => {
        state.detailLoading = false;
        state.error = action.payload || "Could not load contract";
      })
      .addCase(deleteContract.fulfilled, (state, action) => {
        state.list = state.list.filter((c) => c.publicId !== action.payload);
        if (state.detail?.publicId === action.payload) state.detail = null;
      })
      .addCase(deleteContract.rejected, (state, action) => {
        state.error = action.payload || "Could not delete contract";
      });
    const upsert = (state: ContractsState, detail: ContractDetail) => {
      state.detail = detail;
      const idx = state.list.findIndex((c) => c.publicId === detail.publicId);
      if (idx >= 0) state.list[idx] = detail;
      else state.list.unshift(detail);
    };
    for (const thunk of [createContract, updateContract]) {
      builder
        .addCase(thunk.pending, (state) => {
          state.saving = true;
          state.error = null;
        })
        .addCase(thunk.fulfilled, (state, action) => {
          state.saving = false;
          upsert(state, action.payload.contract);
        })
        .addCase(thunk.rejected, (state, action) => {
          state.saving = false;
          state.error = (action.payload as string) || "Could not save contract";
        });
    }
    for (const thunk of [
      duplicateContract,
      saveContractReminder,
      addContractTemporaryExit,
      emailContractClient,
    ]) {
      builder
        .addCase(thunk.pending, (state) => {
          state.saving = true;
          state.error = null;
        })
        .addCase(thunk.fulfilled, (state, action) => {
          state.saving = false;
          upsert(state, action.payload as ContractDetail);
        })
        .addCase(thunk.rejected, (state, action) => {
          state.saving = false;
          state.error = (action.payload as string) || "Could not save contract";
        });
    }
  },
});

export const { clearContractDetail } = contractsSlice.actions;
export default contractsSlice.reducer;
