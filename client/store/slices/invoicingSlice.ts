import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import type { RootState } from "@/store";
import { opsRequest } from "@/store/slices/opsHttp";
import type {
  InvoiceDetail,
  InvoiceDocType,
  InvoiceItemInput,
  InvoiceListSummary,
  InvoicePaymentMethod,
  InvoiceSource,
  InvoiceSummary,
} from "@shared/marinaOps";

type ThunkCfg = { rejectValue: string; state: RootState };

export type InvoiceAction = "draft" | "issue" | "send" | "schedule";

export interface InvoiceInput {
  marinaId: number;
  docType: InvoiceDocType;
  source: InvoiceSource;
  userId: number;
  boatId?: number | null;
  bookingId?: number | null;
  requestPublicId?: string | null;
  contractPublicId?: string | null;
  currencyCode?: string;
  issueDate?: string | null;
  dueDate?: string | null;
  scheduledSendOn?: string | null;
  items: InvoiceItemInput[];
  notes?: string;
  internalNotes?: string;
  action: InvoiceAction;
}

export interface InvoicePrefill {
  source: InvoiceSource;
  userId: number | null;
  boatId: number | null;
  bookingId: number | null;
  requestPublicId: string | null;
  contractPublicId: string | null;
  currencyCode: string;
  items: InvoiceItemInput[];
}

interface InvoicingState {
  list: InvoiceSummary[];
  summary: InvoiceListSummary | null;
  listLoading: boolean;
  detail: InvoiceDetail | null;
  detailLoading: boolean;
  saving: boolean;
  error: string | null;
}

const initialState: InvoicingState = {
  list: [],
  summary: null,
  listLoading: false,
  detail: null,
  detailLoading: false,
  saving: false,
  error: null,
};

export const fetchInvoices = createAsyncThunk<
  { invoices: InvoiceSummary[]; summary: InvoiceListSummary },
  { marinaId: number; status?: string; docType?: string; q?: string },
  ThunkCfg
>("invoicing/fetchList", async (params, { getState, rejectWithValue }) => {
  const r = await opsRequest<{ invoices: InvoiceSummary[]; summary: InvoiceListSummary }>(
    getState,
    { url: "/api/host/invoices", params },
    "Could not load invoices",
  );
  return r.ok ? r.data : rejectWithValue(r.error);
});

export const fetchInvoiceDetail = createAsyncThunk<
  InvoiceDetail,
  { marinaId: number; publicId: string },
  ThunkCfg
>("invoicing/fetchDetail", async ({ marinaId, publicId }, { getState, rejectWithValue }) => {
  const r = await opsRequest<{ invoice: InvoiceDetail }>(
    getState,
    { url: `/api/host/invoices/${publicId}`, params: { marinaId } },
    "Could not load document",
  );
  return r.ok ? r.data.invoice : rejectWithValue(r.error);
});

export const fetchInvoicePrefill = createAsyncThunk<
  InvoicePrefill,
  { marinaId: number; source: "booking" | "request" | "contract"; id: string },
  ThunkCfg
>("invoicing/prefill", async (params, { getState, rejectWithValue }) => {
  const r = await opsRequest<{ prefill: InvoicePrefill }>(
    getState,
    { url: "/api/host/invoices/prefill", params },
    "Could not load source",
  );
  return r.ok ? r.data.prefill : rejectWithValue(r.error);
});

export const createInvoice = createAsyncThunk<
  { invoice: InvoiceDetail; emailed: boolean },
  InvoiceInput,
  ThunkCfg
>("invoicing/create", async (body, { getState, rejectWithValue }) => {
  const r = await opsRequest<{ invoice: InvoiceDetail; emailed: boolean }>(
    getState,
    { url: "/api/host/invoices", method: "POST", data: body },
    "Could not create document",
  );
  return r.ok ? r.data : rejectWithValue(r.error);
});

export const updateInvoice = createAsyncThunk<
  InvoiceDetail,
  {
    marinaId: number;
    publicId: string;
    action?: "save" | "issue" | "send" | "schedule" | "unschedule" | "accept" | "void";
    patch?: Partial<Omit<InvoiceInput, "marinaId" | "action">>;
  },
  ThunkCfg
>("invoicing/update", async ({ marinaId, publicId, action, patch }, { getState, rejectWithValue }) => {
  const r = await opsRequest<{ invoice: InvoiceDetail }>(
    getState,
    {
      url: `/api/host/invoices/${publicId}`,
      method: "PATCH",
      data: { marinaId, action, ...(patch || {}) },
    },
    "Could not update document",
  );
  return r.ok ? r.data.invoice : rejectWithValue(r.error);
});

export const deleteInvoice = createAsyncThunk<
  string,
  { marinaId: number; publicId: string },
  ThunkCfg
>("invoicing/delete", async ({ marinaId, publicId }, { getState, rejectWithValue }) => {
  const r = await opsRequest<unknown>(
    getState,
    { url: `/api/host/invoices/${publicId}`, method: "DELETE", params: { marinaId } },
    "Could not delete document",
  );
  return r.ok ? publicId : rejectWithValue(r.error);
});

export const addInvoicePayment = createAsyncThunk<
  InvoiceDetail,
  {
    marinaId: number;
    publicId: string;
    amount: number;
    method: InvoicePaymentMethod;
    reference?: string;
    paidOn?: string;
  },
  ThunkCfg
>("invoicing/addPayment", async ({ publicId, ...body }, { getState, rejectWithValue }) => {
  const r = await opsRequest<{ invoice: InvoiceDetail }>(
    getState,
    { url: `/api/host/invoices/${publicId}/payments`, method: "POST", data: body },
    "Could not record payment",
  );
  return r.ok ? r.data.invoice : rejectWithValue(r.error);
});

export const batchCollectInvoices = createAsyncThunk<
  { batchRef: string; paidCount: number; totalCollected: number; skipped: number },
  {
    marinaId: number;
    publicIds: string[];
    method: InvoicePaymentMethod;
    paidOn?: string;
    reference?: string;
  },
  ThunkCfg
>("invoicing/batchCollect", async (body, { getState, rejectWithValue }) => {
  const r = await opsRequest<{
    batchRef: string;
    paidCount: number;
    totalCollected: number;
    skipped: number;
  }>(
    getState,
    { url: "/api/host/invoices/batch-payments", method: "POST", data: body },
    "Could not collect payments",
  );
  return r.ok ? r.data : rejectWithValue(r.error);
});

const invoicingSlice = createSlice({
  name: "invoicing",
  initialState,
  reducers: {
    clearInvoiceDetail: (state) => {
      state.detail = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchInvoices.pending, (state) => {
        state.listLoading = true;
        state.error = null;
      })
      .addCase(fetchInvoices.fulfilled, (state, action) => {
        state.listLoading = false;
        state.list = action.payload.invoices;
        state.summary = action.payload.summary;
      })
      .addCase(fetchInvoices.rejected, (state, action) => {
        state.listLoading = false;
        state.error = action.payload || "Could not load invoices";
      })
      .addCase(fetchInvoiceDetail.pending, (state) => {
        state.detailLoading = true;
      })
      .addCase(fetchInvoiceDetail.fulfilled, (state, action) => {
        state.detailLoading = false;
        state.detail = action.payload;
      })
      .addCase(fetchInvoiceDetail.rejected, (state, action) => {
        state.detailLoading = false;
        state.error = action.payload || "Could not load document";
      })
      .addCase(deleteInvoice.fulfilled, (state, action) => {
        state.list = state.list.filter((i) => i.publicId !== action.payload);
        if (state.detail?.publicId === action.payload) state.detail = null;
      });
    const upsert = (state: InvoicingState, detail: InvoiceDetail) => {
      state.detail = detail;
      const idx = state.list.findIndex((i) => i.publicId === detail.publicId);
      if (idx >= 0) state.list[idx] = detail;
      else state.list.unshift(detail);
    };
    for (const thunk of [updateInvoice, addInvoicePayment]) {
      builder
        .addCase(thunk.pending, (state) => {
          state.saving = true;
          state.error = null;
        })
        .addCase(thunk.fulfilled, (state, action) => {
          state.saving = false;
          upsert(state, action.payload);
        })
        .addCase(thunk.rejected, (state, action) => {
          state.saving = false;
          state.error = (action.payload as string) || "Could not save document";
        });
    }
    builder
      .addCase(createInvoice.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createInvoice.fulfilled, (state, action) => {
        state.saving = false;
        upsert(state, action.payload.invoice);
      })
      .addCase(createInvoice.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Could not create document";
      })
      .addCase(batchCollectInvoices.pending, (state) => {
        state.saving = true;
      })
      .addCase(batchCollectInvoices.fulfilled, (state) => {
        state.saving = false;
      })
      .addCase(batchCollectInvoices.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Could not collect payments";
      });
  },
});

export const { clearInvoiceDetail } = invoicingSlice.actions;
export default invoicingSlice.reducer;
