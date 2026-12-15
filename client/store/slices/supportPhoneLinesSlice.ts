import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";
import type { RootState } from "../index";
import type {
  SupportPhoneLine,
  SupportPhoneLineUpdateRequest,
  SupportPhoneLinesResponse,
} from "@shared/api";

/** DockNow's support phone lines (Twilio numbers the support assistant answers) — platform admins. */

type LinesData = SupportPhoneLinesResponse["data"];
export type PhoneLineError = { code: string | null; message: string; used_by?: string | null };

const auth = (getState: () => unknown) => ({
  headers: { Authorization: `Bearer ${(getState() as RootState).hostAuth.sessionToken}` },
});

const toError = (error: any, fallback: string): PhoneLineError => ({
  code: error?.response?.data?.code ?? null,
  message: error?.response?.data?.message || fallback,
  used_by: error?.response?.data?.used_by ?? null,
});

export const fetchSupportPhoneLines = createAsyncThunk<LinesData, { silent?: boolean } | undefined, { rejectValue: PhoneLineError }>(
  "supportPhoneLines/fetch",
  async (_arg, { getState, rejectWithValue }) => {
    try {
      const { data } = await axios.get<SupportPhoneLinesResponse>("/api/support/admin/phone-lines", auth(getState));
      return data.data;
    } catch (error) {
      return rejectWithValue(toError(error, "Failed to load phone lines"));
    }
  },
);

export const addSupportPhoneLine = createAsyncThunk<
  SupportPhoneLine,
  { twilio_sid: string; label?: string | null; default_locale?: "en" | "es" | null },
  { rejectValue: PhoneLineError }
>("supportPhoneLines/add", async (body, { getState, rejectWithValue }) => {
  try {
    const { data } = await axios.post("/api/support/admin/phone-lines", body, auth(getState));
    return data.data as SupportPhoneLine;
  } catch (error) {
    return rejectWithValue(toError(error, "Failed to add phone line"));
  }
});

export const updateSupportPhoneLine = createAsyncThunk<
  SupportPhoneLine,
  { id: number; changes: SupportPhoneLineUpdateRequest },
  { rejectValue: PhoneLineError }
>("supportPhoneLines/update", async ({ id, changes }, { getState, rejectWithValue }) => {
  try {
    const { data } = await axios.patch(`/api/support/admin/phone-lines/${id}`, changes, auth(getState));
    return data.data as SupportPhoneLine;
  } catch (error) {
    return rejectWithValue(toError(error, "Failed to update phone line"));
  }
});

export const setSupportPhoneLineWebhooks = createAsyncThunk<
  { webhook_status: string; sms_routed_by_service: string | null },
  { id: number; mode: "connect" | "disconnect"; force?: boolean },
  { rejectValue: PhoneLineError }
>("supportPhoneLines/webhooks", async ({ id, mode, force }, { getState, rejectWithValue }) => {
  try {
    const { data } = await axios.post(
      `/api/support/admin/phone-lines/${id}/${mode}`,
      force ? { force: true } : {},
      auth(getState),
    );
    return data.data;
  } catch (error) {
    return rejectWithValue(toError(error, "Twilio didn't accept the change"));
  }
});

interface SupportPhoneLinesState {
  data: LinesData | null;
  loading: boolean;
  error: PhoneLineError | null;
  /** Line id (or "add") currently being saved */
  saving: number | "add" | null;
  /** Newest update request per line: an older response must not undo a newer optimistic change. */
  latestUpdate: Record<number, string>;
}

const initialState: SupportPhoneLinesState = { data: null, loading: false, error: null, saving: null, latestUpdate: {} };

const supportPhoneLinesSlice = createSlice({
  name: "supportPhoneLines",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchSupportPhoneLines.pending, (state, action) => {
        if (!action.meta.arg?.silent) state.loading = true;
        state.error = null;
      })
      .addCase(fetchSupportPhoneLines.fulfilled, (state, action) => {
        state.loading = false;
        state.data = action.payload;
      })
      .addCase(fetchSupportPhoneLines.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? { code: null, message: "Failed to load phone lines" };
      })
      .addCase(addSupportPhoneLine.pending, (state) => {
        state.saving = "add";
      })
      .addCase(updateSupportPhoneLine.pending, (state, action) => {
        state.saving = action.meta.arg.id;
        state.latestUpdate[action.meta.arg.id] = action.meta.requestId;
        // Optimistic: toggles feel instant; a failure refetches.
        const line = state.data?.lines.find((l) => l.id === action.meta.arg.id);
        if (line) {
          const { is_primary, ...rest } = action.meta.arg.changes;
          Object.assign(line, rest);
          if (is_primary && state.data) state.data.lines.forEach((l) => (l.is_primary = l.id === line.id));
        }
      })
      .addCase(updateSupportPhoneLine.fulfilled, (state, action) => {
        if (state.latestUpdate[action.meta.arg.id] !== action.meta.requestId) return;
        delete state.latestUpdate[action.meta.arg.id];
        state.saving = null;
        const line = state.data?.lines.find((l) => l.id === action.payload.id);
        if (line) Object.assign(line, action.payload);
      })
      .addCase(setSupportPhoneLineWebhooks.pending, (state, action) => {
        state.saving = action.meta.arg.id;
      })
      .addMatcher(
        (a) =>
          [addSupportPhoneLine, updateSupportPhoneLine, setSupportPhoneLineWebhooks].some(
            (t) => t.rejected.match(a) || (t !== updateSupportPhoneLine && t.fulfilled.match(a)),
          ),
        (state) => {
          state.saving = null;
        },
      );
  },
});

export default supportPhoneLinesSlice.reducer;
