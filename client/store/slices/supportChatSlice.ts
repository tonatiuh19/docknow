import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import axios, { AxiosError } from "axios";
import type {
  SupportAssistantStatusResponse,
  SupportChatAction,
  SupportChatMessage,
  SupportChatResponse,
  SupportChatsResponse,
  SupportChatSummary,
  SupportMessageContext,
  SupportMessageRequest,
  SupportStreamEvent,
} from "@shared/api";
import {
  createSseParser,
  readActiveSupportChat,
  type SupportAudience,
  supportVisitorKey,
  writeActiveSupportChat,
} from "@/lib/supportStream";

const apiBaseURL =
  typeof import.meta !== "undefined" && import.meta.env?.VITE_API_URL
    ? import.meta.env.VITE_API_URL
    : "";

export type SupportPhase = "thinking" | "working" | "tool" | "acting" | null;

export interface SupportLocalMessage extends SupportChatMessage {
  /** Optimistic message not yet acknowledged by the server. */
  pending?: boolean;
}

export interface SupportChatState {
  audience: SupportAudience;
  enabled: boolean | null;
  personaName: string;
  open: boolean;
  chats: SupportChatSummary[];
  chatsLoading: boolean;
  activeChatId: string | null;
  chat: SupportChatSummary | null;
  messages: SupportLocalMessage[];
  actions: Record<string, SupportChatAction>;
  loadingChat: boolean;
  streaming: boolean;
  streamText: string;
  phase: SupportPhase;
  tool: string | null;
  /** i18n error code under supportChat.errors.* */
  error: string | null;
  /** Team replies that arrived while the panel was closed. */
  unread: number;
}

const initialState: SupportChatState = {
  audience: "guest",
  enabled: null,
  personaName: "Sofía",
  open: false,
  chats: [],
  chatsLoading: false,
  activeChatId: null,
  chat: null,
  messages: [],
  actions: {},
  loadingChat: false,
  streaming: false,
  streamText: "",
  phase: null,
  tool: null,
  error: null,
  unread: 0,
};

type RootLike = {
  supportChat: SupportChatState;
  auth: { token: string | null };
  hostAuth: { sessionToken: string | null };
};

function authHeaders(state: RootLike): Record<string, string> {
  const headers: Record<string, string> = {};
  const visitor = supportVisitorKey();
  if (visitor) headers["X-Support-Visitor"] = visitor;
  const token =
    state.supportChat.audience === "host"
      ? state.hostAuth.sessionToken
      : state.auth.token ||
        (typeof window !== "undefined" ? window.localStorage.getItem("authToken") : null);
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

function errorCode(error: unknown, fallback = "support_chat_failed"): string {
  const ax = error as AxiosError<{ code?: string }>;
  return ax?.response?.data?.code || fallback;
}

export const fetchSupportStatus = createAsyncThunk("supportChat/status", async () => {
  const { data } = await axios.get<SupportAssistantStatusResponse>(
    `${apiBaseURL}/api/support/assistant/status`,
  );
  return data.data;
});

export const fetchSupportChats = createAsyncThunk<
  SupportChatSummary[],
  void,
  { state: RootLike; rejectValue: string }
>("supportChat/chats", async (_, { getState, rejectWithValue }) => {
  try {
    const { data } = await axios.get<SupportChatsResponse>(
      `${apiBaseURL}/api/support/assistant/chats`,
      { headers: authHeaders(getState()) },
    );
    return data.data.chats;
  } catch (error) {
    return rejectWithValue(errorCode(error));
  }
});

export const loadSupportChat = createAsyncThunk<
  SupportChatResponse["data"],
  { chatId: string },
  { state: RootLike; rejectValue: string }
>("supportChat/load", async ({ chatId }, { getState, rejectWithValue }) => {
  try {
    const { data } = await axios.get<SupportChatResponse>(
      `${apiBaseURL}/api/support/assistant/chats/${encodeURIComponent(chatId)}`,
      { headers: authHeaders(getState()) },
    );
    return data.data;
  } catch (error) {
    return rejectWithValue(errorCode(error));
  }
});

/** Picks up team replies (and actions) after a hand-off without re-rendering the whole chat. */
export const pollSupportChat = createAsyncThunk<
  SupportChatResponse["data"] & { after: number },
  void,
  { state: RootLike; rejectValue: string }
>("supportChat/poll", async (_, { getState, rejectWithValue }) => {
  const state = getState();
  const chatId = state.supportChat.activeChatId;
  if (!chatId) return rejectWithValue("support_chat_not_found");
  const after = state.supportChat.messages.reduce((max, m) => (m.id > max ? m.id : max), 0);
  try {
    const { data } = await axios.get<SupportChatResponse>(
      `${apiBaseURL}/api/support/assistant/chats/${encodeURIComponent(chatId)}`,
      { headers: authHeaders(state), params: { after } },
    );
    return { ...data.data, after };
  } catch (error) {
    return rejectWithValue(errorCode(error));
  }
});

export const resumeSupportAssistant = createAsyncThunk<
  SupportChatSummary,
  void,
  { state: RootLike; rejectValue: string }
>("supportChat/resume", async (_, { getState, rejectWithValue }) => {
  const state = getState();
  const chatId = state.supportChat.activeChatId;
  if (!chatId) return rejectWithValue("support_chat_not_found");
  try {
    const { data } = await axios.post<{ success: boolean; data: { chat: SupportChatSummary } }>(
      `${apiBaseURL}/api/support/assistant/chats/${encodeURIComponent(chatId)}/resume`,
      {},
      { headers: authHeaders(state) },
    );
    return data.data.chat;
  } catch (error) {
    return rejectWithValue(errorCode(error));
  }
});

async function readStreamError(error: unknown): Promise<string> {
  const ax = error as AxiosError<unknown>;
  const body = ax?.response?.data;
  if (body && typeof (body as ReadableStream).getReader === "function") {
    try {
      const text = await new Response(body as ReadableStream).text();
      return (JSON.parse(text) as { code?: string }).code || "support_chat_failed";
    } catch {
      return "support_chat_failed";
    }
  }
  if (ax?.response?.status === 429) return "support_rate_limited";
  return errorCode(error);
}

/**
 * Streams one assistant turn. Every SSE event is dispatched into the slice as it arrives,
 * so the reply renders token by token.
 */
async function streamTurn(
  request: SupportMessageRequest,
  state: RootLike,
  dispatch: (action: PayloadAction<SupportStreamEvent>) => void,
) {
  const response = await axios.post<ReadableStream<Uint8Array>>(
    `${apiBaseURL}/api/support/assistant/messages`,
    request,
    {
      headers: { ...authHeaders(state), Accept: "text/event-stream" },
      responseType: "stream",
      adapter: "fetch",
    },
  );
  const reader = response.data.getReader();
  const decoder = new TextDecoder();
  const parse = createSseParser();
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    for (const evt of parse(decoder.decode(value, { stream: true }))) {
      dispatch(supportChatSlice.actions.streamEvent(evt));
    }
  }
  for (const evt of parse(decoder.decode() + "\n\n")) {
    dispatch(supportChatSlice.actions.streamEvent(evt));
  }
}

export const sendSupportMessage = createAsyncThunk<
  void,
  { text: string; context: SupportMessageContext },
  { state: RootLike; rejectValue: string }
>("supportChat/send", async ({ text, context }, { getState, dispatch, rejectWithValue }) => {
  const state = getState();
  try {
    await streamTurn(
      { chat_id: state.supportChat.activeChatId, message: text, context },
      state,
      dispatch,
    );
  } catch (error) {
    return rejectWithValue(await readStreamError(error));
  }
});

export const decideSupportAction = createAsyncThunk<
  void,
  { actionId: string; decision: "confirm" | "decline"; context: SupportMessageContext },
  { state: RootLike; rejectValue: string }
>(
  "supportChat/decide",
  async ({ actionId, decision, context }, { getState, dispatch, rejectWithValue }) => {
    const state = getState();
    try {
      await streamTurn(
        {
          chat_id: state.supportChat.activeChatId,
          action: { id: actionId, decision },
          context,
        },
        state,
        dispatch,
      );
    } catch (error) {
      return rejectWithValue(await readStreamError(error));
    }
  },
);

function upsertMessage(state: SupportChatState, msg: SupportLocalMessage) {
  const idx = state.messages.findIndex((m) => m.id === msg.id);
  if (idx >= 0) state.messages[idx] = { ...state.messages[idx], ...msg, pending: false };
  else state.messages.push(msg);
}

const supportChatSlice = createSlice({
  name: "supportChat",
  initialState,
  reducers: {
    setSupportAudience(state, action: PayloadAction<SupportAudience>) {
      if (state.audience === action.payload) return;
      Object.assign(state, {
        ...initialState,
        enabled: state.enabled,
        personaName: state.personaName,
        audience: action.payload,
        activeChatId: readActiveSupportChat(action.payload),
      });
    },
    restoreActiveSupportChat(state) {
      if (!state.activeChatId) state.activeChatId = readActiveSupportChat(state.audience);
    },
    openSupportChat(state) {
      state.open = true;
      state.unread = 0;
    },
    closeSupportChat(state) {
      state.open = false;
    },
    startNewSupportChat(state) {
      writeActiveSupportChat(state.audience, null);
      Object.assign(state, {
        activeChatId: null,
        chat: null,
        messages: [],
        actions: {},
        streamText: "",
        phase: null,
        tool: null,
        error: null,
      });
    },
    clearSupportError(state) {
      state.error = null;
    },
    /** Optimistic bubble so the message shows instantly. */
    queueSupportMessage(state, action: PayloadAction<string>) {
      state.messages.push({
        id: -Date.now(),
        role: "user",
        body: action.payload,
        sender_name: null,
        action_ids: [],
        created_at: new Date().toISOString(),
        pending: true,
      });
    },
    streamEvent(state, action: PayloadAction<SupportStreamEvent>) {
      const evt = action.payload;
      switch (evt.event) {
        case "chat": {
          state.chat = evt.data;
          state.activeChatId = evt.data.id;
          writeActiveSupportChat(state.audience, evt.data.id);
          if (!state.chats.some((c) => c.id === evt.data.id)) state.chats.unshift(evt.data);
          break;
        }
        case "user_message": {
          const pendingIdx = state.messages.findIndex((m) => m.pending && m.role === "user");
          if (pendingIdx >= 0) {
            state.messages[pendingIdx] = {
              ...state.messages[pendingIdx],
              id: evt.data.id,
              body: evt.data.body,
              pending: false,
            };
          } else {
            upsertMessage(state, {
              id: evt.data.id,
              role: "user",
              body: evt.data.body,
              sender_name: null,
              action_ids: [],
              created_at: new Date().toISOString(),
            });
          }
          break;
        }
        case "status":
          state.phase = evt.data.phase;
          state.tool = evt.data.tool || null;
          break;
        case "delta":
          state.streamText += evt.data.text;
          state.phase = null;
          break;
        case "assistant_message":
          upsertMessage(state, {
            id: evt.data.id,
            role: "assistant",
            body: evt.data.body,
            sender_name: null,
            action_ids: evt.data.action_ids || [],
            created_at: new Date().toISOString(),
          });
          state.streamText = "";
          break;
        case "action":
          state.actions[evt.data.id] = evt.data;
          break;
        case "action_update": {
          const existing = state.actions[evt.data.id];
          if (existing) state.actions[evt.data.id] = { ...existing, status: evt.data.status, result: evt.data.result };
          break;
        }
        case "handoff":
          if (state.chat) {
            state.chat.status = "handed_off";
            if (evt.data.ticket_number) state.chat.ticket_number = evt.data.ticket_number;
          }
          break;
        case "error":
          state.error = evt.data.code;
          break;
        case "done":
          state.streaming = false;
          state.phase = null;
          state.tool = null;
          if (state.streamText.trim()) {
            // Text that never got a final assistant_message (e.g. stream cut) stays visible.
            state.messages.push({
              id: -Date.now(),
              role: "assistant",
              body: state.streamText,
              sender_name: null,
              action_ids: [],
              created_at: new Date().toISOString(),
            });
          }
          state.streamText = "";
          break;
        default:
          break;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSupportStatus.fulfilled, (state, action) => {
        state.enabled = action.payload.enabled;
        state.personaName = action.payload.persona_name || state.personaName;
      })
      .addCase(fetchSupportStatus.rejected, (state) => {
        state.enabled = false;
      })
      .addCase(fetchSupportChats.pending, (state) => {
        state.chatsLoading = true;
      })
      .addCase(fetchSupportChats.fulfilled, (state, action) => {
        state.chatsLoading = false;
        state.chats = action.payload;
      })
      .addCase(fetchSupportChats.rejected, (state) => {
        state.chatsLoading = false;
      })
      .addCase(loadSupportChat.pending, (state, action) => {
        state.loadingChat = true;
        state.error = null;
        state.activeChatId = action.meta.arg.chatId;
      })
      .addCase(loadSupportChat.fulfilled, (state, action) => {
        state.loadingChat = false;
        state.chat = action.payload.chat;
        state.activeChatId = action.payload.chat.id;
        writeActiveSupportChat(state.audience, action.payload.chat.id);
        state.messages = action.payload.messages;
        state.actions = Object.fromEntries(action.payload.actions.map((a) => [a.id, a]));
      })
      .addCase(loadSupportChat.rejected, (state, action) => {
        state.loadingChat = false;
        if (action.payload === "support_chat_not_found") {
          // Stale id in storage (other device / cleared data): start fresh quietly.
          writeActiveSupportChat(state.audience, null);
          state.activeChatId = null;
          state.chat = null;
          state.messages = [];
          state.actions = {};
        } else {
          state.error = action.payload || "support_chat_failed";
        }
      })
      .addCase(pollSupportChat.fulfilled, (state, action) => {
        state.chat = action.payload.chat;
        let fresh = 0;
        for (const m of action.payload.messages) {
          if (!state.messages.some((x) => x.id === m.id)) {
            state.messages.push(m);
            if (m.role === "staff") fresh += 1;
          }
        }
        for (const a of action.payload.actions) state.actions[a.id] = a;
        if (!state.open) state.unread += fresh;
      })
      .addCase(resumeSupportAssistant.fulfilled, (state, action) => {
        state.chat = action.payload;
      })
      .addCase(resumeSupportAssistant.rejected, (state, action) => {
        state.error = action.payload || "support_chat_failed";
      })
      .addCase(sendSupportMessage.pending, (state) => {
        state.streaming = true;
        state.phase = "thinking";
        state.streamText = "";
        state.error = null;
      })
      .addCase(sendSupportMessage.rejected, (state, action) => {
        state.streaming = false;
        state.phase = null;
        state.error = action.payload || "support_chat_failed";
        // Keep the typed text visible as "not sent" rather than losing it.
        state.messages = state.messages.map((m) => (m.pending ? { ...m, pending: false, id: m.id } : m));
      })
      .addCase(sendSupportMessage.fulfilled, (state) => {
        state.streaming = false;
        state.phase = null;
      })
      .addCase(decideSupportAction.pending, (state, action) => {
        state.streaming = true;
        state.phase = action.meta.arg.decision === "confirm" ? "acting" : "thinking";
        state.streamText = "";
        state.error = null;
      })
      .addCase(decideSupportAction.rejected, (state, action) => {
        state.streaming = false;
        state.phase = null;
        state.error = action.payload || "support_chat_failed";
      })
      .addCase(decideSupportAction.fulfilled, (state) => {
        state.streaming = false;
        state.phase = null;
      });
  },
});

export const {
  setSupportAudience,
  restoreActiveSupportChat,
  openSupportChat,
  closeSupportChat,
  startNewSupportChat,
  clearSupportError,
  queueSupportMessage,
  streamEvent: supportStreamEvent,
} = supportChatSlice.actions;

export default supportChatSlice.reducer;
