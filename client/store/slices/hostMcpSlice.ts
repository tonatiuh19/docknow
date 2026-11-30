import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";
import { toApiErrorMessage } from "@/lib/utils";
import type { RootState } from "../index";

export type McpConnection = {
  id: number;
  client_id: string;
  client_name: string;
  scopes: string;
  created_at: string;
  last_used_at: string | null;
  access_expires_at: string;
  refresh_expires_at: string | null;
};

export type McpConsentParams = {
  client_id: string;
  redirect_uri: string;
  code_challenge: string;
  code_challenge_method?: string;
  scope?: string;
  resource?: string;
  state?: string;
  approve: boolean;
};

interface HostMcpState {
  connections: McpConnection[];
  loading: boolean;
  revokingId: number | null;
  consentBusy: boolean;
  error: string | null;
}

const initialState: HostMcpState = {
  connections: [],
  loading: false,
  revokingId: null,
  consentBusy: false,
  error: null,
};

export const fetchMcpConnections = createAsyncThunk(
  "hostMcp/fetchConnections",
  async (_, { getState, rejectWithValue }) => {
    try {
      const { sessionToken } = (getState() as RootState).hostAuth;
      const { data } = await axios.get<{ connections: McpConnection[] }>(
        "/api/host/me/mcp-connections",
        { headers: { Authorization: `Bearer ${sessionToken}` } },
      );
      return data.connections || [];
    } catch (e) {
      return rejectWithValue(
        toApiErrorMessage(e, "Failed to load MCP connections"),
      );
    }
  },
);

export const revokeMcpConnection = createAsyncThunk(
  "hostMcp/revoke",
  async (id: number, { getState, rejectWithValue }) => {
    try {
      const { sessionToken } = (getState() as RootState).hostAuth;
      await axios.delete(`/api/host/me/mcp-connections/${id}`, {
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      return id;
    } catch (e) {
      return rejectWithValue(toApiErrorMessage(e, "Failed to revoke"));
    }
  },
);

export const approveMcpConsent = createAsyncThunk(
  "hostMcp/approveConsent",
  async (params: McpConsentParams, { getState, rejectWithValue }) => {
    try {
      const { sessionToken } = (getState() as RootState).hostAuth;
      const { data } = await axios.post<{ redirect_to: string }>(
        "/api/mcp/oauth/approve",
        params,
        { headers: { Authorization: `Bearer ${sessionToken}` } },
      );
      if (!data?.redirect_to) {
        return rejectWithValue("Missing redirect");
      }
      return data.redirect_to;
    } catch (e) {
      return rejectWithValue(toApiErrorMessage(e, "Consent failed"));
    }
  },
);

const hostMcpSlice = createSlice({
  name: "hostMcp",
  initialState,
  reducers: {
    clearMcpError(s) {
      s.error = null;
    },
  },
  extraReducers: (b) => {
    b.addCase(fetchMcpConnections.pending, (s) => {
      s.loading = true;
      s.error = null;
    });
    b.addCase(fetchMcpConnections.fulfilled, (s, a) => {
      s.loading = false;
      s.connections = a.payload;
    });
    b.addCase(fetchMcpConnections.rejected, (s, a) => {
      s.loading = false;
      s.error = String(a.payload || a.error.message || "Error");
    });
    b.addCase(revokeMcpConnection.pending, (s, a) => {
      s.revokingId = a.meta.arg;
      s.error = null;
    });
    b.addCase(revokeMcpConnection.fulfilled, (s, a) => {
      s.revokingId = null;
      s.connections = s.connections.filter((c) => c.id !== a.payload);
    });
    b.addCase(revokeMcpConnection.rejected, (s, a) => {
      s.revokingId = null;
      s.error = String(a.payload || a.error.message || "Error");
    });
    b.addCase(approveMcpConsent.pending, (s) => {
      s.consentBusy = true;
      s.error = null;
    });
    b.addCase(approveMcpConsent.fulfilled, (s) => {
      s.consentBusy = false;
    });
    b.addCase(approveMcpConsent.rejected, (s, a) => {
      s.consentBusy = false;
      s.error = String(a.payload || a.error.message || "Error");
    });
  },
});

export const { clearMcpError } = hostMcpSlice.actions;
export default hostMcpSlice.reducer;
