import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";
import { toApiErrorMessage } from "@/lib/utils";
import type { RootState } from "../index";
import {
  mapHostClientPickerBoats,
  type HostClientDetail,
  type HostClientListItem,
  type HostClientPickerBoat,
  type PaginationInfo,
} from "@shared/api";

export type ClientRelatedKind =
  | "bookings"
  | "boats"
  | "payments"
  | "fmm"
  | "precheckout"
  | "tickets";

interface RelatedState {
  rows: any[];
  pagination: PaginationInfo | null;
  isLoading: boolean;
  page: number;
  sortBy: string;
  sortDir: "ASC" | "DESC";
}

const emptyRelated = (
  sortBy: string,
  sortDir: "ASC" | "DESC" = "DESC",
): RelatedState => ({
  rows: [],
  pagination: null,
  isLoading: false,
  page: 1,
  sortBy,
  sortDir,
});

interface ClientPickerState {
  results: HostClientListItem[];
  resultsLoading: boolean;
  boats: HostClientPickerBoat[];
  boatsLoading: boolean;
  error: string | null;
}

interface AdminClientsState {
  clients: HostClientListItem[];
  pagination: PaginationInfo | null;
  isLoading: boolean;
  creating: boolean;
  saving: boolean;
  error: string | null;
  q: string;
  marinaId: string;
  sortBy: string;
  sortDir: "ASC" | "DESC";
  page: number;
  detail: HostClientDetail | null;
  detailLoading: boolean;
  related: Record<ClientRelatedKind, RelatedState>;
  picker: ClientPickerState;
}

const emptyPicker = (): ClientPickerState => ({
  results: [],
  resultsLoading: false,
  boats: [],
  boatsLoading: false,
  error: null,
});

const initialState: AdminClientsState = {
  clients: [],
  pagination: null,
  isLoading: false,
  creating: false,
  saving: false,
  error: null,
  q: "",
  marinaId: "all",
  sortBy: "full_name",
  sortDir: "ASC",
  page: 1,
  detail: null,
  detailLoading: false,
    related: {
      bookings: emptyRelated("check_in_date"),
      boats: emptyRelated("name", "ASC"),
      payments: emptyRelated("created_at"),
      fmm: emptyRelated("updated_at"),
      precheckout: emptyRelated("created_at"),
      tickets: emptyRelated("created_at"),
    },
  picker: emptyPicker(),
};

const relatedPath: Record<ClientRelatedKind, string> = {
  bookings: "bookings",
  boats: "boats",
  payments: "payments",
  fmm: "fmm",
  precheckout: "pre-checkout",
  tickets: "tickets",
};

export const fetchHostClients = createAsyncThunk(
  "adminClients/fetchHostClients",
  async (_, { getState, rejectWithValue }) => {
    try {
      const state = getState() as RootState;
      const { sessionToken } = state.hostAuth;
      const { q, marinaId, sortBy, sortDir, page } = state.adminClients;
      const { data } = await axios.get("/api/host/clients", {
        params: {
          q: q || undefined,
          marinaId: marinaId === "all" ? undefined : marinaId,
          sortBy,
          sortDir,
          page,
          limit: 20,
        },
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      return {
        clients: (data.clients || []) as HostClientListItem[],
        pagination: data.pagination as PaginationInfo,
      };
    } catch (error: unknown) {
      return rejectWithValue(toApiErrorMessage(error, "Failed to fetch clients"));
    }
  },
);

export const createHostClient = createAsyncThunk(
  "adminClients/createHostClient",
  async (
    payload: {
      marinaId: number;
      guestName: string;
      guestEmail: string;
      guestPhone?: string;
      notes?: string;
    },
    { getState, rejectWithValue },
  ) => {
    try {
      const { sessionToken } = (getState() as RootState).hostAuth;
      const { data } = await axios.post("/api/host/clients", payload, {
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      return data.userId as number;
    } catch (error: unknown) {
      return rejectWithValue(toApiErrorMessage(error, "Failed to create client"));
    }
  },
);

export const fetchHostClient = createAsyncThunk(
  "adminClients/fetchHostClient",
  async (userId: number, { getState, rejectWithValue }) => {
    try {
      const { sessionToken } = (getState() as RootState).hostAuth;
      const { data } = await axios.get(`/api/host/clients/${userId}`, {
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      return data.client as HostClientDetail;
    } catch (error: unknown) {
      return rejectWithValue(toApiErrorMessage(error, "Failed to fetch client"));
    }
  },
);

export const updateHostClient = createAsyncThunk(
  "adminClients/updateHostClient",
  async (
    payload: {
      userId: number;
      guestName?: string;
      guestPhone?: string;
      marinaId?: number;
      notes?: string;
    },
    { getState, rejectWithValue },
  ) => {
    try {
      const { sessionToken } = (getState() as RootState).hostAuth;
      const { userId, ...body } = payload;
      await axios.put(`/api/host/clients/${userId}`, body, {
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      return userId;
    } catch (error: unknown) {
      return rejectWithValue(toApiErrorMessage(error, "Failed to update client"));
    }
  },
);

export const fetchHostClientRelated = createAsyncThunk(
  "adminClients/fetchHostClientRelated",
  async (
    args: { userId: number; kind: ClientRelatedKind },
    { getState, rejectWithValue },
  ) => {
    try {
      const state = getState() as RootState;
      const { sessionToken } = state.hostAuth;
      const related = state.adminClients.related[args.kind];
      const { data } = await axios.get(
        `/api/host/clients/${args.userId}/${relatedPath[args.kind]}`,
        {
          params: {
            page: related.page,
            limit: 20,
            sortBy: related.sortBy || undefined,
            sortDir: related.sortDir,
          },
          headers: { Authorization: `Bearer ${sessionToken}` },
        },
      );
      return {
        kind: args.kind,
        rows: data.rows || [],
        pagination: data.pagination as PaginationInfo,
      };
    } catch (error: unknown) {
      return rejectWithValue(toApiErrorMessage(error, "Failed to fetch client records"));
    }
  },
);

export const searchHostClientsPicker = createAsyncThunk(
  "adminClients/searchHostClientsPicker",
  async (
    args: { q: string; marinaId: number },
    { getState, rejectWithValue },
  ) => {
    try {
      const { sessionToken } = (getState() as RootState).hostAuth;
      const { data } = await axios.get("/api/host/clients", {
        params: {
          q: args.q.trim() || undefined,
          marinaId: args.marinaId,
          sortBy: "full_name",
          sortDir: "ASC",
          page: 1,
          limit: 20,
        },
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      return (data.clients || []) as HostClientListItem[];
    } catch (error: unknown) {
      return rejectWithValue(
        toApiErrorMessage(error, "Failed to search clients"),
      );
    }
  },
);

export const fetchHostClientPickerBoats = createAsyncThunk(
  "adminClients/fetchHostClientPickerBoats",
  async (userId: number, { getState, rejectWithValue }) => {
    try {
      const { sessionToken } = (getState() as RootState).hostAuth;
      const { data } = await axios.get(`/api/host/clients/${userId}/boats`, {
        params: { page: 1, limit: 100, sortBy: "name", sortDir: "ASC" },
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      return mapHostClientPickerBoats(data.rows);
    } catch (error: unknown) {
      return rejectWithValue(
        toApiErrorMessage(error, "Failed to load client boats"),
      );
    }
  },
);

const adminClientsSlice = createSlice({
  name: "adminClients",
  initialState,
  reducers: {
    setClientFilters: (state, action) => {
      Object.assign(state, action.payload);
    },
    setClientSort: (state, action: { payload: string }) => {
      if (state.sortBy === action.payload) {
        state.sortDir = state.sortDir === "ASC" ? "DESC" : "ASC";
      } else {
        state.sortBy = action.payload;
        state.sortDir = "ASC";
      }
      state.page = 1;
    },
    setRelatedPage: (
      state,
      action: { payload: { kind: ClientRelatedKind; page: number } },
    ) => {
      state.related[action.payload.kind].page = action.payload.page;
    },
    setRelatedSort: (
      state,
      action: {
        payload: { kind: ClientRelatedKind; sortBy: string };
      },
    ) => {
      const rel = state.related[action.payload.kind];
      if (rel.sortBy === action.payload.sortBy) {
        rel.sortDir = rel.sortDir === "ASC" ? "DESC" : "ASC";
      } else {
        rel.sortBy = action.payload.sortBy;
        rel.sortDir = "ASC";
      }
      rel.page = 1;
    },
    clearClientDetail: (state) => {
      state.detail = null;
      state.related = {
        bookings: emptyRelated("check_in_date"),
        boats: emptyRelated("name", "ASC"),
        payments: emptyRelated("created_at"),
        fmm: emptyRelated("updated_at"),
        precheckout: emptyRelated("created_at"),
        tickets: emptyRelated("created_at"),
      };
    },
    clearClientPicker: (state) => {
      state.picker = emptyPicker();
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchHostClients.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchHostClients.fulfilled, (state, action) => {
        state.isLoading = false;
        state.clients = action.payload.clients;
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchHostClients.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      .addCase(createHostClient.pending, (state) => {
        state.creating = true;
        state.error = null;
        state.picker.error = null;
      })
      .addCase(createHostClient.fulfilled, (state, action) => {
        state.creating = false;
        const created: HostClientListItem = {
          id: action.payload,
          email: action.meta.arg.guestEmail.trim().toLowerCase(),
          full_name: action.meta.arg.guestName.trim(),
          phone: action.meta.arg.guestPhone?.trim() || null,
          created_at: new Date().toISOString(),
          total_bookings: 0,
          last_check_in: null,
          marina_names: null,
          origin: "directory",
        };
        state.picker.results = [
          created,
          ...state.picker.results.filter((row) => row.id !== created.id),
        ];
      })
      .addCase(createHostClient.rejected, (state, action) => {
        state.creating = false;
        state.error = action.payload as string;
        state.picker.error = action.payload as string;
      })
      .addCase(fetchHostClient.pending, (state) => {
        state.detailLoading = true;
        state.error = null;
      })
      .addCase(fetchHostClient.fulfilled, (state, action) => {
        state.detailLoading = false;
        state.detail = action.payload;
      })
      .addCase(fetchHostClient.rejected, (state, action) => {
        state.detailLoading = false;
        state.error = action.payload as string;
      })
      .addCase(updateHostClient.pending, (state) => {
        state.saving = true;
      })
      .addCase(updateHostClient.fulfilled, (state) => {
        state.saving = false;
      })
      .addCase(updateHostClient.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload as string;
      })
      .addCase(fetchHostClientRelated.pending, (state, action) => {
        state.related[action.meta.arg.kind].isLoading = true;
      })
      .addCase(fetchHostClientRelated.fulfilled, (state, action) => {
        const rel = state.related[action.payload.kind];
        rel.isLoading = false;
        rel.rows = action.payload.rows;
        rel.pagination = action.payload.pagination;
      })
      .addCase(fetchHostClientRelated.rejected, (state, action) => {
        state.related[action.meta.arg.kind].isLoading = false;
        state.error = action.payload as string;
      })
      .addCase(searchHostClientsPicker.pending, (state) => {
        state.picker.resultsLoading = true;
        state.picker.error = null;
      })
      .addCase(searchHostClientsPicker.fulfilled, (state, action) => {
        state.picker.resultsLoading = false;
        state.picker.results = action.payload;
      })
      .addCase(searchHostClientsPicker.rejected, (state, action) => {
        state.picker.resultsLoading = false;
        state.picker.error = action.payload as string;
      })
      .addCase(fetchHostClientPickerBoats.pending, (state) => {
        state.picker.boatsLoading = true;
        state.picker.boats = [];
        state.picker.error = null;
      })
      .addCase(fetchHostClientPickerBoats.fulfilled, (state, action) => {
        state.picker.boatsLoading = false;
        state.picker.boats = action.payload;
      })
      .addCase(fetchHostClientPickerBoats.rejected, (state, action) => {
        state.picker.boatsLoading = false;
        state.picker.boats = [];
        state.picker.error = action.payload as string;
      });
  },
});

export const {
  setClientFilters,
  setClientSort,
  setRelatedPage,
  setRelatedSort,
  clearClientDetail,
  clearClientPicker,
} = adminClientsSlice.actions;
export default adminClientsSlice.reducer;
