import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";
import type { MarinaOnboardingInvite, MarinaOnboardingInviteResponse } from "@shared/api";

/**
 * Onboarding links texted by DockNow's assistant (SMS / phone call / web chat):
 *   /become-a-member?invite=<token>  → prefill the marina sign-up wizard
 *   /discover/<slug>?claim=<token>   → open the claim dialog prefilled
 * The link only prefills; review and the claim email code still apply.
 */
interface MarinaOnboardingInviteState {
  token: string | null;
  invite: MarinaOnboardingInvite | null;
  status: "idle" | "loading" | "ready" | "invalid";
}

const initialState: MarinaOnboardingInviteState = { token: null, invite: null, status: "idle" };

const TOKEN_RE = /^[A-Za-z0-9_-]{24,64}$/;

export const fetchMarinaOnboardingInvite = createAsyncThunk<
  { token: string; invite: MarinaOnboardingInvite },
  string,
  { rejectValue: string }
>("marinaOnboardingInvite/fetch", async (token, { rejectWithValue }) => {
  if (!TOKEN_RE.test(token)) return rejectWithValue("onboarding_invite_not_found");
  try {
    const { data } = await axios.get<MarinaOnboardingInviteResponse>(
      `/api/marina-onboarding-invites/${encodeURIComponent(token)}`,
    );
    return { token, invite: data.data };
  } catch (error) {
    const code = axios.isAxiosError(error) ? (error.response?.data as { code?: string })?.code : null;
    return rejectWithValue(code || "onboarding_invite_not_found");
  }
});

const marinaOnboardingInviteSlice = createSlice({
  name: "marinaOnboardingInvite",
  initialState,
  reducers: {
    clearMarinaOnboardingInvite() {
      return initialState;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMarinaOnboardingInvite.pending, (state, action) => {
        state.token = action.meta.arg;
        state.status = "loading";
      })
      .addCase(fetchMarinaOnboardingInvite.fulfilled, (state, action) => {
        if (state.token !== action.payload.token) return;
        state.invite = action.payload.invite;
        state.status = "ready";
      })
      .addCase(fetchMarinaOnboardingInvite.rejected, (state, action) => {
        if (state.token !== action.meta.arg) return;
        state.invite = null;
        state.status = "invalid";
      });
  },
});

export const { clearMarinaOnboardingInvite } = marinaOnboardingInviteSlice.actions;
export default marinaOnboardingInviteSlice.reducer;
