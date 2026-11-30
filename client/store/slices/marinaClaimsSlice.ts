import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios, { type AxiosRequestConfig } from "axios";
import type { RootState } from "@/store";
import { toApiErrorMessage } from "@/lib/utils";
import type {
  MarinaClaim,
  MarinaClaimRequestStatus,
  MarinaClaimStartInput,
  MarinaClaimStartResponse,
  MarinaGoLiveChecklist,
} from "@shared/marinaClaims";

/**
 * Marina directory claims:
 *  - public: claim a directory listing (start → email code → verify), "notify me when bookable"
 *  - platform admins: review queue (phone check → approve / reject)
 *  - host: go-live checklist (the marina turns bookable when it's complete)
 */

export type ClaimReviewFilter = MarinaClaimRequestStatus | "all";

interface MarinaClaimsState {
  /** Public claim flow, keyed by marina id. */
  flow: Record<number, { claimId: string | null; step: "details" | "code" | "submitted"; emailDomainMatch: boolean }>;
  submitting: boolean;
  review: {
    claims: MarinaClaim[];
    counts: Partial<Record<MarinaClaimRequestStatus, number>>;
    loading: boolean;
    error: string | null;
    acting: number | null;
  };
  goLive: Record<number, MarinaGoLiveChecklist>;
}

const initialState: MarinaClaimsState = {
  flow: {},
  submitting: false,
  review: { claims: [], counts: {}, loading: false, error: null, acting: null },
  goLive: {},
};

async function call<T>(config: AxiosRequestConfig, fallback: string, token?: string | null): Promise<T> {
  try {
    const { data } = await axios.request<{ success: boolean; data: T }>({
      ...config,
      headers: { ...(config.headers || {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    });
    return data.data;
  } catch (error) {
    throw new Error(toApiErrorMessage(error, fallback));
  }
}
const hostToken = (getState: () => unknown) => (getState() as RootState).hostAuth.sessionToken;
const reject = (e: unknown) => (e instanceof Error ? e.message : String(e));

// ── Public ──────────────────────────────────────────────────────────

export const startMarinaClaim = createAsyncThunk<
  { marinaId: number; data: MarinaClaimStartResponse },
  { marinaId: number } & MarinaClaimStartInput,
  { rejectValue: string }
>("marinaClaims/start", async ({ marinaId, ...body }, { rejectWithValue }) => {
  try {
    const data = await call<MarinaClaimStartResponse>(
      { url: `/api/marinas/${marinaId}/claims`, method: "POST", data: body },
      "Could not start the claim",
    );
    return { marinaId, data };
  } catch (e) {
    return rejectWithValue(reject(e));
  }
});

export const verifyMarinaClaim = createAsyncThunk<
  { marinaId: number; emailDomainMatch: boolean },
  { marinaId: number; claimId: string; code: string },
  { rejectValue: string }
>("marinaClaims/verify", async ({ marinaId, claimId, code }, { rejectWithValue }) => {
  try {
    const data = await call<{ status: string; emailDomainMatch?: boolean }>(
      { url: `/api/marinas/${marinaId}/claims/${claimId}/verify`, method: "POST", data: { code } },
      "Could not verify the code",
    );
    return { marinaId, emailDomainMatch: !!data.emailDomainMatch };
  } catch (e) {
    return rejectWithValue(reject(e));
  }
});

export const resendMarinaClaimCode = createAsyncThunk<void, { marinaId: number; claimId: string }, { rejectValue: string }>(
  "marinaClaims/resend",
  async ({ marinaId, claimId }, { rejectWithValue }) => {
    try {
      await call({ url: `/api/marinas/${marinaId}/claims/${claimId}/resend`, method: "POST" }, "Could not send a new code");
    } catch (e) {
      return rejectWithValue(reject(e));
    }
  },
);

export const watchMarina = createAsyncThunk<{ bookable: boolean }, { marinaId: number; email: string; locale?: string }, { rejectValue: string }>(
  "marinaClaims/watch",
  async ({ marinaId, ...body }, { rejectWithValue }) => {
    try {
      return await call<{ bookable: boolean }>({ url: `/api/marinas/${marinaId}/watchers`, method: "POST", data: body }, "Could not save your email");
    } catch (e) {
      return rejectWithValue(reject(e));
    }
  },
);

// ── Platform review ─────────────────────────────────────────────────

export const fetchMarinaClaims = createAsyncThunk<
  { claims: MarinaClaim[]; counts: Partial<Record<MarinaClaimRequestStatus, number>> },
  { status: ClaimReviewFilter; q?: string; silent?: boolean },
  { rejectValue: string }
>("marinaClaims/list", async ({ status, q }, { getState, rejectWithValue }) => {
  try {
    return await call(
      { url: "/api/platform/marina-claims", params: { status, q: q || undefined } },
      "Could not load claims",
      hostToken(getState),
    );
  } catch (e) {
    return rejectWithValue(reject(e));
  }
});

type ReviewAction = { claimId: number; action: "phone-check" | "approve" | "reject"; confirmed?: boolean; note?: string };

export const reviewMarinaClaim = createAsyncThunk<MarinaClaim, ReviewAction, { rejectValue: string }>(
  "marinaClaims/review",
  async ({ claimId, action, ...body }, { getState, rejectWithValue }) => {
    try {
      return await call<MarinaClaim>(
        { url: `/api/platform/marina-claims/${claimId}/${action}`, method: "POST", data: body },
        "Could not update the claim",
        hostToken(getState),
      );
    } catch (e) {
      return rejectWithValue(reject(e));
    }
  },
);

// ── Host ────────────────────────────────────────────────────────────

export const fetchGoLiveChecklist = createAsyncThunk<MarinaGoLiveChecklist, { marinaId: number }, { rejectValue: string }>(
  "marinaClaims/goLive",
  async ({ marinaId }, { getState, rejectWithValue }) => {
    try {
      return await call<MarinaGoLiveChecklist>({ url: `/api/host/marinas/${marinaId}/go-live` }, "Could not load the checklist", hostToken(getState));
    } catch (e) {
      return rejectWithValue(reject(e));
    }
  },
);

const marinaClaimsSlice = createSlice({
  name: "marinaClaims",
  initialState,
  reducers: {
    resetClaimFlow(state, action: { payload: { marinaId: number } }) {
      delete state.flow[action.payload.marinaId];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(startMarinaClaim.pending, (state) => {
        state.submitting = true;
      })
      .addCase(startMarinaClaim.fulfilled, (state, { payload }) => {
        state.submitting = false;
        state.flow[payload.marinaId] = { claimId: payload.data.claimId, step: "code", emailDomainMatch: false };
      })
      .addCase(startMarinaClaim.rejected, (state) => {
        state.submitting = false;
      })
      .addCase(verifyMarinaClaim.pending, (state) => {
        state.submitting = true;
      })
      .addCase(verifyMarinaClaim.fulfilled, (state, { payload }) => {
        state.submitting = false;
        const f = state.flow[payload.marinaId];
        if (f) Object.assign(f, { step: "submitted", emailDomainMatch: payload.emailDomainMatch });
      })
      .addCase(verifyMarinaClaim.rejected, (state) => {
        state.submitting = false;
      })
      .addCase(watchMarina.pending, (state) => {
        state.submitting = true;
      })
      .addCase(watchMarina.fulfilled, (state) => {
        state.submitting = false;
      })
      .addCase(watchMarina.rejected, (state) => {
        state.submitting = false;
      })
      .addCase(fetchMarinaClaims.pending, (state, action) => {
        if (!action.meta.arg.silent) state.review.loading = true;
        state.review.error = null;
      })
      .addCase(fetchMarinaClaims.fulfilled, (state, { payload }) => {
        state.review.loading = false;
        state.review.claims = payload.claims;
        state.review.counts = payload.counts;
      })
      .addCase(fetchMarinaClaims.rejected, (state, action) => {
        state.review.loading = false;
        state.review.error = action.payload || "Error";
      })
      .addCase(reviewMarinaClaim.pending, (state, action) => {
        state.review.acting = action.meta.arg.claimId;
      })
      .addCase(reviewMarinaClaim.fulfilled, (state, { payload }) => {
        state.review.acting = null;
        const i = state.review.claims.findIndex((c) => c.id === payload.id);
        if (i >= 0) state.review.claims[i] = payload;
      })
      .addCase(reviewMarinaClaim.rejected, (state) => {
        state.review.acting = null;
      })
      .addCase(fetchGoLiveChecklist.fulfilled, (state, { payload }) => {
        state.goLive[payload.marinaId] = payload;
      });
  },
});

export const { resetClaimFlow } = marinaClaimsSlice.actions;
export default marinaClaimsSlice.reducer;
