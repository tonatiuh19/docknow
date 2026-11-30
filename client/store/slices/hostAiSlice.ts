import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";
import { toApiErrorMessage } from "@/lib/utils";
import type { RootState } from "../index";
import type {
  HostAiChatMessage,
  HostAiChatResponse,
  HostAiCitation,
  HostAiStatusResponse,
} from "@shared/api";

export type HostAiUiMessage = HostAiChatMessage & {
  citations?: HostAiCitation[];
  tools_used?: string[];
};

interface HostAiState {
  open: boolean;
  messages: HostAiUiMessage[];
  sending: boolean;
  error: string | null;
  status: HostAiStatusResponse | null;
  statusLoading: boolean;
}

const initialState: HostAiState = {
  open: false,
  messages: [],
  sending: false,
  error: null,
  status: null,
  statusLoading: false,
};

export const fetchHostAiStatus = createAsyncThunk(
  "hostAi/status",
  async (_, { getState, rejectWithValue }) => {
    try {
      const { sessionToken } = (getState() as RootState).hostAuth;
      const { data } = await axios.get<HostAiStatusResponse>(
        "/api/host/ai/status",
        { headers: { Authorization: `Bearer ${sessionToken}` } },
      );
      return data;
    } catch (e) {
      return rejectWithValue(toApiErrorMessage(e, "Failed to load AI status"));
    }
  },
);

export const sendHostAiChat = createAsyncThunk<
  HostAiChatResponse,
  { content: string },
  { state: RootState; rejectValue: string }
>("hostAi/chat", async ({ content }, { getState, rejectWithValue }) => {
  const { messages } = getState().hostAi;
  const nextMessages: HostAiChatMessage[] = [
    ...messages.map(({ role, content: c }) => ({ role, content: c })),
    { role: "user", content },
  ];
  try {
    const { sessionToken } = getState().hostAuth;
    const { data } = await axios.post<HostAiChatResponse>(
      "/api/host/ai/chat",
      { messages: nextMessages },
      { headers: { Authorization: `Bearer ${sessionToken}` } },
    );
    return data;
  } catch (e) {
    const ax = e as { response?: { data?: { code?: string; error?: string } } };
    const errCode = ax.response?.data?.code;
    if (errCode === "ai_not_provisioned") {
      return rejectWithValue("admin.ask.notProvisioned");
    }
    if (errCode === "ai_invalid_key") {
      return rejectWithValue("admin.ask.invalidKey");
    }
    if (errCode === "ai_billing") {
      return rejectWithValue("admin.ask.billing");
    }
    if (errCode === "ai_model_config") {
      return rejectWithValue("admin.ask.modelConfig");
    }
    return rejectWithValue(toApiErrorMessage(e, "Ask failed"));
  }
});

const hostAiSlice = createSlice({
  name: "hostAi",
  initialState,
  reducers: {
    openHostAsk(s) {
      s.open = true;
      s.error = null;
    },
    closeHostAsk(s) {
      s.open = false;
    },
    clearHostAsk(s) {
      s.messages = [];
      s.error = null;
    },
  },
  extraReducers: (b) => {
    b.addCase(fetchHostAiStatus.pending, (s) => {
      s.statusLoading = true;
    });
    b.addCase(fetchHostAiStatus.fulfilled, (s, a) => {
      s.statusLoading = false;
      s.status = a.payload;
    });
    b.addCase(fetchHostAiStatus.rejected, (s) => {
      s.statusLoading = false;
      s.status = { enabled: false, configured: false };
    });
    b.addCase(sendHostAiChat.pending, (s, a) => {
      s.sending = true;
      s.error = null;
      s.messages.push({ role: "user", content: a.meta.arg.content });
    });
    b.addCase(sendHostAiChat.fulfilled, (s, a) => {
      s.sending = false;
      s.messages.push({
        role: "assistant",
        content: String(a.payload.reply || ""),
        citations: a.payload.citations,
        tools_used: a.payload.tools_used,
      });
    });
    b.addCase(sendHostAiChat.rejected, (s, a) => {
      s.sending = false;
      s.error = String(a.payload || a.error.message || "Error");
    });
  },
});

export const { openHostAsk, closeHostAsk, clearHostAsk } = hostAiSlice.actions;
export default hostAiSlice.reducer;
