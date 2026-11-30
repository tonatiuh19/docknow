import { createAsyncThunk, createSelector, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import axios from "axios";
import { toApiErrorMessage } from "@/lib/utils";
import type { RootState } from "../index";
import type {
  SlipAddonCategory,
  SlipPlannerResponse,
  SlipStudioAddonCatalogItem,
  SlipStudioMeterReading,
  SlipStudioOpsItem,
  SlipStudioOpsResponse,
} from "@shared/slipStudio";

export type SlipStudioMode = "live" | "edit";

export interface SlipLayoutApiResponse {
  success: boolean;
  data: {
    marinaId: number;
    version: number;
    layout: Record<string, unknown> | null;
    updatedAt?: string | null;
  };
}

export interface SlipLayoutSaveResponse {
  success: boolean;
  data: {
    marinaId: number;
    version: number;
    updatedAt?: string | null;
  };
}

export interface BoatInsurancePatchResponse {
  success: boolean;
  boat: {
    id: number;
    name: string;
    insuranceProvider: string | null;
    insurancePolicyNumber: string | null;
    insuranceExpiresOn: string | null;
  };
}

interface SlipStudioState {
  mode: SlipStudioMode;
  selectedDate: string;
  opsMarinaId: number | null;
  opsDate: string | null;
  ops: SlipStudioOpsItem[];
  catalog: SlipStudioAddonCatalogItem[];
  summary: SlipStudioOpsResponse["summary"] | null;
  electricityRatePerKwh: number | null;
  electricityBillingMode: string | null;
  opsLoading: boolean;
  opsError: string | null;
  deviceMutating: boolean;
  deviceError: string | null;
  lastReading: SlipStudioMeterReading | null;
  lastCharge: {
    id: number;
    booking_id: number;
    amount_usd: number;
    description: string;
    kwh?: number;
  } | null;
  insuranceMutating: boolean;
  insuranceError: string | null;
  addonMutating: boolean;
  addonError: string | null;
  planner: SlipPlannerResponse | null;
  plannerLoading: boolean;
  plannerError: string | null;
}

const todayIso = () => new Date().toISOString().slice(0, 10);

const initialState: SlipStudioState = {
  mode: "live",
  selectedDate: todayIso(),
  opsMarinaId: null,
  opsDate: null,
  ops: [],
  catalog: [],
  summary: null,
  electricityRatePerKwh: null,
  electricityBillingMode: null,
  opsLoading: false,
  opsError: null,
  deviceMutating: false,
  deviceError: null,
  lastReading: null,
  lastCharge: null,
  insuranceMutating: false,
  insuranceError: null,
  addonMutating: false,
  addonError: null,
  planner: null,
  plannerLoading: false,
  plannerError: null,
};

function hostAuthHeader(getState: () => unknown) {
  const { hostAuth } = getState() as RootState;
  return { Authorization: `Bearer ${hostAuth.sessionToken}` };
}

export const fetchSlipStudioOps = createAsyncThunk<
  SlipStudioOpsResponse,
  { marinaId: number; date?: string },
  { rejectValue: string; state: RootState }
>(
  "adminSlips/fetchOps",
  async ({ marinaId, date }, { getState, rejectWithValue }) => {
    try {
      const state = getState().adminSlips;
      const { data } = await axios.get<SlipStudioOpsResponse>(
        "/api/host/marina-management/slip-studio-ops",
        {
          headers: hostAuthHeader(getState),
          params: {
            marinaId,
            date: date || state.selectedDate || todayIso(),
          },
        },
      );
      return data;
    } catch (e) {
      return rejectWithValue(
        toApiErrorMessage(e, "Could not load slip studio occupancy"),
      );
    }
  },
);

export const fetchSlipPlanner = createAsyncThunk<
  SlipPlannerResponse,
  {
    marinaId: number;
    checkIn: string;
    checkOut: string;
    lengthFt?: number | null;
    beamFt?: number | null;
    dockId?: number | null;
    berthType?: string | null;
  },
  { rejectValue: string; state: RootState }
>("adminSlips/fetchPlanner", async (payload, { getState, rejectWithValue }) => {
  try {
    const { data } = await axios.get<SlipPlannerResponse>(
      "/api/host/marina-management/slip-planner",
      {
        headers: hostAuthHeader(getState),
        params: {
          marinaId: payload.marinaId,
          checkIn: payload.checkIn,
          checkOut: payload.checkOut,
          lengthFt: payload.lengthFt || undefined,
          beamFt: payload.beamFt || undefined,
          dockId: payload.dockId || undefined,
          berthType: payload.berthType || undefined,
        },
      },
    );
    return data;
  } catch (e) {
    return rejectWithValue(
      toApiErrorMessage(e, "Could not load berth planner"),
    );
  }
});

export const createSlipDevice = createAsyncThunk<
  { device: { id: number; publicId: string; slipId: number; label: string } },
  {
    marinaId: number;
    slipId: number;
    label: string;
    deviceType?: string;
    adapterType?: string;
    catalogId?: number;
    externalDeviceId?: string;
  },
  { rejectValue: string; state: RootState }
>("adminSlips/createDevice", async (payload, { getState, rejectWithValue }) => {
  try {
    const { data } = await axios.post(
      "/api/host/marina-management/slip-devices",
      payload,
      { headers: hostAuthHeader(getState) },
    );
    return data;
  } catch (e) {
    return rejectWithValue(toApiErrorMessage(e, "Could not attach device"));
  }
});

export const addSlipMeterReading = createAsyncThunk<
  {
    reading: SlipStudioMeterReading;
    electricityRatePerKwh: number | null;
  },
  {
    deviceId: number;
    readingKwh?: number;
    simulate?: boolean;
    simulateDeltaKwh?: number;
    bookingId?: number;
    notes?: string;
  },
  { rejectValue: string; state: RootState }
>(
  "adminSlips/addReading",
  async (
    { deviceId, readingKwh, simulate, simulateDeltaKwh, bookingId, notes },
    { getState, rejectWithValue },
  ) => {
    try {
      const body: Record<string, unknown> = { bookingId, notes };
      if (simulate) {
        body.source = "simulated";
        if (simulateDeltaKwh != null) body.simulateDeltaKwh = simulateDeltaKwh;
      } else {
        body.readingKwh = readingKwh;
        body.source = "manual";
      }
      const { data } = await axios.post(
        `/api/host/marina-management/slip-devices/${deviceId}/readings`,
        body,
        { headers: hostAuthHeader(getState) },
      );
      return data;
    } catch (e) {
      return rejectWithValue(
        toApiErrorMessage(e, "Could not record meter reading"),
      );
    }
  },
);

export const chargeMeterToBooking = createAsyncThunk<
  {
    charge: {
      id: number;
      booking_id: number;
      amount_usd: number;
      description: string;
      kwh?: number;
    };
  },
  { deviceId: number; bookingId?: number; kwh?: number; description?: string },
  { rejectValue: string; state: RootState }
>(
  "adminSlips/chargeMeter",
  async ({ deviceId, ...body }, { getState, rejectWithValue }) => {
    try {
      const { data } = await axios.post(
        `/api/host/marina-management/slip-devices/${deviceId}/charge-to-booking`,
        body,
        { headers: hostAuthHeader(getState) },
      );
      return data;
    } catch (e) {
      return rejectWithValue(
        toApiErrorMessage(e, "Could not add electricity charge"),
      );
    }
  },
);

export const fetchSlipLayout = createAsyncThunk<
  SlipLayoutApiResponse["data"],
  { marinaId: number },
  { rejectValue: string; state: RootState }
>(
  "adminSlips/fetchLayout",
  async ({ marinaId }, { getState, rejectWithValue }) => {
    try {
      const { data } = await axios.get<SlipLayoutApiResponse>(
        "/api/host/marina-management/slip-layout",
        {
          headers: hostAuthHeader(getState),
          params: { marinaId },
        },
      );
      return data.data;
    } catch (e) {
      return rejectWithValue(
        toApiErrorMessage(e, "Could not load slip layout"),
      );
    }
  },
);

export const saveSlipLayout = createAsyncThunk<
  SlipLayoutSaveResponse["data"],
  { marinaId: number; layout: Record<string, unknown>; version: number },
  { rejectValue: string; state: RootState }
>(
  "adminSlips/saveLayout",
  async ({ marinaId, layout, version }, { getState, rejectWithValue }) => {
    try {
      const { data } = await axios.put<SlipLayoutSaveResponse>(
        "/api/host/marina-management/slip-layout",
        { marinaId, layout, version },
        { headers: hostAuthHeader(getState) },
      );
      return data.data;
    } catch (e) {
      return rejectWithValue(
        toApiErrorMessage(e, "Could not save slip layout"),
      );
    }
  },
);

export const fetchSlipAddons = createAsyncThunk<
  SlipStudioAddonCatalogItem[],
  { marinaId: number },
  { rejectValue: string; state: RootState }
>(
  "adminSlips/fetchAddons",
  async ({ marinaId }, { getState, rejectWithValue }) => {
    try {
      const { data } = await axios.get<{
        success: boolean;
        catalog: SlipStudioAddonCatalogItem[];
      }>("/api/host/marina-management/slip-addons", {
        headers: hostAuthHeader(getState),
        params: { marinaId },
      });
      return data.catalog || [];
    } catch (e) {
      return rejectWithValue(toApiErrorMessage(e, "Could not load add-ons"));
    }
  },
);

export const createSlipAddon = createAsyncThunk<
  SlipStudioAddonCatalogItem,
  {
    marinaId: number;
    addonKey: string;
    name: string;
    category?: SlipAddonCategory;
    description?: string;
    unitLabel?: string;
    chargeBasis?: "fixed" | "per_day" | "per_unit";
    defaultUnitPriceUsd?: number | null;
    isBillable?: boolean;
  },
  { rejectValue: string; state: RootState }
>("adminSlips/createAddon", async (payload, { getState, rejectWithValue }) => {
  try {
    const { data } = await axios.post<{
      success: boolean;
      item: SlipStudioAddonCatalogItem;
    }>("/api/host/marina-management/slip-addons", payload, {
      headers: hostAuthHeader(getState),
    });
    return data.item;
  } catch (e) {
    return rejectWithValue(toApiErrorMessage(e, "Could not create add-on"));
  }
});

export const updateSlipAddon = createAsyncThunk<
  SlipStudioAddonCatalogItem,
  {
    addonId: number;
    name?: string;
    description?: string | null;
    category?: SlipAddonCategory;
    unitLabel?: string | null;
    chargeBasis?: "fixed" | "per_day" | "per_unit";
    defaultUnitPriceUsd?: number | null;
    isBillable?: boolean;
    isActive?: boolean;
  },
  { rejectValue: string; state: RootState }
>(
  "adminSlips/updateAddon",
  async ({ addonId, ...body }, { getState, rejectWithValue }) => {
    try {
      const { data } = await axios.put<{
        success: boolean;
        item: SlipStudioAddonCatalogItem;
      }>(`/api/host/marina-management/slip-addons/${addonId}`, body, {
        headers: hostAuthHeader(getState),
      });
      return data.item;
    } catch (e) {
      return rejectWithValue(toApiErrorMessage(e, "Could not update add-on"));
    }
  },
);

export const patchBookingBoatInsurance = createAsyncThunk<
  BoatInsurancePatchResponse["boat"],
  {
    bookingId: number;
    insuranceExpiresOn?: string | null;
    insuranceProvider?: string | null;
    insurancePolicyNumber?: string | null;
  },
  { rejectValue: string; state: RootState }
>(
  "adminSlips/patchBoatInsurance",
  async (
    { bookingId, insuranceExpiresOn, insuranceProvider, insurancePolicyNumber },
    { getState, rejectWithValue },
  ) => {
    try {
      const body: Record<string, unknown> = {};
      if (insuranceExpiresOn !== undefined) {
        body.insuranceExpiresOn = insuranceExpiresOn;
      }
      if (insuranceProvider !== undefined) {
        body.insuranceProvider = insuranceProvider;
      }
      if (insurancePolicyNumber !== undefined) {
        body.insurancePolicyNumber = insurancePolicyNumber;
      }
      const { data } = await axios.patch<BoatInsurancePatchResponse>(
        `/api/host/bookings/${bookingId}/boat-insurance`,
        body,
        { headers: hostAuthHeader(getState) },
      );
      return data.boat;
    } catch (e) {
      return rejectWithValue(
        toApiErrorMessage(e, "Could not update boat insurance"),
      );
    }
  },
);

const adminSlipsSlice = createSlice({
  name: "adminSlips",
  initialState,
  reducers: {
    setSlipStudioMode: (state, action: PayloadAction<SlipStudioMode>) => {
      state.mode = action.payload;
    },
    setSlipStudioDate: (state, action: PayloadAction<string>) => {
      state.selectedDate = action.payload || todayIso();
    },
    clearSlipStudioDeviceError: (state) => {
      state.deviceError = null;
      state.insuranceError = null;
      state.addonError = null;
    },
    clearSlipStudioLastActions: (state) => {
      state.lastReading = null;
      state.lastCharge = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSlipStudioOps.pending, (state) => {
        state.opsLoading = true;
        state.opsError = null;
      })
      .addCase(fetchSlipStudioOps.fulfilled, (state, action) => {
        state.opsLoading = false;
        state.opsMarinaId = action.payload.marinaId;
        state.opsDate = action.payload.date;
        state.ops = action.payload.slips;
        state.catalog = action.payload.catalog;
        state.summary = action.payload.summary;
        state.electricityRatePerKwh = action.payload.electricityRatePerKwh;
        state.electricityBillingMode = action.payload.electricityBillingMode;
      })
      .addCase(fetchSlipStudioOps.rejected, (state, action) => {
        state.opsLoading = false;
        state.opsError = action.payload || "Failed to load ops";
      })
      .addCase(fetchSlipPlanner.pending, (state) => {
        state.plannerLoading = true;
        state.plannerError = null;
      })
      .addCase(fetchSlipPlanner.fulfilled, (state, action) => {
        state.plannerLoading = false;
        state.planner = action.payload;
      })
      .addCase(fetchSlipPlanner.rejected, (state, action) => {
        state.plannerLoading = false;
        state.plannerError = action.payload || "Failed to load planner";
        state.planner = null;
      })
      .addCase(createSlipDevice.pending, (state) => {
        state.deviceMutating = true;
        state.deviceError = null;
      })
      .addCase(createSlipDevice.fulfilled, (state) => {
        state.deviceMutating = false;
      })
      .addCase(createSlipDevice.rejected, (state, action) => {
        state.deviceMutating = false;
        state.deviceError = action.payload || "Failed to create device";
      })
      .addCase(addSlipMeterReading.pending, (state) => {
        state.deviceMutating = true;
        state.deviceError = null;
      })
      .addCase(addSlipMeterReading.fulfilled, (state, action) => {
        state.deviceMutating = false;
        state.lastReading = action.payload.reading;
      })
      .addCase(addSlipMeterReading.rejected, (state, action) => {
        state.deviceMutating = false;
        state.deviceError = action.payload || "Failed to add reading";
      })
      .addCase(chargeMeterToBooking.pending, (state) => {
        state.deviceMutating = true;
        state.deviceError = null;
      })
      .addCase(chargeMeterToBooking.fulfilled, (state, action) => {
        state.deviceMutating = false;
        state.lastCharge = action.payload.charge;
      })
      .addCase(chargeMeterToBooking.rejected, (state, action) => {
        state.deviceMutating = false;
        state.deviceError = action.payload || "Failed to charge booking";
      })
      .addCase(fetchSlipAddons.fulfilled, (state, action) => {
        state.catalog = action.payload;
      })
      .addCase(fetchSlipAddons.rejected, (state, action) => {
        state.addonError = action.payload || "Failed to load add-ons";
      })
      .addCase(createSlipAddon.pending, (state) => {
        state.addonMutating = true;
        state.addonError = null;
      })
      .addCase(createSlipAddon.fulfilled, (state, action) => {
        state.addonMutating = false;
        const idx = state.catalog.findIndex((c) => c.id === action.payload.id);
        if (idx >= 0) {
          state.catalog[idx] = action.payload;
        } else {
          state.catalog.push(action.payload);
        }
      })
      .addCase(createSlipAddon.rejected, (state, action) => {
        state.addonMutating = false;
        state.addonError = action.payload || "Failed to create add-on";
      })
      .addCase(updateSlipAddon.pending, (state) => {
        state.addonMutating = true;
        state.addonError = null;
      })
      .addCase(updateSlipAddon.fulfilled, (state, action) => {
        state.addonMutating = false;
        const idx = state.catalog.findIndex((c) => c.id === action.payload.id);
        if (idx >= 0) {
          state.catalog[idx] = action.payload;
        }
      })
      .addCase(updateSlipAddon.rejected, (state, action) => {
        state.addonMutating = false;
        state.addonError = action.payload || "Failed to update add-on";
      })
      .addCase(patchBookingBoatInsurance.pending, (state) => {
        state.insuranceMutating = true;
        state.insuranceError = null;
      })
      .addCase(patchBookingBoatInsurance.fulfilled, (state) => {
        state.insuranceMutating = false;
      })
      .addCase(patchBookingBoatInsurance.rejected, (state, action) => {
        state.insuranceMutating = false;
        state.insuranceError = action.payload || "Failed to update insurance";
      });
  },
});

export const {
  setSlipStudioMode,
  setSlipStudioDate,
  clearSlipStudioDeviceError,
  clearSlipStudioLastActions,
} = adminSlipsSlice.actions;

export const selectSlipOpsById = createSelector(
  [(state: RootState) => state.adminSlips.ops],
  (ops) => {
    const map = new Map<number, SlipStudioOpsItem>();
    for (const item of ops) {
      map.set(item.slipId, item);
    }
    return map;
  },
);

export default adminSlipsSlice.reducer;
