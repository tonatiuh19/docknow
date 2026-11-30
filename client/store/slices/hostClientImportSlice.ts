import { createAsyncThunk, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import axios from "axios";
import { toApiErrorMessage } from "@/lib/utils";
import type { RootState } from "../index";
import type {
  HostClientImportCommitResponse,
  HostClientImportPreviewRow,
  HostClientImportValidateResponse,
} from "@shared/api";
import type { BulkImportTableFilter } from "@shared/bulkImport";

export interface HostClientImportPreviewState {
  jobId: number | null;
  fileName: string | null;
  rowCount: number;
  willCreateCount: number;
  skippedCount: number;
  errorCount: number;
  previewRows: HostClientImportPreviewRow[];
  expiresAt: string | null;
}

interface HostClientImportState {
  wizardOpen: boolean;
  wizardStep: 0 | 1 | 2 | 3 | 4;
  marinaId: string;
  preview: HostClientImportPreviewState | null;
  commitResult: HostClientImportCommitResponse | null;
  sendWelcomeEmails: boolean;
  validating: boolean;
  committing: boolean;
  downloadingTemplate: boolean;
  error: string | null;
  tableFilter: BulkImportTableFilter;
  searchQuery: string;
}

const initialState: HostClientImportState = {
  wizardOpen: false,
  wizardStep: 0,
  marinaId: "",
  preview: null,
  commitResult: null,
  sendWelcomeEmails: false,
  validating: false,
  committing: false,
  downloadingTemplate: false,
  error: null,
  tableFilter: "all",
  searchQuery: "",
};

export const downloadHostClientImportTemplate = createAsyncThunk(
  "hostClientImport/downloadTemplate",
  async (_, { getState, rejectWithValue }) => {
    try {
      const { sessionToken } = (getState() as RootState).hostAuth;
      const response = await axios.get("/api/host/clients/import/template.csv", {
        responseType: "blob",
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const url = URL.createObjectURL(response.data as Blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "docknow-clients-template.csv";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error: unknown) {
      return rejectWithValue(
        toApiErrorMessage(error, "Failed to download template"),
      );
    }
  },
);

export const validateHostClientImport = createAsyncThunk(
  "hostClientImport/validate",
  async (
    { file, marinaId }: { file: File; marinaId: number },
    { getState, rejectWithValue },
  ) => {
    try {
      const { sessionToken } = (getState() as RootState).hostAuth;
      const csv = await file.text();
      const { data } = await axios.post<HostClientImportValidateResponse>(
        "/api/host/clients/import/validate",
        { csv, fileName: file.name, marinaId },
        { headers: { Authorization: `Bearer ${sessionToken}` } },
      );
      if (!data.success) {
        return rejectWithValue(data.error || "Validation failed");
      }
      return { data, fileName: file.name };
    } catch (error: unknown) {
      return rejectWithValue(toApiErrorMessage(error, "Validation failed"));
    }
  },
);

export const commitHostClientImport = createAsyncThunk(
  "hostClientImport/commit",
  async (
    { jobId, sendWelcomeEmails }: { jobId: number; sendWelcomeEmails: boolean },
    { getState, rejectWithValue },
  ) => {
    try {
      const { sessionToken } = (getState() as RootState).hostAuth;
      const { data } = await axios.post<HostClientImportCommitResponse>(
        `/api/host/clients/import/${jobId}/commit`,
        { send_welcome_emails: sendWelcomeEmails },
        { headers: { Authorization: `Bearer ${sessionToken}` } },
      );
      if (!data.success) {
        return rejectWithValue(data.error || "Import failed");
      }
      return data;
    } catch (error: unknown) {
      return rejectWithValue(toApiErrorMessage(error, "Import failed"));
    }
  },
);

const hostClientImportSlice = createSlice({
  name: "hostClientImport",
  initialState,
  reducers: {
    openHostClientImportWizard(state) {
      state.wizardOpen = true;
      state.wizardStep = 0;
      state.preview = null;
      state.commitResult = null;
      state.error = null;
      state.tableFilter = "all";
      state.searchQuery = "";
      state.sendWelcomeEmails = false;
    },
    closeHostClientImportWizard(state) {
      state.wizardOpen = false;
    },
    setHostClientImportMarinaId(state, action: PayloadAction<string>) {
      state.marinaId = action.payload;
    },
    setHostClientImportStep(
      state,
      action: PayloadAction<0 | 1 | 2 | 3 | 4>,
    ) {
      state.wizardStep = action.payload;
    },
    setHostClientImportTableFilter(
      state,
      action: PayloadAction<BulkImportTableFilter>,
    ) {
      state.tableFilter = action.payload;
    },
    setHostClientImportSearchQuery(state, action: PayloadAction<string>) {
      state.searchQuery = action.payload;
    },
    setHostClientImportSendWelcome(state, action: PayloadAction<boolean>) {
      state.sendWelcomeEmails = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(downloadHostClientImportTemplate.pending, (state) => {
        state.downloadingTemplate = true;
        state.error = null;
      })
      .addCase(downloadHostClientImportTemplate.fulfilled, (state) => {
        state.downloadingTemplate = false;
      })
      .addCase(downloadHostClientImportTemplate.rejected, (state, action) => {
        state.downloadingTemplate = false;
        state.error = (action.payload as string) || "Failed to download template";
      })
      .addCase(validateHostClientImport.pending, (state) => {
        state.validating = true;
        state.error = null;
        state.commitResult = null;
      })
      .addCase(validateHostClientImport.fulfilled, (state, action) => {
        state.validating = false;
        const data = action.payload.data;
        state.preview = {
          jobId: data.job_id ?? null,
          fileName: action.payload.fileName,
          rowCount: data.row_count ?? 0,
          willCreateCount: data.will_create_count ?? 0,
          skippedCount: data.skipped_count ?? 0,
          errorCount: data.error_count ?? 0,
          previewRows: data.preview_rows || [],
          expiresAt: data.expires_at || null,
        };
        state.wizardStep = 2;
      })
      .addCase(validateHostClientImport.rejected, (state, action) => {
        state.validating = false;
        state.error = (action.payload as string) || "Validation failed";
      })
      .addCase(commitHostClientImport.pending, (state) => {
        state.committing = true;
        state.error = null;
      })
      .addCase(commitHostClientImport.fulfilled, (state, action) => {
        state.committing = false;
        state.commitResult = action.payload;
        state.wizardStep = 4;
      })
      .addCase(commitHostClientImport.rejected, (state, action) => {
        state.committing = false;
        state.error = (action.payload as string) || "Import failed";
      });
  },
});

export const {
  openHostClientImportWizard,
  closeHostClientImportWizard,
  setHostClientImportMarinaId,
  setHostClientImportStep,
  setHostClientImportTableFilter,
  setHostClientImportSearchQuery,
  setHostClientImportSendWelcome,
} = hostClientImportSlice.actions;
export default hostClientImportSlice.reducer;
