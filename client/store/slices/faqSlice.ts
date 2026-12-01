import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";
import { apiContentLang } from "@/lib/apiLang";

/** FAQs are stored in English + Spanish; the API returns the site language (English fallback). */
const faqLang = apiContentLang;
import type {
  FaqCategory,
  FaqQuestion,
  FaqCategoriesApiResponse,
  FaqQuestionsApiResponse,
} from "@shared/api";

// ─── Thunks ──────────────────────────────────────────────────────────────────

export const fetchFaqCategories = createAsyncThunk(
  "faq/fetchCategories",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axios.get<FaqCategoriesApiResponse>(
        "/api/faq/categories",
        { params: { lang: faqLang() } },
      );
      if (!data.success || !data.data)
        throw new Error("Failed to load FAQ categories");
      return data.data;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to fetch FAQ categories",
      );
    }
  },
);

export const fetchFaqQuestions = createAsyncThunk(
  "faq/fetchQuestions",
  async (
    params: { category?: string; featured?: boolean; search?: string } = {},
    { rejectWithValue },
  ) => {
    try {
      const { data } = await axios.get<FaqQuestionsApiResponse>(
        "/api/faq/questions",
        { params: { ...params, lang: faqLang() } },
      );
      if (!data.success || !data.data)
        throw new Error("Failed to load FAQ questions");
      return data.data;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to fetch FAQ questions",
      );
    }
  },
);

// ─── State ───────────────────────────────────────────────────────────────────

interface FaqState {
  categories: FaqCategory[];
  questions: FaqQuestion[];
  categoriesLoading: boolean;
  questionsLoading: boolean;
  error: string | null;
  activeCategory: string | null;
  searchTerm: string;
}

const initialState: FaqState = {
  categories: [],
  questions: [],
  categoriesLoading: false,
  questionsLoading: false,
  error: null,
  activeCategory: null,
  searchTerm: "",
};

// ─── Slice ───────────────────────────────────────────────────────────────────

const faqSlice = createSlice({
  name: "faq",
  initialState,
  reducers: {
    setActiveCategory(state, action) {
      state.activeCategory = action.payload;
    },
    setSearchTerm(state, action) {
      state.searchTerm = action.payload;
    },
    clearFaqError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // categories
    builder
      .addCase(fetchFaqCategories.pending, (state) => {
        state.categoriesLoading = true;
        state.error = null;
      })
      .addCase(fetchFaqCategories.fulfilled, (state, action) => {
        state.categoriesLoading = false;
        state.categories = action.payload;
      })
      .addCase(fetchFaqCategories.rejected, (state, action) => {
        state.categoriesLoading = false;
        state.error = action.payload as string;
      });

    // questions
    builder
      .addCase(fetchFaqQuestions.pending, (state) => {
        state.questionsLoading = true;
        state.error = null;
      })
      .addCase(fetchFaqQuestions.fulfilled, (state, action) => {
        state.questionsLoading = false;
        state.questions = action.payload;
      })
      .addCase(fetchFaqQuestions.rejected, (state, action) => {
        state.questionsLoading = false;
        state.error = action.payload as string;
      });
  },
});

export const { setActiveCategory, setSearchTerm, clearFaqError } =
  faqSlice.actions;
export default faqSlice.reducer;
