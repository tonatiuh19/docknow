import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";
import type { RootState } from "../index";

export interface PreCheckoutStep {
  id: number;
  marina_id: number;
  marina_name: string;
  title: string;
  description: string | null;
  step_order: number;
  is_required: number;
  allow_later?: number;
  is_active: number;
  field_count?: number;
}

export interface PreCheckoutFieldRow {
  id: number;
  step_id: number;
  field_order: number;
  field_type: string;
  field_label: string;
  field_name: string;
  help_text?: string | null;
  is_required: number;
  file_types_allowed?: string | null;
  max_file_size_mb?: number | null;
  max_files?: number | null;
}

interface AdminPreCheckoutState {
  steps: PreCheckoutStep[];
  fieldsByStepId: Record<number, PreCheckoutFieldRow[]>;
  loading: boolean;
  creating: boolean;
  creatingField: boolean;
  loadingFieldsForStepId: number | null;
  error: string | null;
}

const initialState: AdminPreCheckoutState = {
  steps: [],
  fieldsByStepId: {},
  loading: false,
  creating: false,
  creatingField: false,
  loadingFieldsForStepId: null,
  error: null,
};

export const fetchHostPreCheckoutSteps = createAsyncThunk(
  "adminPreCheckout/fetchSteps",
  async (
    params: { marinaId?: number } | undefined,
    { getState, rejectWithValue },
  ) => {
    try {
      const { hostAuth } = getState() as RootState;
      const token = hostAuth.sessionToken;
      const { data } = await axios.get("/api/host/pre-checkout-steps", {
        params,
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!data.success) throw new Error("Failed to fetch pre-checkout steps");
      return data.steps as PreCheckoutStep[];
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to fetch pre-checkout steps",
      );
    }
  },
);

export const createPreCheckoutStep = createAsyncThunk(
  "adminPreCheckout/createStep",
  async (
    payload: {
      marina_id: number;
      name: string;
      description?: string;
      step_order?: number;
      is_required?: boolean;
      allow_later?: boolean;
    },
    { getState, rejectWithValue },
  ) => {
    try {
      const { hostAuth } = getState() as RootState;
      const token = hostAuth.sessionToken;
      const { data } = await axios.post("/api/host/pre-checkout-steps", payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!data.success) throw new Error("Failed to create pre-checkout step");
      return data.stepId as number;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to create pre-checkout step",
      );
    }
  },
);

export const fetchPreCheckoutStepFields = createAsyncThunk(
  "adminPreCheckout/fetchStepFields",
  async (stepId: number, { getState, rejectWithValue }) => {
    try {
      const { hostAuth } = getState() as RootState;
      const token = hostAuth.sessionToken;
      const { data } = await axios.get(
        `/api/host/pre-checkout-steps/${stepId}/fields`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      if (!data.success) throw new Error("Failed to fetch step fields");
      return {
        stepId,
        fields: (data.fields || []) as PreCheckoutFieldRow[],
      };
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to fetch step fields",
      );
    }
  },
);

export const createPreCheckoutField = createAsyncThunk(
  "adminPreCheckout/createField",
  async (
    payload: {
      step_id: number;
      field_type: string;
      field_label: string;
      field_name: string;
      help_text?: string;
      is_required?: boolean;
      field_order?: number;
      file_types_allowed?: string;
      max_file_size_mb?: number;
      max_files?: number;
    },
    { getState, rejectWithValue },
  ) => {
    try {
      const { hostAuth } = getState() as RootState;
      const token = hostAuth.sessionToken;
      const { data } = await axios.post(
        "/api/host/pre-checkout-fields",
        payload,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      if (!data.success) throw new Error("Failed to create pre-checkout field");
      return { stepId: payload.step_id, fieldId: data.fieldId as number };
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to create pre-checkout field",
      );
    }
  },
);

const adminPreCheckoutSlice = createSlice({
  name: "adminPreCheckout",
  initialState,
  reducers: {
    clearPreCheckoutError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchHostPreCheckoutSteps.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchHostPreCheckoutSteps.fulfilled, (state, action) => {
        state.loading = false;
        state.steps = action.payload;
      })
      .addCase(fetchHostPreCheckoutSteps.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(createPreCheckoutStep.pending, (state) => {
        state.creating = true;
        state.error = null;
      })
      .addCase(createPreCheckoutStep.fulfilled, (state) => {
        state.creating = false;
      })
      .addCase(createPreCheckoutStep.rejected, (state, action) => {
        state.creating = false;
        state.error = action.payload as string;
      })
      .addCase(fetchPreCheckoutStepFields.pending, (state, action) => {
        state.loadingFieldsForStepId = action.meta.arg;
        state.error = null;
      })
      .addCase(fetchPreCheckoutStepFields.fulfilled, (state, action) => {
        state.loadingFieldsForStepId = null;
        state.fieldsByStepId[action.payload.stepId] = action.payload.fields;
      })
      .addCase(fetchPreCheckoutStepFields.rejected, (state, action) => {
        state.loadingFieldsForStepId = null;
        state.error = action.payload as string;
      })
      .addCase(createPreCheckoutField.pending, (state) => {
        state.creatingField = true;
        state.error = null;
      })
      .addCase(createPreCheckoutField.fulfilled, (state) => {
        state.creatingField = false;
      })
      .addCase(createPreCheckoutField.rejected, (state, action) => {
        state.creatingField = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearPreCheckoutError } = adminPreCheckoutSlice.actions;
export default adminPreCheckoutSlice.reducer;
