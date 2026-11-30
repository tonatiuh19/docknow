import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";
import type { InAppNotification } from "@shared/api";

const apiBaseURL =
  typeof import.meta !== "undefined" && import.meta.env?.VITE_API_URL
    ? import.meta.env.VITE_API_URL
    : "";

interface NotificationsState {
  inbox: InAppNotification[];
  unreadCount: number;
  inboxLoading: boolean;
  error: string | null;
}

const initialState: NotificationsState = {
  inbox: [],
  unreadCount: 0,
  inboxLoading: false,
  error: null,
};

export const fetchUserNotifications = createAsyncThunk(
  "notifications/fetchUserNotifications",
  async (_, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem("authToken");
      const { data } = await axios.get(`${apiBaseURL}/api/notifications`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return {
        notifications: (data.notifications || []) as InAppNotification[],
        unread_count: Number(data.unread_count || 0),
      };
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to load notifications",
      );
    }
  },
);

export const markUserNotificationsRead = createAsyncThunk(
  "notifications/markUserNotificationsRead",
  async (
    payload: { ids?: number[]; all?: boolean },
    { rejectWithValue },
  ) => {
    try {
      const token = localStorage.getItem("authToken");
      const { data } = await axios.post(
        `${apiBaseURL}/api/notifications/read`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      return {
        unread_count: Number(data.unread_count || 0),
        ids: payload.ids,
        all: payload.all,
      };
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to update notifications",
      );
    }
  },
);

const notificationsSlice = createSlice({
  name: "notifications",
  initialState,
  reducers: {
    clearNotificationsError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUserNotifications.pending, (state) => {
        state.inboxLoading = true;
        state.error = null;
      })
      .addCase(fetchUserNotifications.fulfilled, (state, action) => {
        state.inboxLoading = false;
        state.inbox = action.payload.notifications;
        state.unreadCount = action.payload.unread_count;
      })
      .addCase(fetchUserNotifications.rejected, (state, action) => {
        state.inboxLoading = false;
        state.error = action.payload as string;
      })
      .addCase(markUserNotificationsRead.fulfilled, (state, action) => {
        state.unreadCount = action.payload.unread_count;
        const now = new Date().toISOString();
        state.inbox = state.inbox.map((item) => {
          if (item.read_at) return item;
          if (action.payload.all) {
            return { ...item, read_at: now };
          }
          if (action.payload.ids?.includes(item.id)) {
            return { ...item, read_at: now };
          }
          return item;
        });
      });
  },
});

export const { clearNotificationsError } = notificationsSlice.actions;
export default notificationsSlice.reducer;
