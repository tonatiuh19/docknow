import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import type { RootState } from "@/store";
import { opsRequest } from "@/store/slices/opsHttp";
import type {
  StaffAbsence,
  StaffAbsenceStatus,
  StaffAbsenceType,
  StaffMember,
  TaskRecurrence,
  TaskRecurrenceFrequency,
} from "@shared/marinaOps";

type ThunkCfg = { rejectValue: string; state: RootState };

interface StaffState {
  staff: StaffMember[];
  canManage: boolean;
  staffLoading: boolean;
  absences: StaffAbsence[];
  absencesLoading: boolean;
  /** Recurrence by task publicId (undefined = not loaded, null = none). */
  recurrences: Record<string, TaskRecurrence | null>;
  saving: boolean;
  error: string | null;
}

const initialState: StaffState = {
  staff: [],
  canManage: false,
  staffLoading: false,
  absences: [],
  absencesLoading: false,
  recurrences: {},
  saving: false,
  error: null,
};

export const fetchStaff = createAsyncThunk<
  { staff: StaffMember[]; canManage: boolean },
  { marinaId: number; year?: number },
  ThunkCfg
>("staff/fetchStaff", async (params, { getState, rejectWithValue }) => {
  const r = await opsRequest<{ staff: StaffMember[]; canManage: boolean }>(
    getState,
    { url: "/api/host/staff", params },
    "Could not load team",
  );
  return r.ok ? r.data : rejectWithValue(r.error);
});

export const fetchStaffAbsences = createAsyncThunk<
  StaffAbsence[],
  { marinaId: number; hostId?: number; year?: number },
  ThunkCfg
>("staff/fetchAbsences", async (params, { getState, rejectWithValue }) => {
  const r = await opsRequest<{ absences: StaffAbsence[] }>(
    getState,
    { url: "/api/host/staff/absences", params },
    "Could not load absences",
  );
  return r.ok ? r.data.absences : rejectWithValue(r.error);
});

export const saveStaffAbsence = createAsyncThunk<
  true,
  {
    marinaId: number;
    absenceId?: number;
    hostId?: number;
    absenceType?: StaffAbsenceType;
    fromDate?: string;
    toDate?: string;
    reason?: string;
    status?: StaffAbsenceStatus;
    autoApprove?: boolean;
  },
  ThunkCfg
>("staff/saveAbsence", async ({ absenceId, ...body }, { getState, rejectWithValue }) => {
  const r = await opsRequest<unknown>(
    getState,
    {
      url: absenceId ? `/api/host/staff/absences/${absenceId}` : "/api/host/staff/absences",
      method: absenceId ? "PATCH" : "POST",
      data: body,
    },
    "Could not save absence",
  );
  return r.ok ? true : rejectWithValue(r.error);
});

export const deleteStaffAbsence = createAsyncThunk<
  number,
  { marinaId: number; absenceId: number },
  ThunkCfg
>("staff/deleteAbsence", async ({ marinaId, absenceId }, { getState, rejectWithValue }) => {
  const r = await opsRequest<unknown>(
    getState,
    { url: `/api/host/staff/absences/${absenceId}`, method: "DELETE", params: { marinaId } },
    "Could not delete absence",
  );
  return r.ok ? absenceId : rejectWithValue(r.error);
});

export const fetchTaskRecurrence = createAsyncThunk<
  { publicId: string; recurrence: TaskRecurrence | null },
  string,
  ThunkCfg
>("staff/fetchRecurrence", async (publicId, { getState, rejectWithValue }) => {
  const r = await opsRequest<{ recurrence: TaskRecurrence | null }>(
    getState,
    { url: `/api/admin/tasks/${publicId}/recurrence` },
    "Could not load recurrence",
  );
  return r.ok ? { publicId, recurrence: r.data.recurrence } : rejectWithValue(r.error);
});

export const saveTaskRecurrence = createAsyncThunk<
  { publicId: string; recurrence: TaskRecurrence | null },
  {
    publicId: string;
    frequency: TaskRecurrenceFrequency;
    intervalCount: number;
    startOn?: string;
    endsOn?: string | null;
  } | { publicId: string; remove: true },
  ThunkCfg
>("staff/saveRecurrence", async (input, { getState, rejectWithValue }) => {
  const { publicId } = input;
  const remove = "remove" in input;
  const r = await opsRequest<{ recurrence: TaskRecurrence | null }>(
    getState,
    {
      url: `/api/admin/tasks/${publicId}/recurrence`,
      method: remove ? "DELETE" : "PUT",
      data: remove ? undefined : input,
    },
    "Could not save recurrence",
  );
  return r.ok ? { publicId, recurrence: r.data.recurrence } : rejectWithValue(r.error);
});

const staffSlice = createSlice({
  name: "staff",
  initialState,
  reducers: {
    clearStaffError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchStaff.pending, (state) => {
        state.staffLoading = true;
        state.error = null;
      })
      .addCase(fetchStaff.fulfilled, (state, action) => {
        state.staffLoading = false;
        state.staff = action.payload.staff;
        state.canManage = action.payload.canManage;
      })
      .addCase(fetchStaff.rejected, (state, action) => {
        state.staffLoading = false;
        state.error = action.payload || "Could not load team";
      })
      .addCase(fetchStaffAbsences.pending, (state) => {
        state.absencesLoading = true;
      })
      .addCase(fetchStaffAbsences.fulfilled, (state, action) => {
        state.absencesLoading = false;
        state.absences = action.payload;
      })
      .addCase(fetchStaffAbsences.rejected, (state, action) => {
        state.absencesLoading = false;
        state.error = action.payload || "Could not load absences";
      })
      .addCase(saveStaffAbsence.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(saveStaffAbsence.fulfilled, (state) => {
        state.saving = false;
      })
      .addCase(saveStaffAbsence.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Could not save absence";
      })
      .addCase(deleteStaffAbsence.fulfilled, (state, action) => {
        state.absences = state.absences.filter((a) => a.id !== action.payload);
      })
      .addCase(deleteStaffAbsence.rejected, (state, action) => {
        state.error = action.payload || "Could not delete absence";
      })
      .addCase(fetchTaskRecurrence.fulfilled, (state, action) => {
        state.recurrences[action.payload.publicId] = action.payload.recurrence;
      })
      .addCase(saveTaskRecurrence.pending, (state) => {
        state.saving = true;
      })
      .addCase(saveTaskRecurrence.fulfilled, (state, action) => {
        state.saving = false;
        state.recurrences[action.payload.publicId] = action.payload.recurrence;
      })
      .addCase(saveTaskRecurrence.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Could not save recurrence";
      });
  },
});

export const { clearStaffError } = staffSlice.actions;
export default staffSlice.reducer;
