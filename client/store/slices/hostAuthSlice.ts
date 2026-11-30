import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";
import { toApiErrorMessage } from "@/lib/utils";
import i18n from "@/i18n";
import {
  type AppLocale,
  normalizeAppLocale,
  resolveGuestAppLocale,
  writeStoredHostLocale,
} from "@/i18n/localeStorage";

interface Host {
  id: number;
  email: string;
  full_name: string;
  company_name?: string;
  profile_image_url?: string;
  preferred_locale?: string | null;
  /** DockNow staff: can open every marina's conversations (replies show as "DockNow Chat"). */
  is_platform_admin?: number | boolean;
}

interface HostAuthState {
  host: Host | null;
  isAuthenticated: boolean;
  sessionToken: string | null;
  isLoading: boolean;
  error: string | null;
}

const initialState: HostAuthState = {
  host: null,
  isAuthenticated: false,
  sessionToken:
    typeof window !== "undefined"
      ? localStorage.getItem("host_session_token")
      : null,
  isLoading: false,
  error: null,
};

function syncHostLocale(preferredLocale?: string | null) {
  const locale = normalizeAppLocale(preferredLocale);
  i18n.changeLanguage(locale);
  writeStoredHostLocale(locale);
}

// Send verification code to host email
export const sendHostCode = createAsyncThunk(
  "hostAuth/sendCode",
  async (email: string, { rejectWithValue }) => {
    try {
      const { data } = await axios.post("/api/host/send-code", { email });
      return data;
    } catch (error: unknown) {
      return rejectWithValue(
        toApiErrorMessage(error, "Failed to send verification code"),
      );
    }
  },
);

// Verify code and login host
export const verifyHostCode = createAsyncThunk(
  "hostAuth/verifyCode",
  async (
    { email, code }: { email: string; code: string },
    { rejectWithValue },
  ) => {
    try {
      const { data } = await axios.post("/api/host/verify-code", {
        email,
        code,
      });

      if (data.token) {
        localStorage.setItem("host_session_token", data.token);
      }

      return data;
    } catch (error: unknown) {
      return rejectWithValue(
        toApiErrorMessage(error, "Failed to verify code"),
      );
    }
  },
);

// Check host authentication status
export const checkHostAuth = createAsyncThunk(
  "hostAuth/checkAuth",
  async (_, { getState, rejectWithValue }) => {
    try {
      const { hostAuth } = getState() as { hostAuth: HostAuthState };
      const token = hostAuth.sessionToken;

      if (!token) {
        return rejectWithValue(null);
      }

      const { data } = await axios.get("/api/host/me", {
        headers: { Authorization: `Bearer ${token}` },
      });

      return data;
    } catch (error: any) {
      localStorage.removeItem("host_session_token");
      return rejectWithValue(
        error.response?.data?.error || "Authentication failed",
      );
    }
  },
);

export const updateHostLocale = createAsyncThunk(
  "hostAuth/updateLocale",
  async (locale: AppLocale, { getState, rejectWithValue }) => {
    try {
      const { hostAuth } = getState() as { hostAuth: HostAuthState };
      const token = hostAuth.sessionToken;

      if (!token) {
        return rejectWithValue("Not authenticated");
      }

      const { data } = await axios.patch(
        "/api/host/me/locale",
        { locale },
        { headers: { Authorization: `Bearer ${token}` } },
      );

      return data;
    } catch (error: unknown) {
      return rejectWithValue(
        toApiErrorMessage(error, "Failed to update locale"),
      );
    }
  },
);

// Logout host
export const logoutHost = createAsyncThunk("hostAuth/logout", async () => {
  localStorage.removeItem("host_session_token");
  return null;
});

const hostAuthSlice = createSlice({
  name: "hostAuth",
  initialState,
  reducers: {
    clearHostError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Send host code
      .addCase(sendHostCode.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(sendHostCode.fulfilled, (state) => {
        state.isLoading = false;
        state.error = null;
      })
      .addCase(sendHostCode.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Verify host code
      .addCase(verifyHostCode.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(verifyHostCode.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isAuthenticated = true;
        state.host = action.payload.host;
        state.sessionToken = action.payload.token;
        state.error = null;
        syncHostLocale(action.payload.host?.preferred_locale);
      })
      .addCase(verifyHostCode.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Check host auth
      .addCase(checkHostAuth.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(checkHostAuth.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isAuthenticated = true;
        state.host = action.payload.host;
        state.error = null;
        syncHostLocale(action.payload.host?.preferred_locale);
      })
      .addCase(checkHostAuth.rejected, (state, action) => {
        state.isLoading = false;
        state.isAuthenticated = false;
        state.host = null;
        state.sessionToken = null;
        state.error = action.payload ? (action.payload as string) : null;
      })
      // Update host locale
      .addCase(updateHostLocale.fulfilled, (state, action) => {
        if (state.host && action.payload.host) {
          state.host.preferred_locale = action.payload.host.preferred_locale;
        }
      })
      // Logout host
      .addCase(logoutHost.fulfilled, (state) => {
        state.isAuthenticated = false;
        state.host = null;
        state.sessionToken = null;
        state.error = null;
        const guestLocale = resolveGuestAppLocale();
        i18n.changeLanguage(guestLocale);
      });
  },
});

export const { clearHostError } = hostAuthSlice.actions;
export default hostAuthSlice.reducer;
