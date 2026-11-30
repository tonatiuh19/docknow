import { createAsyncThunk, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import axios from "axios";
import { toApiErrorMessage } from "@/lib/utils";
import type { RootState } from "../index";
import type {
  MarketingConnectionPublic,
  MarketingNetworkCatalogItem,
  MarketingNetworkId,
  MarketingPost,
  MarketingPostStatus,
  UpsertMarketingPostRequest,
} from "@shared/marketing";

interface AdminMarketingState {
  networks: MarketingNetworkCatalogItem[];
  connections: MarketingConnectionPublic[];
  posts: MarketingPost[];
  selectedPost: MarketingPost | null;
  networksLoading: boolean;
  connectionsLoading: boolean;
  postsLoading: boolean;
  postLoading: boolean;
  saving: boolean;
  connecting: boolean;
  actionLoading: boolean;
  error: string | null;
  statusFilter: MarketingPostStatus | "all";
}

const initialState: AdminMarketingState = {
  networks: [],
  connections: [],
  posts: [],
  selectedPost: null,
  networksLoading: false,
  connectionsLoading: false,
  postsLoading: false,
  postLoading: false,
  saving: false,
  connecting: false,
  actionLoading: false,
  error: null,
  statusFilter: "all",
};

function authHeaders(token: string | null) {
  return { Authorization: `Bearer ${token}` };
}

function upsertPost(list: MarketingPost[], post: MarketingPost): MarketingPost[] {
  const idx = list.findIndex((p) => p.id === post.id);
  if (idx < 0) return [post, ...list];
  const next = [...list];
  next[idx] = post;
  return next;
}

export const fetchMarketingNetworks = createAsyncThunk(
  "adminMarketing/fetchNetworks",
  async (_, { getState, rejectWithValue }) => {
    try {
      const { sessionToken } = (getState() as RootState).hostAuth;
      const { data } = await axios.get("/api/host/marketing/networks", {
        headers: authHeaders(sessionToken),
      });
      if (!data?.success) {
        return rejectWithValue(data?.error || "Failed to load networks");
      }
      return data.networks as MarketingNetworkCatalogItem[];
    } catch (err) {
      return rejectWithValue(
        toApiErrorMessage(err, "Failed to load marketing networks"),
      );
    }
  },
);

export const fetchMarketingConnections = createAsyncThunk(
  "adminMarketing/fetchConnections",
  async (marinaId: number, { getState, rejectWithValue }) => {
    try {
      const { sessionToken } = (getState() as RootState).hostAuth;
      const { data } = await axios.get("/api/host/marketing/connections", {
        headers: authHeaders(sessionToken),
        params: { marinaId },
      });
      if (!data?.success) {
        return rejectWithValue(data?.error || "Failed to load connections");
      }
      return data.connections as MarketingConnectionPublic[];
    } catch (err) {
      return rejectWithValue(
        toApiErrorMessage(err, "Failed to load connections"),
      );
    }
  },
);

export const connectMarketingNetworkManual = createAsyncThunk(
  "adminMarketing/connectManual",
  async (
    payload: {
      marinaId: number;
      network: MarketingNetworkId;
      externalAccountId: string;
      externalAccountName?: string;
      accessToken: string;
    },
    { getState, rejectWithValue },
  ) => {
    try {
      const { sessionToken } = (getState() as RootState).hostAuth;
      const { data } = await axios.post(
        "/api/host/marketing/connections/manual",
        payload,
        { headers: authHeaders(sessionToken) },
      );
      if (!data?.success) {
        return rejectWithValue(data?.error || "Failed to connect network");
      }
      return data.connection as MarketingConnectionPublic;
    } catch (err) {
      return rejectWithValue(
        toApiErrorMessage(err, "Failed to connect network"),
      );
    }
  },
);

export const disconnectMarketingConnection = createAsyncThunk(
  "adminMarketing/disconnect",
  async (connectionId: number, { getState, rejectWithValue }) => {
    try {
      const { sessionToken } = (getState() as RootState).hostAuth;
      const { data } = await axios.delete(
        `/api/host/marketing/connections/${connectionId}`,
        { headers: authHeaders(sessionToken) },
      );
      if (!data?.success) {
        return rejectWithValue(data?.error || "Failed to disconnect");
      }
      return connectionId;
    } catch (err) {
      return rejectWithValue(
        toApiErrorMessage(err, "Failed to disconnect network"),
      );
    }
  },
);

export const fetchMarketingPosts = createAsyncThunk(
  "adminMarketing/fetchPosts",
  async (
    args: {
      marinaId: number;
      status?: MarketingPostStatus | "";
      from?: string;
      to?: string;
    },
    { getState, rejectWithValue },
  ) => {
    try {
      const { sessionToken } = (getState() as RootState).hostAuth;
      const { data } = await axios.get("/api/host/marketing/posts", {
        headers: authHeaders(sessionToken),
        params: {
          marinaId: args.marinaId,
          ...(args.status ? { status: args.status } : {}),
          ...(args.from ? { from: args.from } : {}),
          ...(args.to ? { to: args.to } : {}),
        },
      });
      if (!data?.success) {
        return rejectWithValue(data?.error || "Failed to load posts");
      }
      return data.posts as MarketingPost[];
    } catch (err) {
      return rejectWithValue(toApiErrorMessage(err, "Failed to load posts"));
    }
  },
);

export const fetchMarketingPost = createAsyncThunk(
  "adminMarketing/fetchPost",
  async (postId: number, { getState, rejectWithValue }) => {
    try {
      const { sessionToken } = (getState() as RootState).hostAuth;
      const { data } = await axios.get(
        `/api/host/marketing/posts/${postId}`,
        { headers: authHeaders(sessionToken) },
      );
      if (!data?.success) {
        return rejectWithValue(data?.error || "Failed to load post");
      }
      return data.post as MarketingPost;
    } catch (err) {
      return rejectWithValue(toApiErrorMessage(err, "Failed to load post"));
    }
  },
);

export const createMarketingPost = createAsyncThunk(
  "adminMarketing/createPost",
  async (
    payload: UpsertMarketingPostRequest & { marinaId: number },
    { getState, rejectWithValue },
  ) => {
    try {
      const { sessionToken } = (getState() as RootState).hostAuth;
      const { data } = await axios.post("/api/host/marketing/posts", payload, {
        headers: authHeaders(sessionToken),
      });
      if (!data?.success) {
        return rejectWithValue(data?.error || "Failed to create post");
      }
      return data.post as MarketingPost;
    } catch (err) {
      return rejectWithValue(toApiErrorMessage(err, "Failed to create post"));
    }
  },
);

export const updateMarketingPost = createAsyncThunk(
  "adminMarketing/updatePost",
  async (
    payload: UpsertMarketingPostRequest & { postId: number },
    { getState, rejectWithValue },
  ) => {
    try {
      const { sessionToken } = (getState() as RootState).hostAuth;
      const { postId, ...body } = payload;
      const { data } = await axios.put(
        `/api/host/marketing/posts/${postId}`,
        body,
        { headers: authHeaders(sessionToken) },
      );
      if (!data?.success) {
        return rejectWithValue(data?.error || "Failed to update post");
      }
      return data.post as MarketingPost;
    } catch (err) {
      return rejectWithValue(toApiErrorMessage(err, "Failed to update post"));
    }
  },
);

export const submitMarketingPost = createAsyncThunk(
  "adminMarketing/submitPost",
  async (postId: number, { getState, rejectWithValue }) => {
    try {
      const { sessionToken } = (getState() as RootState).hostAuth;
      const { data } = await axios.post(
        `/api/host/marketing/posts/${postId}/submit`,
        {},
        { headers: authHeaders(sessionToken) },
      );
      if (!data?.success) {
        return rejectWithValue(data?.error || "Failed to submit post");
      }
      return data.post as MarketingPost;
    } catch (err) {
      return rejectWithValue(toApiErrorMessage(err, "Failed to submit post"));
    }
  },
);

export const approveMarketingPost = createAsyncThunk(
  "adminMarketing/approvePost",
  async (
    payload: {
      postId: number;
      scheduledAt?: string | null;
      publishNow?: boolean;
    },
    { getState, rejectWithValue },
  ) => {
    try {
      const { sessionToken } = (getState() as RootState).hostAuth;
      const { postId, ...body } = payload;
      const { data } = await axios.post(
        `/api/host/marketing/posts/${postId}/approve`,
        body,
        { headers: authHeaders(sessionToken) },
      );
      if (!data?.success) {
        return rejectWithValue(data?.error || "Failed to approve post");
      }
      return data.post as MarketingPost;
    } catch (err) {
      return rejectWithValue(toApiErrorMessage(err, "Failed to approve post"));
    }
  },
);

export const rejectMarketingPost = createAsyncThunk(
  "adminMarketing/rejectPost",
  async (
    payload: { postId: number; note?: string },
    { getState, rejectWithValue },
  ) => {
    try {
      const { sessionToken } = (getState() as RootState).hostAuth;
      const { postId, note } = payload;
      const { data } = await axios.post(
        `/api/host/marketing/posts/${postId}/reject`,
        { note },
        { headers: authHeaders(sessionToken) },
      );
      if (!data?.success) {
        return rejectWithValue(data?.error || "Failed to reject post");
      }
      return data.post as MarketingPost;
    } catch (err) {
      return rejectWithValue(toApiErrorMessage(err, "Failed to reject post"));
    }
  },
);

export const publishMarketingPost = createAsyncThunk(
  "adminMarketing/publishPost",
  async (postId: number, { getState, rejectWithValue }) => {
    try {
      const { sessionToken } = (getState() as RootState).hostAuth;
      const { data } = await axios.post(
        `/api/host/marketing/posts/${postId}/publish`,
        {},
        { headers: authHeaders(sessionToken) },
      );
      if (!data?.success) {
        return rejectWithValue(data?.error || "Failed to publish post");
      }
      return data.post as MarketingPost;
    } catch (err) {
      return rejectWithValue(toApiErrorMessage(err, "Failed to publish post"));
    }
  },
);

export const cancelMarketingPost = createAsyncThunk(
  "adminMarketing/cancelPost",
  async (postId: number, { getState, rejectWithValue }) => {
    try {
      const { sessionToken } = (getState() as RootState).hostAuth;
      const { data } = await axios.post(
        `/api/host/marketing/posts/${postId}/cancel`,
        {},
        { headers: authHeaders(sessionToken) },
      );
      if (!data?.success) {
        return rejectWithValue(data?.error || "Failed to cancel post");
      }
      return data.post as MarketingPost;
    } catch (err) {
      return rejectWithValue(toApiErrorMessage(err, "Failed to cancel post"));
    }
  },
);

export const refreshMarketingPostMetrics = createAsyncThunk(
  "adminMarketing/refreshMetrics",
  async (postId: number, { getState, rejectWithValue }) => {
    try {
      const { sessionToken } = (getState() as RootState).hostAuth;
      const { data } = await axios.post(
        `/api/host/marketing/posts/${postId}/refresh-metrics`,
        {},
        { headers: authHeaders(sessionToken) },
      );
      if (!data?.success) {
        return rejectWithValue(data?.error || "Failed to refresh metrics");
      }
      return data.post as MarketingPost;
    } catch (err) {
      return rejectWithValue(
        toApiErrorMessage(err, "Failed to refresh metrics"),
      );
    }
  },
);

const adminMarketingSlice = createSlice({
  name: "adminMarketing",
  initialState,
  reducers: {
    clearMarketingError(state) {
      state.error = null;
    },
    setMarketingStatusFilter(
      state,
      action: PayloadAction<MarketingPostStatus | "all">,
    ) {
      state.statusFilter = action.payload;
    },
    clearSelectedMarketingPost(state) {
      state.selectedPost = null;
    },
    setSelectedMarketingPost(
      state,
      action: PayloadAction<MarketingPost | null>,
    ) {
      state.selectedPost = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMarketingNetworks.pending, (state) => {
        state.networksLoading = true;
        state.error = null;
      })
      .addCase(fetchMarketingNetworks.fulfilled, (state, action) => {
        state.networksLoading = false;
        state.networks = action.payload;
      })
      .addCase(fetchMarketingNetworks.rejected, (state, action) => {
        state.networksLoading = false;
        state.error = (action.payload as string) || "Failed to load networks";
      })
      .addCase(fetchMarketingConnections.pending, (state) => {
        state.connectionsLoading = true;
        state.error = null;
      })
      .addCase(fetchMarketingConnections.fulfilled, (state, action) => {
        state.connectionsLoading = false;
        state.connections = action.payload;
      })
      .addCase(fetchMarketingConnections.rejected, (state, action) => {
        state.connectionsLoading = false;
        state.error =
          (action.payload as string) || "Failed to load connections";
      })
      .addCase(connectMarketingNetworkManual.pending, (state) => {
        state.connecting = true;
        state.error = null;
      })
      .addCase(connectMarketingNetworkManual.fulfilled, (state, action) => {
        state.connecting = false;
        if (action.payload) {
          const without = state.connections.filter(
            (c) =>
              !(
                c.network === action.payload.network &&
                c.external_account_id === action.payload.external_account_id
              ),
          );
          state.connections = [action.payload, ...without];
        }
      })
      .addCase(connectMarketingNetworkManual.rejected, (state, action) => {
        state.connecting = false;
        state.error =
          (action.payload as string) || "Failed to connect network";
      })
      .addCase(disconnectMarketingConnection.pending, (state) => {
        state.connecting = true;
        state.error = null;
      })
      .addCase(disconnectMarketingConnection.fulfilled, (state, action) => {
        state.connecting = false;
        state.connections = state.connections.filter(
          (c) => c.id !== action.payload,
        );
      })
      .addCase(disconnectMarketingConnection.rejected, (state, action) => {
        state.connecting = false;
        state.error =
          (action.payload as string) || "Failed to disconnect network";
      })
      .addCase(fetchMarketingPosts.pending, (state) => {
        state.postsLoading = true;
        state.error = null;
      })
      .addCase(fetchMarketingPosts.fulfilled, (state, action) => {
        state.postsLoading = false;
        state.posts = action.payload;
      })
      .addCase(fetchMarketingPosts.rejected, (state, action) => {
        state.postsLoading = false;
        state.error = (action.payload as string) || "Failed to load posts";
      })
      .addCase(fetchMarketingPost.pending, (state) => {
        state.postLoading = true;
        state.error = null;
      })
      .addCase(fetchMarketingPost.fulfilled, (state, action) => {
        state.postLoading = false;
        state.selectedPost = action.payload;
        state.posts = upsertPost(state.posts, action.payload);
      })
      .addCase(fetchMarketingPost.rejected, (state, action) => {
        state.postLoading = false;
        state.error = (action.payload as string) || "Failed to load post";
      })
      .addCase(createMarketingPost.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createMarketingPost.fulfilled, (state, action) => {
        state.saving = false;
        state.posts = upsertPost(state.posts, action.payload);
        state.selectedPost = action.payload;
      })
      .addCase(createMarketingPost.rejected, (state, action) => {
        state.saving = false;
        state.error = (action.payload as string) || "Failed to create post";
      })
      .addCase(updateMarketingPost.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(updateMarketingPost.fulfilled, (state, action) => {
        state.saving = false;
        state.posts = upsertPost(state.posts, action.payload);
        state.selectedPost = action.payload;
      })
      .addCase(updateMarketingPost.rejected, (state, action) => {
        state.saving = false;
        state.error = (action.payload as string) || "Failed to update post";
      });

    const actionThunks = [
      submitMarketingPost,
      approveMarketingPost,
      rejectMarketingPost,
      publishMarketingPost,
      cancelMarketingPost,
      refreshMarketingPostMetrics,
    ] as const;

    for (const thunk of actionThunks) {
      builder
        .addCase(thunk.pending, (state) => {
          state.actionLoading = true;
          state.error = null;
        })
        .addCase(thunk.fulfilled, (state, action) => {
          state.actionLoading = false;
          state.posts = upsertPost(state.posts, action.payload);
          state.selectedPost = action.payload;
        })
        .addCase(thunk.rejected, (state, action) => {
          state.actionLoading = false;
          state.error =
            (action.payload as string) || "Marketing action failed";
        });
    }
  },
});

export const {
  clearMarketingError,
  setMarketingStatusFilter,
  clearSelectedMarketingPost,
  setSelectedMarketingPost,
} = adminMarketingSlice.actions;

export default adminMarketingSlice.reducer;
