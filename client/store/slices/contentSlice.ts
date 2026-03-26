import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";
import type { ContentPage, ContentPageApiResponse } from "@shared/api";

const apiBaseURL =
  typeof import.meta !== "undefined" && import.meta.env?.VITE_API_URL
    ? import.meta.env.VITE_API_URL
    : "";

export const fetchContentPage = createAsyncThunk(
  "content/fetchContentPage",
  async (slug: string) => {
    const { data } = await axios.get<ContentPageApiResponse>(
      `${apiBaseURL}/api/content/${slug}`,
    );

    if (!data.success || !data.data) {
      throw new Error(data.error || "Failed to fetch content page");
    }

    return data.data;
  },
);

interface ContentState {
  pages: Record<string, ContentPage>;
  loading: boolean;
  error: string | null;
}

const initialState: ContentState = {
  pages: {},
  loading: false,
  error: null,
};

const contentSlice = createSlice({
  name: "content",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchContentPage.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchContentPage.fulfilled, (state, action) => {
        state.loading = false;
        state.pages[action.payload.slug] = action.payload;
      })
      .addCase(fetchContentPage.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Failed to fetch content page";
      });
  },
});

export default contentSlice.reducer;
