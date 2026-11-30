import { createAsyncThunk, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import axios, { type AxiosRequestConfig } from "axios";
import type { RootState } from "@/store";
import { toApiErrorMessage } from "@/lib/utils";
import { uploadCdnImages, uploadCdnPdf } from "@/lib/cdnUpload";
import {
  CONVERSATION_ATTACHMENT_MAX_BYTES,
  CONVERSATION_ATTACHMENTS_MAX,
  isImageMime,
  type ConversationAttachment,
  type ConversationAuditEntry,
  type ConversationAutomation,
  type ConversationCard,
  type ConversationMessage,
  type ConversationRealtimeEvent,
  type ConversationReport,
  type ConversationReportReason,
  type ConversationSettings,
  type ConversationSummary,
  type ConversationTemplate,
  type ConversationVariableValues,
  type ScheduledConversationMessage,
} from "@shared/conversations";

/**
 * Marina ⇄ guest conversations. One slice, three roles:
 *  - "host": shared marina inbox (/api/host/conversations…)
 *  - "guest": booking owner (/api/conversations…)
 *  - "platform": DockNow staff (hosts.is_platform_admin) across every marina (/api/platform/conversations…),
 *    posting as "DockNow Chat". Host session token; no realtime channel (polls).
 * Realtime events (Ably) are applied with `conversationEventReceived`.
 */

export type ConversationRole = "host" | "guest" | "platform";
export type InboxFilter = "all" | "unread" | "mine" | "unassigned" | "inquiries" | "snoozed" | "closed" | "reported";

export interface PendingConversationMessage extends ConversationMessage {
  pending?: "sending" | "failed";
}

export interface ConversationBookingContext {
  id: number;
  status: string;
  checkIn: string | null;
  checkOut: string | null;
  nights: number;
  total: number;
  currency: string;
  specialRequests: string | null;
  preCheckoutCompleted: boolean;
  slipId: number | null;
  berth: string | null;
  boatName: string | null;
  marinaLat: number | null;
  marinaLng: number | null;
  marinaSlug: string | null;
}

export interface ConversationContext {
  booking: ConversationBookingContext | null;
  pastBookings: { id: number; checkIn: string | null; checkOut: string | null; status: string }[];
}

export interface ConversationThread {
  conversation: ConversationSummary | null;
  messages: PendingConversationMessage[];
  hasMore: boolean;
  loading: boolean;
  loadingOlder: boolean;
  error: string | null;
  variables: ConversationVariableValues | null;
  context: ConversationContext | null;
  scheduled: ScheduledConversationMessage[];
  hostLastReadMessageId: number;
  marinaSlug: string | null;
  marinaPhone: string | null;
  /** Host/platform view: guest is blocked from messaging this marina. */
  guestBlocked: boolean;
  /** Guest view: this marina blocked the guest. */
  blocked: boolean;
  /** Platform view: guest reports on this thread. */
  reports: ConversationReport[];
  /** Platform view: latest DockNow staff access entries. */
  audit: ConversationAuditEntry[];
}

export interface TeamMember {
  id: number;
  name: string;
  avatar: string | null;
  role: string;
}

interface RoleState {
  list: ConversationSummary[];
  counts: Partial<Record<InboxFilter, number>>;
  listLoading: boolean;
  listLoaded: boolean;
  listError: string | null;
  threads: Record<number, ConversationThread>;
  typing: Record<number, { name: string; at: number }>;
  unreadTotal: number;
}

export interface ConversationsState {
  host: RoleState;
  guest: RoleState;
  platform: RoleState;
  templates: ConversationTemplate[];
  templatesLoading: boolean;
  automations: ConversationAutomation[];
  automationsLoading: boolean;
  settings: ConversationSettings | null;
  team: TeamMember[];
  saving: boolean;
  uploading: boolean;
}

const emptyRole = (): RoleState => ({
  list: [],
  counts: {},
  listLoading: false,
  listLoaded: false,
  listError: null,
  threads: {},
  typing: {},
  unreadTotal: 0,
});

const emptyThread = (): ConversationThread => ({
  conversation: null,
  messages: [],
  hasMore: false,
  loading: false,
  loadingOlder: false,
  error: null,
  variables: null,
  context: null,
  scheduled: [],
  hostLastReadMessageId: 0,
  marinaSlug: null,
  marinaPhone: null,
  guestBlocked: false,
  blocked: false,
  reports: [],
  audit: [],
});

const initialState: ConversationsState = {
  host: emptyRole(),
  guest: emptyRole(),
  platform: emptyRole(),
  templates: [],
  templatesLoading: false,
  automations: [],
  automationsLoading: false,
  settings: null,
  team: [],
  saving: false,
  uploading: false,
};

// ── HTTP ────────────────────────────────────────────────────────────

const base = (role: ConversationRole) =>
  role === "host" ? "/api/host/conversations" : role === "platform" ? "/api/platform/conversations" : "/api/conversations";

function bearer(getState: () => unknown, role: ConversationRole): string | null {
  const state = getState() as RootState;
  if (role === "host" || role === "platform") return state.hostAuth.sessionToken;
  return state.auth.token || (typeof window !== "undefined" ? localStorage.getItem("authToken") : null);
}

async function call<T>(
  getState: () => unknown,
  role: ConversationRole,
  config: AxiosRequestConfig,
  fallback: string,
): Promise<T> {
  try {
    const { data } = await axios.request<{ success: boolean; data: T }>({
      ...config,
      headers: { ...(config.headers || {}), Authorization: `Bearer ${bearer(getState, role)}` },
    });
    return data.data;
  } catch (error) {
    throw new Error(toApiErrorMessage(error, fallback));
  }
}

const reject = (e: unknown) => (e instanceof Error ? e.message : String(e));

// ── Thunks: shared ──────────────────────────────────────────────────

export const fetchConversations = createAsyncThunk<
  { role: ConversationRole; conversations: ConversationSummary[]; counts: Partial<Record<InboxFilter, number>> },
  { role: ConversationRole; marinaId?: number | null; filter?: InboxFilter; q?: string; silent?: boolean },
  { rejectValue: string }
>("conversations/fetchList", async ({ role, marinaId, filter, q }, { getState, rejectWithValue }) => {
  try {
    if (role === "guest") {
      const conversations = await call<ConversationSummary[]>(getState, role, { url: base(role) }, "Could not load messages");
      return { role, conversations, counts: {} };
    }
    const data = await call<{ conversations: ConversationSummary[]; counts: Partial<Record<InboxFilter, number>> }>(
      getState,
      role,
      { url: base(role), params: { marinaId: marinaId || undefined, filter: filter || "all", q: q || undefined } },
      "Could not load the inbox",
    );
    return { role, ...data };
  } catch (e) {
    return rejectWithValue(reject(e));
  }
});

type ThreadPayload = {
  conversation: ConversationSummary;
  messages: ConversationMessage[];
  hasMore: boolean;
  variables?: ConversationVariableValues | null;
  context?: ConversationContext | null;
  scheduled?: ScheduledConversationMessage[];
  hostLastReadMessageId?: number;
  marinaSlug?: string | null;
  marinaPhone?: string | null;
  guestBlocked?: boolean;
  blocked?: boolean;
  reports?: ConversationReport[];
  audit?: ConversationAuditEntry[];
};

export const fetchConversation = createAsyncThunk<
  { role: ConversationRole; id: number; data: ThreadPayload; older: boolean },
  { role: ConversationRole; id: number; beforeId?: number; silent?: boolean },
  { rejectValue: string }
>("conversations/fetchThread", async ({ role, id, beforeId }, { getState, rejectWithValue }) => {
  try {
    const data = await call<ThreadPayload>(
      getState,
      role,
      { url: `${base(role)}/${id}`, params: { beforeId: beforeId || undefined } },
      "Could not load this conversation",
    );
    return { role, id, data, older: !!beforeId };
  } catch (e) {
    return rejectWithValue(reject(e));
  }
});

export interface SendConversationInput {
  role: ConversationRole;
  conversationId: number;
  body: string;
  kind?: "text" | "note";
  card?: ConversationCard | null;
  attachments?: Omit<ConversationAttachment, "id">[];
  templateId?: number | null;
  locale?: string;
  clientNonce: string;
  senderName?: string | null;
}

export const sendConversationMessage = createAsyncThunk<
  { role: ConversationRole; conversationId: number; clientNonce: string; message: ConversationMessage },
  SendConversationInput,
  { rejectValue: { clientNonce: string; conversationId: number; role: ConversationRole; error: string } }
>("conversations/send", async (input, { getState, rejectWithValue }) => {
  try {
    const message = await call<ConversationMessage>(
      getState,
      input.role,
      {
        url: `${base(input.role)}/${input.conversationId}/messages`,
        method: "POST",
        data: {
          body: input.body,
          kind: input.kind,
          card: input.card || undefined,
          attachments: input.attachments || [],
          templateId: input.templateId || undefined,
          locale: input.locale,
          clientNonce: input.clientNonce,
        },
      },
      "Message not sent",
    );
    return { role: input.role, conversationId: input.conversationId, clientNonce: input.clientNonce, message };
  } catch (e) {
    return rejectWithValue({ clientNonce: input.clientNonce, conversationId: input.conversationId, role: input.role, error: reject(e) });
  }
});

export const markConversationRead = createAsyncThunk<
  { role: ConversationRole; id: number; lastReadMessageId: number },
  { role: ConversationRole; id: number },
  { rejectValue: string }
>("conversations/read", async ({ role, id }, { getState, rejectWithValue }) => {
  try {
    const data = await call<{ lastReadMessageId: number }>(getState, role, { url: `${base(role)}/${id}/read`, method: "POST" }, "");
    return { role, id, lastReadMessageId: data.lastReadMessageId };
  } catch (e) {
    return rejectWithValue(reject(e));
  }
});

export const sendTypingSignal = createAsyncThunk<void, { role: ConversationRole; id: number; note?: boolean }>(
  "conversations/typing",
  async ({ role, id, note }, { getState }) => {
    try {
      await call(getState, role, { url: `${base(role)}/${id}/typing`, method: "POST", data: { note: !!note } }, "");
    } catch {
      /* typing is best-effort */
    }
  },
);

export interface AblyTokenResponse {
  enabled: boolean;
  channel?: string;
  tokenRequest?: Record<string, unknown>;
}

export const fetchConversationsAblyToken = createAsyncThunk<AblyTokenResponse, { role: ConversationRole }, { rejectValue: string }>(
  "conversations/ablyToken",
  async ({ role }, { getState, rejectWithValue }) => {
    try {
      return await call<AblyTokenResponse>(getState, role, { url: `${base(role)}/ably-token`, method: "POST" }, "Realtime unavailable");
    } catch (e) {
      return rejectWithValue(reject(e));
    }
  },
);

/** Upload images/PDFs to the DockNow CDN; returns attachment descriptors. */
export const uploadConversationFiles = createAsyncThunk<
  Omit<ConversationAttachment, "id">[],
  { files: File[]; entityKey: string },
  { rejectValue: string }
>("conversations/upload", async ({ files, entityKey }, { rejectWithValue }) => {
  try {
    if (files.length > CONVERSATION_ATTACHMENTS_MAX) throw new Error(`max:${CONVERSATION_ATTACHMENTS_MAX}`);
    const out: Omit<ConversationAttachment, "id">[] = [];
    for (const file of files) {
      if (file.size > CONVERSATION_ATTACHMENT_MAX_BYTES) throw new Error(`too_big:${file.name}`);
      const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
      if (!isImageMime(file.type) && !isPdf) throw new Error(`type:${file.name}`);
      if (isPdf) {
        const up = await uploadCdnPdf(file, entityKey);
        out.push({ url: up.url, fileName: file.name, mimeType: "application/pdf", sizeBytes: file.size });
      } else {
        const { mainImage } = await uploadCdnImages({ entityId: entityKey, mainImage: file });
        if (!mainImage?.url) throw new Error("upload_failed");
        out.push({ url: mainImage.url, fileName: file.name, mimeType: file.type, sizeBytes: file.size });
      }
    }
    return out;
  } catch (e) {
    return rejectWithValue(reject(e));
  }
});

// ── Thunks: guest ───────────────────────────────────────────────────

export const sendMarinaInquiry = createAsyncThunk<
  { conversationId: number },
  { marinaId: number; body: string; checkIn?: string | null; checkOut?: string | null; locale?: string },
  { rejectValue: string }
>("conversations/inquiry", async (input, { getState, rejectWithValue }) => {
  try {
    return await call<{ conversationId: number }>(
      getState,
      "guest",
      { url: "/api/conversations/inquiry", method: "POST", data: { ...input, clientNonce: newClientNonce() } },
      "Message not sent",
    );
  } catch (e) {
    return rejectWithValue(reject(e));
  }
});

export const openBookingConversation = createAsyncThunk<{ conversationId: number }, { bookingId: number }, { rejectValue: string }>(
  "conversations/byBooking",
  async ({ bookingId }, { getState, rejectWithValue }) => {
    try {
      return await call<{ conversationId: number }>(
        getState,
        "guest",
        { url: `/api/conversations/by-booking/${bookingId}` },
        "Could not open this conversation",
      );
    } catch (e) {
      return rejectWithValue(reject(e));
    }
  },
);

export const fetchGuestUnread = createAsyncThunk<number, void, { rejectValue: string }>(
  "conversations/guestUnread",
  async (_, { getState, rejectWithValue }) => {
    try {
      const data = await call<{ unread: number }>(getState, "guest", { url: "/api/conversations/unread" }, "");
      return data.unread;
    } catch (e) {
      return rejectWithValue(reject(e));
    }
  },
);

// ── Thunks: host ────────────────────────────────────────────────────

export const startHostConversation = createAsyncThunk<
  { conversationId: number },
  { bookingId?: number; marinaId?: number; userId?: number },
  { rejectValue: string }
>("conversations/hostStart", async (input, { getState, rejectWithValue }) => {
  try {
    return await call<{ conversationId: number }>(
      getState,
      "host",
      { url: "/api/host/conversations/start", method: "POST", data: input },
      "Could not open this conversation",
    );
  } catch (e) {
    return rejectWithValue(reject(e));
  }
});

export const updateHostConversation = createAsyncThunk<
  ConversationSummary,
  { id: number; status?: "open" | "snoozed" | "closed"; snoozedUntil?: string; assignedHostId?: number | null },
  { rejectValue: string }
>("conversations/hostUpdate", async ({ id, ...patch }, { getState, rejectWithValue }) => {
  try {
    return await call<ConversationSummary>(
      getState,
      "host",
      { url: `/api/host/conversations/${id}`, method: "PATCH", data: patch },
      "Could not update the conversation",
    );
  } catch (e) {
    return rejectWithValue(reject(e));
  }
});

export const fetchConversationTeam = createAsyncThunk<TeamMember[], { marinaId: number }, { rejectValue: string }>(
  "conversations/team",
  async ({ marinaId }, { getState, rejectWithValue }) => {
    try {
      return await call<TeamMember[]>(getState, "host", { url: "/api/host/conversations/team", params: { marinaId } }, "");
    } catch (e) {
      return rejectWithValue(reject(e));
    }
  },
);

export const scheduleConversationMessage = createAsyncThunk<
  ScheduledConversationMessage,
  { conversationId: number; body: string; sendAt: string },
  { rejectValue: string }
>("conversations/schedule", async ({ conversationId, ...data }, { getState, rejectWithValue }) => {
  try {
    return await call<ScheduledConversationMessage>(
      getState,
      "host",
      { url: `/api/host/conversations/${conversationId}/scheduled`, method: "POST", data },
      "Could not schedule the message",
    );
  } catch (e) {
    return rejectWithValue(reject(e));
  }
});

export const cancelScheduledMessage = createAsyncThunk<
  { id: number; conversationId: number },
  { id: number; conversationId: number },
  { rejectValue: string }
>("conversations/cancelScheduled", async (input, { getState, rejectWithValue }) => {
  try {
    await call(getState, "host", { url: `/api/host/conversation-scheduled/${input.id}`, method: "DELETE" }, "Could not cancel");
    return input;
  } catch (e) {
    return rejectWithValue(reject(e));
  }
});

export const fetchConversationTemplates = createAsyncThunk<ConversationTemplate[], { marinaId: number }, { rejectValue: string }>(
  "conversations/templates",
  async ({ marinaId }, { getState, rejectWithValue }) => {
    try {
      return await call<ConversationTemplate[]>(getState, "host", { url: "/api/host/conversation-templates", params: { marinaId } }, "Could not load templates");
    } catch (e) {
      return rejectWithValue(reject(e));
    }
  },
);

export const saveConversationTemplate = createAsyncThunk<
  ConversationTemplate,
  { id?: number; marinaId: number; name: string; category: string; bodyEn: string; bodyEs?: string | null },
  { rejectValue: string }
>("conversations/saveTemplate", async ({ id, ...data }, { getState, rejectWithValue }) => {
  try {
    return await call<ConversationTemplate>(
      getState,
      "host",
      { url: id ? `/api/host/conversation-templates/${id}` : "/api/host/conversation-templates", method: id ? "PATCH" : "POST", data },
      "Could not save the template",
    );
  } catch (e) {
    return rejectWithValue(reject(e));
  }
});

export const deleteConversationTemplate = createAsyncThunk<number, { id: number }, { rejectValue: string }>(
  "conversations/deleteTemplate",
  async ({ id }, { getState, rejectWithValue }) => {
    try {
      await call(getState, "host", { url: `/api/host/conversation-templates/${id}`, method: "DELETE" }, "Could not delete the template");
      return id;
    } catch (e) {
      return rejectWithValue(reject(e));
    }
  },
);

export const fetchConversationAutomations = createAsyncThunk<ConversationAutomation[], { marinaId: number }, { rejectValue: string }>(
  "conversations/automations",
  async ({ marinaId }, { getState, rejectWithValue }) => {
    try {
      return await call<ConversationAutomation[]>(getState, "host", { url: "/api/host/conversation-automations", params: { marinaId } }, "Could not load automations");
    } catch (e) {
      return rejectWithValue(reject(e));
    }
  },
);

export const saveConversationAutomation = createAsyncThunk<
  ConversationAutomation,
  Partial<Omit<ConversationAutomation, "templateName">> & { marinaId: number },
  { rejectValue: string }
>("conversations/saveAutomation", async ({ id, ...data }, { getState, rejectWithValue }) => {
  try {
    return await call<ConversationAutomation>(
      getState,
      "host",
      { url: id ? `/api/host/conversation-automations/${id}` : "/api/host/conversation-automations", method: id ? "PATCH" : "POST", data },
      "Could not save the automation",
    );
  } catch (e) {
    return rejectWithValue(reject(e));
  }
});

export const deleteConversationAutomation = createAsyncThunk<number, { id: number }, { rejectValue: string }>(
  "conversations/deleteAutomation",
  async ({ id }, { getState, rejectWithValue }) => {
    try {
      await call(getState, "host", { url: `/api/host/conversation-automations/${id}`, method: "DELETE" }, "Could not delete the automation");
      return id;
    } catch (e) {
      return rejectWithValue(reject(e));
    }
  },
);

export const fetchConversationSettings = createAsyncThunk<ConversationSettings, { marinaId: number }, { rejectValue: string }>(
  "conversations/settings",
  async ({ marinaId }, { getState, rejectWithValue }) => {
    try {
      return await call<ConversationSettings>(getState, "host", { url: "/api/host/conversation-settings", params: { marinaId } }, "Could not load settings");
    } catch (e) {
      return rejectWithValue(reject(e));
    }
  },
);

export const saveConversationSettings = createAsyncThunk<
  ConversationSettings,
  ConversationSettings & { marinaId: number },
  { rejectValue: string }
>("conversations/saveSettings", async (data, { getState, rejectWithValue }) => {
  try {
    return await call<ConversationSettings>(getState, "host", { url: "/api/host/conversation-settings", method: "PUT", data }, "Could not save settings");
  } catch (e) {
    return rejectWithValue(reject(e));
  }
});

export const setGuestBlocked = createAsyncThunk<
  { id: number; guestBlocked: boolean },
  { id: number; blocked: boolean; reason?: string },
  { rejectValue: string }
>("conversations/block", async ({ id, blocked, reason }, { getState, rejectWithValue }) => {
  try {
    const data = await call<{ guestBlocked: boolean }>(
      getState,
      "host",
      { url: `/api/host/conversations/${id}/block`, method: blocked ? "POST" : "DELETE", data: blocked ? { reason } : undefined },
      blocked ? "Could not block this guest" : "Could not unblock this guest",
    );
    return { id, guestBlocked: data.guestBlocked };
  } catch (e) {
    return rejectWithValue(reject(e));
  }
});

export const reportConversation = createAsyncThunk<
  { id: number },
  { conversationId: number; reason: ConversationReportReason; details?: string; messageId?: number | null },
  { rejectValue: string }
>("conversations/report", async ({ conversationId, ...data }, { getState, rejectWithValue }) => {
  try {
    return await call<{ id: number }>(
      getState,
      "guest",
      { url: `/api/conversations/${conversationId}/report`, method: "POST", data },
      "Could not send the report",
    );
  } catch (e) {
    return rejectWithValue(reject(e));
  }
});

export const updateConversationReport = createAsyncThunk<
  ConversationReport,
  { reportId: number; status: ConversationReport["status"] },
  { rejectValue: string }
>("conversations/updateReport", async ({ reportId, status }, { getState, rejectWithValue }) => {
  try {
    return await call<ConversationReport>(
      getState,
      "platform",
      { url: `/api/platform/conversation-reports/${reportId}`, method: "PATCH", data: { status } },
      "Could not update the report",
    );
  } catch (e) {
    return rejectWithValue(reject(e));
  }
});

// ── Helpers ─────────────────────────────────────────────────────────

export function newClientNonce(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

function upsertMessage(thread: ConversationThread, message: PendingConversationMessage) {
  const idx = thread.messages.findIndex(
    (m) => m.id === message.id || (message.clientNonce && m.clientNonce === message.clientNonce),
  );
  if (idx >= 0) thread.messages[idx] = message;
  else {
    thread.messages.push(message);
    thread.messages.sort((a, b) => (a.id > 0 && b.id > 0 ? a.id - b.id : a.createdAt.localeCompare(b.createdAt)));
  }
}

function bumpList(role: RoleState, message: ConversationMessage, viewerRole: ConversationRole, isOpen: boolean) {
  const conv = role.list.find((c) => c.id === message.conversationId);
  if (!conv || message.kind === "note") return;
  conv.lastMessageAt = message.createdAt;
  // System bodies are machine keys (booking_event:…); the server's preview arrives with the next list refresh.
  if (message.kind !== "system") {
    conv.lastMessagePreview =
      message.body?.replace(/\s+/g, " ").slice(0, 200) || (message.attachments.length ? "📎" : message.card?.title || "");
  }
  conv.lastSenderType = message.senderType;
  const fromOtherSide = viewerRole === "guest" ? message.senderType !== "guest" : message.senderType === "guest";
  if (fromOtherSide && !isOpen) conv.unreadCount += 1;
  if (viewerRole === "host" && message.senderType === "guest" && conv.status !== "open") conv.status = "open";
  role.list.sort((a, b) => (b.lastMessageAt || "").localeCompare(a.lastMessageAt || ""));
}

const conversationsSlice = createSlice({
  name: "conversations",
  initialState,
  reducers: {
    /** Optimistic bubble while the request is in flight. */
    addPendingMessage(
      state,
      action: PayloadAction<{ role: ConversationRole; message: PendingConversationMessage }>,
    ) {
      const { role, message } = action.payload;
      const thread = (state[role].threads[message.conversationId] ||= emptyThread());
      upsertMessage(thread, { ...message, pending: "sending" });
    },
    removePendingMessage(state, action: PayloadAction<{ role: ConversationRole; conversationId: number; clientNonce: string }>) {
      const thread = state[action.payload.role].threads[action.payload.conversationId];
      if (thread) thread.messages = thread.messages.filter((m) => m.clientNonce !== action.payload.clientNonce || !m.pending);
    },
    conversationEventReceived(
      state,
      action: PayloadAction<{ role: ConversationRole; event: ConversationRealtimeEvent; openConversationId: number | null; selfId?: number | null }>,
    ) {
      const { role, event, openConversationId, selfId } = action.payload;
      const roleState = state[role];
      if (event.type === "message") {
        const thread = roleState.threads[event.conversationId];
        if (thread) upsertMessage(thread, event.message);
        const isOwn =
          role === "host" ? event.message.senderHostId != null && event.message.senderHostId === selfId : event.message.senderType === "guest";
        bumpList(roleState, event.message, role, openConversationId === event.conversationId || isOwn);
        if (roleState.typing[event.conversationId]) delete roleState.typing[event.conversationId];
        if (role === "guest" && event.message.senderType !== "guest" && openConversationId !== event.conversationId) {
          roleState.unreadTotal += 1;
        }
      } else if (event.type === "typing") {
        const fromOther = role === "host" ? event.participantType === "guest" || event.participantId !== selfId : event.participantType === "host";
        if (fromOther) roleState.typing[event.conversationId] = { name: event.name, at: Date.now() };
      } else if (event.type === "read") {
        const thread = roleState.threads[event.conversationId];
        if (role === "host" && event.participantType === "guest" && thread?.conversation) {
          thread.conversation.guestLastReadMessageId = Math.max(thread.conversation.guestLastReadMessageId, event.lastReadMessageId);
        }
        if (role === "guest" && event.participantType === "host" && thread) {
          thread.hostLastReadMessageId = Math.max(thread.hostLastReadMessageId, event.lastReadMessageId);
        }
      }
    },
    clearTyping(state, action: PayloadAction<{ role: ConversationRole; conversationId: number }>) {
      delete state[action.payload.role].typing[action.payload.conversationId];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchConversations.pending, (state, action) => {
        const r = state[action.meta.arg.role];
        if (!action.meta.arg.silent) r.listLoading = true;
        r.listError = null;
      })
      .addCase(fetchConversations.fulfilled, (state, action) => {
        const r = state[action.payload.role];
        r.listLoading = false;
        r.listLoaded = true;
        r.list = action.payload.conversations;
        r.counts = action.payload.counts;
        if (action.payload.role === "guest") r.unreadTotal = r.list.reduce((a, c) => a + c.unreadCount, 0);
      })
      .addCase(fetchConversations.rejected, (state, action) => {
        const r = state[action.meta.arg.role];
        r.listLoading = false;
        r.listLoaded = true;
        r.listError = action.payload || "Error";
      })
      .addCase(fetchConversation.pending, (state, action) => {
        const { role, id, beforeId, silent } = action.meta.arg;
        const t = (state[role].threads[id] ||= emptyThread());
        if (beforeId) t.loadingOlder = true;
        else if (!silent) t.loading = !t.conversation;
        t.error = null;
      })
      .addCase(fetchConversation.fulfilled, (state, action) => {
        const { role, id, data, older } = action.payload;
        const t = (state[role].threads[id] ||= emptyThread());
        t.loading = false;
        t.loadingOlder = false;
        t.conversation = data.conversation;
        if (older) {
          const known = new Set(t.messages.map((m) => m.id));
          t.messages = [...data.messages.filter((m) => !known.has(m.id)), ...t.messages];
          t.hasMore = data.hasMore;
        } else {
          const pending = t.messages.filter((m) => m.pending && !data.messages.some((d) => d.clientNonce === m.clientNonce));
          // Keep already-loaded older pages when refreshing the latest page.
          const oldestFresh = data.messages[0]?.id ?? Infinity;
          const olderKept = t.messages.filter((m) => !m.pending && m.id < oldestFresh);
          t.messages = [...olderKept, ...data.messages, ...pending];
          if (!olderKept.length) t.hasMore = data.hasMore;
          if (data.variables) t.variables = data.variables;
          if (data.context) t.context = data.context;
          if (data.scheduled) t.scheduled = data.scheduled;
        }
        if (data.hostLastReadMessageId != null) t.hostLastReadMessageId = data.hostLastReadMessageId;
        if (data.marinaSlug !== undefined) t.marinaSlug = data.marinaSlug;
        if (data.marinaPhone !== undefined) t.marinaPhone = data.marinaPhone;
        if (data.guestBlocked !== undefined) t.guestBlocked = data.guestBlocked;
        if (data.blocked !== undefined) t.blocked = data.blocked;
        if (data.reports !== undefined) t.reports = data.reports;
        if (data.audit && !older) t.audit = data.audit;
        const listItem = state[role].list.find((c) => c.id === id);
        if (listItem) Object.assign(listItem, { ...data.conversation, unreadCount: listItem.unreadCount });
      })
      .addCase(fetchConversation.rejected, (state, action) => {
        const t = (state[action.meta.arg.role].threads[action.meta.arg.id] ||= emptyThread());
        t.loading = false;
        t.loadingOlder = false;
        t.error = action.payload || "Error";
      })
      .addCase(sendConversationMessage.fulfilled, (state, action) => {
        const { role, conversationId, message } = action.payload;
        const t = (state[role].threads[conversationId] ||= emptyThread());
        upsertMessage(t, message);
        bumpList(state[role], message, role, true);
        const conv = state[role].list.find((c) => c.id === conversationId);
        if (role === "host" && conv && !conv.assignedHostId && message.kind !== "note") conv.assignedHostId = message.senderHostId;
      })
      .addCase(sendConversationMessage.rejected, (state, action) => {
        if (!action.payload) return;
        const t = state[action.payload.role].threads[action.payload.conversationId];
        const m = t?.messages.find((x) => x.clientNonce === action.payload.clientNonce);
        if (m) m.pending = "failed";
      })
      .addCase(markConversationRead.fulfilled, (state, action) => {
        const r = state[action.payload.role];
        const conv = r.list.find((c) => c.id === action.payload.id);
        if (conv) {
          if (action.payload.role === "guest") r.unreadTotal = Math.max(0, r.unreadTotal - conv.unreadCount);
          if (action.payload.role === "host" && conv.unreadCount && r.counts.unread) r.counts.unread -= 1;
          conv.unreadCount = 0;
        }
      })
      .addCase(fetchGuestUnread.fulfilled, (state, action) => {
        state.guest.unreadTotal = action.payload;
      })
      .addCase(updateHostConversation.fulfilled, (state, action) => {
        const c = action.payload;
        const idx = state.host.list.findIndex((x) => x.id === c.id);
        if (idx >= 0) state.host.list[idx] = { ...c, unreadCount: state.host.list[idx].unreadCount };
        const t = state.host.threads[c.id];
        if (t) t.conversation = c;
      })
      .addCase(setGuestBlocked.fulfilled, (state, action) => {
        const t = state.host.threads[action.payload.id];
        if (t) t.guestBlocked = action.payload.guestBlocked;
      })
      .addCase(updateConversationReport.fulfilled, (state, action) => {
        const t = state.platform.threads[action.payload.conversationId];
        if (t) t.reports = t.reports.map((r) => (r.id === action.payload.id ? action.payload : r));
      })
      .addCase(fetchConversationTeam.fulfilled, (state, action) => {
        state.team = action.payload;
      })
      .addCase(scheduleConversationMessage.fulfilled, (state, action) => {
        const t = state.host.threads[action.payload.conversationId];
        if (t) t.scheduled = [...t.scheduled, action.payload].sort((a, b) => a.sendAt.localeCompare(b.sendAt));
      })
      .addCase(cancelScheduledMessage.fulfilled, (state, action) => {
        const t = state.host.threads[action.payload.conversationId];
        if (t) t.scheduled = t.scheduled.filter((s) => s.id !== action.payload.id);
      })
      .addCase(fetchConversationTemplates.pending, (state) => {
        state.templatesLoading = true;
      })
      .addCase(fetchConversationTemplates.fulfilled, (state, action) => {
        state.templatesLoading = false;
        state.templates = action.payload;
      })
      .addCase(fetchConversationTemplates.rejected, (state) => {
        state.templatesLoading = false;
      })
      .addCase(saveConversationTemplate.pending, (state) => {
        state.saving = true;
      })
      .addCase(saveConversationTemplate.fulfilled, (state, action) => {
        state.saving = false;
        const i = state.templates.findIndex((t) => t.id === action.payload.id);
        if (i >= 0) state.templates[i] = action.payload;
        else state.templates.unshift(action.payload);
      })
      .addCase(saveConversationTemplate.rejected, (state) => {
        state.saving = false;
      })
      .addCase(deleteConversationTemplate.fulfilled, (state, action) => {
        state.templates = state.templates.filter((t) => t.id !== action.payload);
        state.automations = state.automations.map((a) => (a.templateId === action.payload ? { ...a, isActive: false } : a));
      })
      .addCase(fetchConversationAutomations.pending, (state) => {
        state.automationsLoading = true;
      })
      .addCase(fetchConversationAutomations.fulfilled, (state, action) => {
        state.automationsLoading = false;
        state.automations = action.payload;
      })
      .addCase(fetchConversationAutomations.rejected, (state) => {
        state.automationsLoading = false;
      })
      .addCase(saveConversationAutomation.pending, (state) => {
        state.saving = true;
      })
      .addCase(saveConversationAutomation.fulfilled, (state, action) => {
        state.saving = false;
        const i = state.automations.findIndex((a) => a.id === action.payload.id);
        if (i >= 0) state.automations[i] = action.payload;
        else state.automations.push(action.payload);
      })
      .addCase(saveConversationAutomation.rejected, (state) => {
        state.saving = false;
      })
      .addCase(deleteConversationAutomation.fulfilled, (state, action) => {
        state.automations = state.automations.filter((a) => a.id !== action.payload);
      })
      .addCase(fetchConversationSettings.fulfilled, (state, action) => {
        state.settings = action.payload;
      })
      .addCase(saveConversationSettings.pending, (state) => {
        state.saving = true;
      })
      .addCase(saveConversationSettings.fulfilled, (state, action) => {
        state.saving = false;
        state.settings = action.payload;
      })
      .addCase(saveConversationSettings.rejected, (state) => {
        state.saving = false;
      })
      .addCase(uploadConversationFiles.pending, (state) => {
        state.uploading = true;
      })
      .addCase(uploadConversationFiles.fulfilled, (state) => {
        state.uploading = false;
      })
      .addCase(uploadConversationFiles.rejected, (state) => {
        state.uploading = false;
      });
  },
});

export const { addPendingMessage, removePendingMessage, conversationEventReceived, clearTyping } = conversationsSlice.actions;
export default conversationsSlice.reducer;
