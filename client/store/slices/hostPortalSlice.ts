import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import axios from "axios";
import type {
  HostPortalMarina,
  HostPortalMarinasResponse,
  HostPortalBrandingResponse,
  UpdateHostPortalBrandingRequest,
} from "@shared/api";
import { canManagePortalBranding } from "@shared/hostPortalBranding";
import { toApiErrorMessage } from "@/lib/utils";
import type { RootState } from "../index";

const SELECTED_MARINA_KEY = "docknow_host_portal_marina_id";

function canUseLocalStorage(): boolean {
  try {
    return typeof localStorage !== "undefined" && localStorage != null;
  } catch {
    return false;
  }
}

function coerceMarinaId(value: unknown): number | null {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function readStoredMarinaId(): number | null {
  if (!canUseLocalStorage()) return null;
  return coerceMarinaId(localStorage.getItem(SELECTED_MARINA_KEY));
}

function writeStoredMarinaId(marinaId: number | null) {
  if (!canUseLocalStorage()) return;
  if (marinaId == null) {
    localStorage.removeItem(SELECTED_MARINA_KEY);
    return;
  }
  localStorage.setItem(SELECTED_MARINA_KEY, String(marinaId));
}

/** Prefer current/stored selection when still in the list; else first primary, else first. */
export function pickDefaultMarinaId(
  marinas: HostPortalMarina[],
  currentId: number | null = null,
): number | null {
  if (marinas.length === 0) return null;
  if (currentId != null && marinas.some((m) => m.id === currentId)) {
    return currentId;
  }
  const stored = readStoredMarinaId();
  if (stored != null && marinas.some((m) => m.id === stored)) return stored;
  const primary = marinas.find((m) => m.host_role === "primary");
  return primary?.id ?? marinas[0].id;
}

function normalizePortalMarina(
  marina: HostPortalMarina,
): HostPortalMarina | null {
  const id = coerceMarinaId(marina.id);
  if (id == null) return null;
  return {
    id,
    name: marina.name,
    slug: marina.slug,
    city: marina.city,
    state: marina.state ?? null,
    country: marina.country,
    portal_logo_url: marina.portal_logo_url ?? null,
    portal_accent_color: marina.portal_accent_color ?? null,
    host_role: marina.host_role ?? "staff",
  };
}

interface HostPortalState {
  marinas: HostPortalMarina[];
  selectedMarinaId: number | null;
  loading: boolean;
  saving: boolean;
  error: string | null;
}

const initialState: HostPortalState = {
  marinas: [],
  selectedMarinaId: readStoredMarinaId(),
  loading: false,
  saving: false,
  error: null,
};

export const fetchHostPortalMarinas = createAsyncThunk(
  "hostPortal/fetchMarinas",
  async (_, { getState, rejectWithValue }) => {
    try {
      const { hostAuth } = getState() as RootState;
      const token = hostAuth.sessionToken;
      const { data } = await axios.get<HostPortalMarinasResponse>(
        "/api/host/marinas",
        { headers: { Authorization: `Bearer ${token}` } },
      );
      return data.marinas
        .map(normalizePortalMarina)
        .filter((m): m is HostPortalMarina => m != null);
    } catch (error: unknown) {
      return rejectWithValue(
        toApiErrorMessage(error, "Failed to load portal marinas"),
      );
    }
  },
);

export const updateHostPortalBranding = createAsyncThunk(
  "hostPortal/updateBranding",
  async (
    {
      marinaId,
      branding,
    }: { marinaId: number; branding: UpdateHostPortalBrandingRequest },
    { getState, rejectWithValue },
  ) => {
    try {
      const { hostAuth } = getState() as RootState;
      const token = hostAuth.sessionToken;
      const { data } = await axios.put<HostPortalBrandingResponse>(
        `/api/host/portal-branding/${marinaId}`,
        branding,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      const normalized = normalizePortalMarina(data.marina);
      if (!normalized) {
        return rejectWithValue("Invalid marina from branding response");
      }
      return normalized;
    } catch (error: unknown) {
      return rejectWithValue(
        toApiErrorMessage(error, "Failed to update portal branding"),
      );
    }
  },
);

const hostPortalSlice = createSlice({
  name: "hostPortal",
  initialState,
  reducers: {
    setSelectedPortalMarinaId: (
      state,
      action: PayloadAction<number | null>,
    ) => {
      state.selectedMarinaId = coerceMarinaId(action.payload);
      writeStoredMarinaId(state.selectedMarinaId);
    },
    clearHostPortalError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchHostPortalMarinas.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchHostPortalMarinas.fulfilled, (state, action) => {
        state.loading = false;
        state.marinas = action.payload;
        // Preserve in-memory selection when still valid — never clobber a user
        // pick with pickDefault (which used to always re-run and could race).
        const nextId = pickDefaultMarinaId(
          action.payload,
          state.selectedMarinaId,
        );
        state.selectedMarinaId = nextId;
        writeStoredMarinaId(nextId);
      })
      .addCase(fetchHostPortalMarinas.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(updateHostPortalBranding.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(updateHostPortalBranding.fulfilled, (state, action) => {
        state.saving = false;
        const idx = state.marinas.findIndex((m) => m.id === action.payload.id);
        if (idx >= 0) {
          state.marinas[idx] = action.payload;
        }
      })
      .addCase(updateHostPortalBranding.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload as string;
      });
  },
});

export const { setSelectedPortalMarinaId, clearHostPortalError } =
  hostPortalSlice.actions;

export const selectHostPortalMarinas = (state: RootState) =>
  state.hostPortal.marinas;

export const selectSelectedPortalMarina = (state: RootState) => {
  const { marinas, selectedMarinaId } = state.hostPortal;
  return marinas.find((m) => m.id === selectedMarinaId) ?? null;
};

export const selectCanManageAnyPortalBranding = (state: RootState) =>
  state.hostPortal.marinas.some((m) => canManagePortalBranding(m.host_role));

export const selectCanManageSelectedPortalBranding = (state: RootState) => {
  const marina = selectSelectedPortalMarina(state);
  return marina ? canManagePortalBranding(marina.host_role) : false;
};

export default hostPortalSlice.reducer;
