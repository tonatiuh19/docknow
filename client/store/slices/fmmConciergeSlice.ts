import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import axios from "axios";
import { uploadCdnImages, uploadCdnPdf } from "@/lib/cdnUpload";
import type {
  FmmConciergeSession,
  FmmCrewMember,
  FmmEntryMode,
  FmmOcrResponse,
  FmmTravelPurpose,
  InmPortEntry,
} from "@shared/fmm";

const apiBaseURL =
  typeof import.meta !== "undefined" && import.meta.env?.VITE_API_URL
    ? import.meta.env.VITE_API_URL
    : "";

interface FmmConciergeState {
  ports: InmPortEntry[];
  session: FmmConciergeSession | null;
  wizardStep: number;
  loading: boolean;
  saving: boolean;
  generatingManifest: boolean;
  generatingPdf: boolean;
  parsingOcr: boolean;
  ocrResult: FmmOcrResponse | null;
  error: string | null;
  manifestFilename: string | null;
  pdfFilename: string | null;
}

const initialState: FmmConciergeState = {
  ports: [],
  session: null,
  wizardStep: 0,
  loading: false,
  saving: false,
  generatingManifest: false,
  generatingPdf: false,
  parsingOcr: false,
  ocrResult: null,
  error: null,
  manifestFilename: null,
  pdfFilename: null,
};

function authHeaders() {
  const token = localStorage.getItem("authToken");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export const fetchFmmPorts = createAsyncThunk(
  "fmmConcierge/fetchPorts",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axios.get(`${apiBaseURL}/api/fmm/ports`);
      return (data.ports || []) as InmPortEntry[];
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to load INM ports",
      );
    }
  },
);

export const fetchFmmSession = createAsyncThunk(
  "fmmConcierge/fetchSession",
  async (
    params: { marinaId: number; bookingId?: number },
    { rejectWithValue },
  ) => {
    try {
      const { data } = await axios.get(
        `${apiBaseURL}/api/fmm/concierge/session`,
        {
          params,
          headers: authHeaders(),
        },
      );
      return (data.session || null) as FmmConciergeSession | null;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to load FMM session",
      );
    }
  },
);

export const saveFmmSession = createAsyncThunk(
  "fmmConcierge/saveSession",
  async (
    payload: {
      session_id?: number;
      marina_id: number;
      booking_id?: number;
      vessel_name?: string;
      vessel_registration?: string;
      arrival_date?: string;
      port_of_entry_code?: string;
      destination_city?: string;
      destination_state?: string;
      stay_address?: string;
      travel_purpose?: FmmTravelPurpose;
      entry_mode?: FmmEntryMode;
      concierge_tier?: "self_serve" | "smart_verify" | "agent";
      attestation_accepted?: boolean;
      status?: string;
      crew?: FmmCrewMember[];
      banjercito_receipt_url?: string;
      inm_authorization_url?: string;
      fmm_document_url?: string;
    },
    { rejectWithValue },
  ) => {
    try {
      const { data } = await axios.put(
        `${apiBaseURL}/api/fmm/concierge/session`,
        payload,
        { headers: authHeaders() },
      );
      return data.session as FmmConciergeSession;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to save FMM session",
      );
    }
  },
);

export const parseFmmDocument = createAsyncThunk(
  "fmmConcierge/parseDocument",
  async (
    payload: { file_url?: string; content_base64?: string; mime_type?: string },
    { rejectWithValue },
  ) => {
    try {
      const { data } = await axios.post(
        `${apiBaseURL}/api/fmm/concierge/ocr`,
        payload,
        { headers: authHeaders() },
      );
      return data as FmmOcrResponse;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to parse document",
      );
    }
  },
);

export const uploadFmmScanFile = createAsyncThunk(
  "fmmConcierge/uploadScanFile",
  async (file: File, { rejectWithValue }) => {
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "pdf";
      const entityId = `fmm_scan_${Date.now()}`;
      const uploaded = ["jpg", "jpeg", "png", "gif", "webp"].includes(ext)
        ? (await uploadCdnImages({ entityId, mainImage: file })).mainImage
        : await uploadCdnPdf(file, entityId);
      if (!uploaded?.url) throw new Error("No file URL returned");
      return {
        fileUrl: uploaded.url,
        mimeType:
          ext === "pdf" ? "application/pdf" : `image/${ext === "jpg" ? "jpeg" : ext}`,
      };
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to upload scan");
    }
  },
);

export const generateFmmManifest = createAsyncThunk(
  "fmmConcierge/generateManifest",
  async (sessionId: number, { rejectWithValue }) => {
    try {
      const { data } = await axios.post(
        `${apiBaseURL}/api/fmm/concierge/manifest`,
        { session_id: sessionId },
        { headers: authHeaders() },
      );
      return {
        filename: data.filename as string,
        contentBase64: data.contentBase64 as string,
        inm_port_email: data.inm_port_email as string,
      };
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to generate manifest",
      );
    }
  },
);

export const generateFmmPdf = createAsyncThunk(
  "fmmConcierge/generatePdf",
  async (sessionId: number, { rejectWithValue }) => {
    try {
      const { data } = await axios.post(
        `${apiBaseURL}/api/fmm/concierge/fmm-pdf`,
        { session_id: sessionId },
        { headers: authHeaders() },
      );
      return {
        filename: data.filename as string,
        contentBase64: data.contentBase64 as string,
        crew_count: data.crew_count as number,
      };
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to generate FMM PDF",
      );
    }
  },
);

const fmmConciergeSlice = createSlice({
  name: "fmmConcierge",
  initialState,
  reducers: {
    setWizardStep(state, action: PayloadAction<number>) {
      state.wizardStep = action.payload;
    },
    clearOcrResult(state) {
      state.ocrResult = null;
    },
    resetFmmConcierge(state) {
      Object.assign(state, initialState);
    },
    clearFmmError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchFmmPorts.fulfilled, (state, action) => {
        state.ports = action.payload;
      })
      .addCase(fetchFmmSession.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchFmmSession.fulfilled, (state, action) => {
        state.loading = false;
        state.session = action.payload;
        if (action.payload?.status === "manifest_ready") {
          state.wizardStep = 4;
        }
      })
      .addCase(fetchFmmSession.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(saveFmmSession.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(saveFmmSession.fulfilled, (state, action) => {
        state.saving = false;
        state.session = action.payload;
      })
      .addCase(saveFmmSession.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload as string;
      })
      .addCase(parseFmmDocument.pending, (state) => {
        state.parsingOcr = true;
        state.error = null;
      })
      .addCase(parseFmmDocument.fulfilled, (state, action) => {
        state.parsingOcr = false;
        state.ocrResult = action.payload;
      })
      .addCase(parseFmmDocument.rejected, (state, action) => {
        state.parsingOcr = false;
        state.error = action.payload as string;
      })
      .addCase(generateFmmManifest.pending, (state) => {
        state.generatingManifest = true;
        state.error = null;
      })
      .addCase(generateFmmManifest.fulfilled, (state, action) => {
        state.generatingManifest = false;
        state.manifestFilename = action.payload.filename;
        if (state.session) {
          state.session.status = "manifest_ready";
        }
      })
      .addCase(generateFmmManifest.rejected, (state, action) => {
        state.generatingManifest = false;
        state.error = action.payload as string;
      })
      .addCase(generateFmmPdf.pending, (state) => {
        state.generatingPdf = true;
        state.error = null;
      })
      .addCase(generateFmmPdf.fulfilled, (state, action) => {
        state.generatingPdf = false;
        state.pdfFilename = action.payload.filename;
        if (state.session) {
          state.session.status = "fmm_ready";
        }
      })
      .addCase(generateFmmPdf.rejected, (state, action) => {
        state.generatingPdf = false;
        state.error = action.payload as string;
      });
  },
});

export const {
  setWizardStep,
  clearOcrResult,
  resetFmmConcierge,
  clearFmmError,
} = fmmConciergeSlice.actions;

export default fmmConciergeSlice.reducer;
