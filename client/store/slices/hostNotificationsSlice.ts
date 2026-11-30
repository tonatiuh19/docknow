import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";
import type { RootState } from "../index";
import type { InAppNotification } from "@shared/api";

interface HostNotificationsState {
  inbox: InAppNotification[];
  unreadCount: number;
  inboxLoading: boolean;
  error: string | null;
}

const initialState: HostNotificationsState = {
  inbox: [],
  unreadCount: 0,
  inboxLoading: false,
  error: null,
};

export const fetchHostNotifications = createAsyncThunk(
  "hostNotifications/fetchHostNotifications",
  async (_, { getState, rejectWithValue }) => {
    try {
      const { hostAuth } = getState() as RootState;
      const token = hostAuth.sessionToken;
      const { data } = await axios.get("/api/host/notifications", {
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

export const markHostNotificationsRead = createAsyncThunk(
  "hostNotifications/markHostNotificationsRead",
  async (
    payload: { ids?: number[]; all?: boolean },
    { getState, rejectWithValue },
  ) => {
    try {
      const { hostAuth } = getState() as RootState;
      const token = hostAuth.sessionToken;
      const { data } = await axios.post(
        "/api/host/notifications/read",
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

const hostNotificationsSlice = createSlice({
  name: "hostNotifications",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchHostNotifications.pending, (state) => {
        state.inboxLoading = true;
        state.error = null;
      })
      .addCase(fetchHostNotifications.fulfilled, (state, action) => {
        state.inboxLoading = false;
        state.inbox = action.payload.notifications;
        state.unreadCount = action.payload.unread_count;
      })
      .addCase(fetchHostNotifications.rejected, (state, action) => {
        state.inboxLoading = false;
        state.error = action.payload as string;
      })
      .addCase(markHostNotificationsRead.fulfilled, (state, action) => {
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

export default hostNotificationsSlice.reducer;
