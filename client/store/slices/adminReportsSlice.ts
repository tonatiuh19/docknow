import { createAsyncThunk, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import axios from "axios";
import { toApiErrorMessage } from "@/lib/utils";
import type { RootState } from "../index";
import type { PaginationInfo } from "@shared/api";
import {
  HOST_REPORT_CATALOG,
  REPORT_EXPORT_MAX_ROWS,
  REPORT_PREVIEW_DEFAULT_LIMIT,
  filterCompleteHostReportRules,
  type HostReportCatalogItem,
  type HostReportCombinator,
  type HostReportExportResponse,
  type HostReportFieldType,
  type HostReportId,
  type HostReportQueryRequest,
  type HostReportQueryResponse,
  type HostReportQueryRule,
} from "@shared/reports";
import { downloadTextFile } from "@shared/bulkImport";

type AdminReportCatalogItem = {
  id: HostReportId;
  labelKey: string;
  descriptionKey: string;
  availability: "ready" | "coming_soon";
  icon: string;
  columns: Array<{
    key: string;
    labelKey: string;
    type: HostReportFieldType;
    filterable?: boolean;
    sortable?: boolean;
    enumValues?: string[];
  }>;
  quickFilters: Array<"startDate" | "endDate" | "status" | "q">;
  defaultSortBy: string;
  defaultSortDir: "ASC" | "DESC";
  statusEnumValues?: string[];
};

function toMutableCatalog(
  items: readonly HostReportCatalogItem[],
): AdminReportCatalogItem[] {
  return items.map((r) => ({
    id: r.id,
    labelKey: r.labelKey,
    descriptionKey: r.descriptionKey,
    availability: r.availability,
    icon: r.icon,
    columns: r.columns.map((c) => ({
      key: c.key,
      labelKey: c.labelKey,
      type: c.type,
      filterable: c.filterable,
      sortable: c.sortable,
      enumValues: c.enumValues ? [...c.enumValues] : undefined,
    })),
    quickFilters: [...r.quickFilters],
    defaultSortBy: r.defaultSortBy,
    defaultSortDir: r.defaultSortDir,
    statusEnumValues: r.statusEnumValues
      ? [...r.statusEnumValues]
      : undefined,
  }));
}

interface AdminReportsState {
  catalog: AdminReportCatalogItem[];
  exportMaxRows: number;
  catalogLoading: boolean;
  reportId: HostReportId;
  startDate: string;
  endDate: string;
  status: string;
  q: string;
  combinator: HostReportCombinator;
  rules: HostReportQueryRule[];
  sortBy: string;
  sortDir: "ASC" | "DESC";
  page: number;
  limit: number;
  rows: Record<string, unknown>[];
  pagination: PaginationInfo | null;
  isLoading: boolean;
  isExporting: boolean;
  error: string | null;
  showQueryBuilder: boolean;
}

function defaultReport(): HostReportCatalogItem {
  return HOST_REPORT_CATALOG[0];
}

const initialReport = defaultReport();

const initialState: AdminReportsState = {
  catalog: toMutableCatalog(HOST_REPORT_CATALOG),
  exportMaxRows: REPORT_EXPORT_MAX_ROWS,
  catalogLoading: false,
  reportId: initialReport.id,
  startDate: "",
  endDate: "",
  status: "",
  q: "",
  combinator: "and",
  rules: [],
  sortBy: initialReport.defaultSortBy,
  sortDir: initialReport.defaultSortDir,
  page: 1,
  limit: REPORT_PREVIEW_DEFAULT_LIMIT,
  rows: [],
  pagination: null,
  isLoading: false,
  isExporting: false,
  error: null,
  showQueryBuilder: false,
};

function buildQueryBody(state: AdminReportsState, marinaId: number): HostReportQueryRequest {
  return {
    marinaId,
    page: state.page,
    limit: state.limit,
    sortBy: state.sortBy,
    sortDir: state.sortDir,
    startDate: state.startDate || null,
    endDate: state.endDate || null,
    status: state.status || null,
    q: state.q || null,
    combinator: state.combinator,
    rules: filterCompleteHostReportRules(state.rules),
  };
}

export const fetchHostReportCatalog = createAsyncThunk(
  "adminReports/fetchCatalog",
  async (_, { getState, rejectWithValue }) => {
    try {
      const { sessionToken } = (getState() as RootState).hostAuth;
      const { data } = await axios.get("/api/host/reports", {
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      return data as {
        success: boolean;
        reports: HostReportCatalogItem[];
        exportMaxRows: number;
      };
    } catch (err) {
      return rejectWithValue(toApiErrorMessage(err, "Failed to load report catalog"));
    }
  },
);

export const fetchHostReportQuery = createAsyncThunk(
  "adminReports/fetchQuery",
  async (_, { getState, rejectWithValue, signal }) => {
    try {
      const state = getState() as RootState;
      const { sessionToken } = state.hostAuth;
      const marinaId = state.hostPortal.selectedMarinaId;
      if (!marinaId) {
        return rejectWithValue("Select a marina to run reports");
      }
      const reportId = state.adminReports.reportId;
      const body = buildQueryBody(state.adminReports, marinaId);
      const { data } = await axios.post<HostReportQueryResponse>(
        `/api/host/reports/${reportId}/query`,
        body,
        {
          headers: { Authorization: `Bearer ${sessionToken}` },
          signal,
        },
      );
      if (!data.success) {
        return rejectWithValue(data.error || "Failed to query report");
      }
      return {
        ...data,
        _request: { marinaId, reportId },
      };
    } catch (err) {
      if (axios.isCancel(err) || (err as { code?: string })?.code === "ERR_CANCELED") {
        return rejectWithValue(undefined);
      }
      return rejectWithValue(toApiErrorMessage(err, "Failed to query report"));
    }
  },
);

export const exportHostReportCsv = createAsyncThunk(
  "adminReports/exportCsv",
  async (_, { getState, rejectWithValue }) => {
    try {
      const state = getState() as RootState;
      const { sessionToken } = state.hostAuth;
      const marinaId = state.hostPortal.selectedMarinaId;
      if (!marinaId) {
        return rejectWithValue("Select a marina to export reports");
      }
      const body = buildQueryBody(state.adminReports, marinaId);
      const reportId = state.adminReports.reportId;
      const { data } = await axios.post<HostReportExportResponse>(
        `/api/host/reports/${reportId}/export`,
        body,
        { headers: { Authorization: `Bearer ${sessionToken}` } },
      );
      if (!data.success || !data.csv) {
        return rejectWithValue(data.error || "Failed to export report");
      }
      downloadTextFile(data.filename || `docknow-${reportId}.csv`, data.csv);
      return data;
    } catch (err) {
      return rejectWithValue(toApiErrorMessage(err, "Failed to export report"));
    }
  },
);

const adminReportsSlice = createSlice({
  name: "adminReports",
  initialState,
  reducers: {
    setReportId(state, action: PayloadAction<HostReportId>) {
      const next =
        state.catalog.find((r) => r.id === action.payload) ||
        HOST_REPORT_CATALOG.find((r) => r.id === action.payload);
      state.reportId = action.payload;
      state.page = 1;
      state.rows = [];
      state.pagination = null;
      state.error = null;
      state.status = "";
      state.q = "";
      state.rules = [];
      if (next) {
        state.sortBy = next.defaultSortBy;
        state.sortDir = next.defaultSortDir;
      }
    },
    setReportQuickFilters(
      state,
      action: PayloadAction<{
        startDate?: string;
        endDate?: string;
        status?: string;
        q?: string;
      }>,
    ) {
      const p = action.payload;
      if (p.startDate !== undefined) state.startDate = p.startDate;
      if (p.endDate !== undefined) state.endDate = p.endDate;
      if (p.status !== undefined) state.status = p.status;
      if (p.q !== undefined) state.q = p.q;
      state.page = 1;
    },
    setReportCombinator(state, action: PayloadAction<HostReportCombinator>) {
      state.combinator = action.payload;
      state.page = 1;
    },
    setReportRules(state, action: PayloadAction<HostReportQueryRule[]>) {
      state.rules = action.payload;
      state.page = 1;
    },
    addReportRule(state, action: PayloadAction<HostReportQueryRule>) {
      state.rules.push(action.payload);
      state.page = 1;
    },
    updateReportRule(
      state,
      action: PayloadAction<{ index: number; rule: HostReportQueryRule }>,
    ) {
      const { index, rule } = action.payload;
      if (index >= 0 && index < state.rules.length) {
        state.rules[index] = rule;
        state.page = 1;
      }
    },
    removeReportRule(state, action: PayloadAction<number>) {
      state.rules.splice(action.payload, 1);
      state.page = 1;
    },
    setReportSort(
      state,
      action: PayloadAction<{ sortBy: string; sortDir?: "ASC" | "DESC" }>,
    ) {
      const { sortBy, sortDir } = action.payload;
      if (state.sortBy === sortBy && !sortDir) {
        state.sortDir = state.sortDir === "ASC" ? "DESC" : "ASC";
      } else {
        state.sortBy = sortBy;
        state.sortDir = sortDir || "ASC";
      }
      state.page = 1;
    },
    setReportPage(state, action: PayloadAction<number>) {
      state.page = Math.max(1, action.payload);
    },
    setShowQueryBuilder(state, action: PayloadAction<boolean>) {
      state.showQueryBuilder = action.payload;
    },
    clearReportError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchHostReportCatalog.pending, (state) => {
        state.catalogLoading = true;
      })
      .addCase(fetchHostReportCatalog.fulfilled, (state, action) => {
        state.catalogLoading = false;
        if (action.payload.reports?.length) {
          state.catalog = toMutableCatalog(action.payload.reports);
        }
        if (action.payload.exportMaxRows) {
          state.exportMaxRows = action.payload.exportMaxRows;
        }
      })
      .addCase(fetchHostReportCatalog.rejected, (state) => {
        state.catalogLoading = false;
      })
      .addCase(fetchHostReportQuery.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchHostReportQuery.fulfilled, (state, action) => {
        const snap = action.payload._request;
        // Drop stale responses after marina/report switches.
        if (
          snap &&
          (snap.reportId !== state.reportId)
        ) {
          return;
        }
        state.isLoading = false;
        state.rows = action.payload.rows || [];
        state.pagination = action.payload.pagination || null;
      })
      .addCase(fetchHostReportQuery.rejected, (state, action) => {
        if (action.meta.aborted || action.payload === undefined) return;
        state.isLoading = false;
        state.error = String(action.payload || action.error.message || "Error");
      })
      .addCase(exportHostReportCsv.pending, (state) => {
        state.isExporting = true;
        state.error = null;
      })
      .addCase(exportHostReportCsv.fulfilled, (state) => {
        state.isExporting = false;
      })
      .addCase(exportHostReportCsv.rejected, (state, action) => {
        state.isExporting = false;
        state.error = String(action.payload || action.error.message || "Export failed");
      });
  },
});

export const {
  setReportId,
  setReportQuickFilters,
  setReportCombinator,
  setReportRules,
  addReportRule,
  updateReportRule,
  removeReportRule,
  setReportSort,
  setReportPage,
  setShowQueryBuilder,
  clearReportError,
} = adminReportsSlice.actions;

export default adminReportsSlice.reducer;
