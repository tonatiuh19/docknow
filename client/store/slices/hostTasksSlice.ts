import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";
import { toApiErrorMessage } from "@/lib/utils";
import type { RootState } from "../index";
import type {
  CreateMarinaTaskRequest,
  ConvertSupportTicketToTaskRequest,
  HostReminderFlow,
  HostReminderFlowsResponse,
  MarinaTaskDetail,
  MarinaTaskListItem,
  MarinaTaskListResponse,
  MarinaTaskTeamHost,
  MarinaWorkflow,
  MarinaWorkflowsResponse,
  PatchMarinaTaskRequest,
} from "@shared/api";

export type TasksView = "board" | "list";

export interface HostTasksListParams {
  marinaId?: number | null;
  page?: number;
  limit?: number;
  q?: string;
  statusKey?: string;
  assigneeHostId?: number | null;
  view?: TasksView | "mine";
}

interface HostTasksState {
  workflows: MarinaWorkflow[];
  tasks: MarinaTaskListItem[];
  team: MarinaTaskTeamHost[];
  reminderFlows: HostReminderFlow[];
  page: number;
  limit: number;
  total: number;
  filters: HostTasksListParams;
  selectedTask: MarinaTaskDetail | null;
  workflowsLoading: boolean;
  listLoading: boolean;
  detailLoading: boolean;
  teamLoading: boolean;
  reminderFlowsLoading: boolean;
  mutating: boolean;
  error: string | null;
}

const initialState: HostTasksState = {
  workflows: [],
  tasks: [],
  team: [],
  reminderFlows: [],
  page: 1,
  limit: 50,
  total: 0,
  filters: { view: "board", page: 1, limit: 50, marinaId: null },
  selectedTask: null,
  workflowsLoading: false,
  listLoading: false,
  detailLoading: false,
  teamLoading: false,
  reminderFlowsLoading: false,
  mutating: false,
  error: null,
};

function hostAuthHeader(getState: () => unknown) {
  const { hostAuth } = getState() as RootState;
  return { Authorization: `Bearer ${hostAuth.sessionToken}` };
}

export const fetchHostWorkflows = createAsyncThunk<
  MarinaWorkflowsResponse,
  void,
  { rejectValue: string; state: RootState }
>("hostTasks/fetchWorkflows", async (_, { getState, rejectWithValue }) => {
  try {
    const { data } = await axios.get<MarinaWorkflowsResponse>(
      "/api/admin/workflows",
      { headers: hostAuthHeader(getState) },
    );
    return data;
  } catch (e) {
    return rejectWithValue(toApiErrorMessage(e, "Could not load workflows"));
  }
});

export const fetchHostTasks = createAsyncThunk<
  MarinaTaskListResponse,
  HostTasksListParams | void,
  { rejectValue: string; state: RootState }
>("hostTasks/fetchTasks", async (params, { getState, rejectWithValue }) => {
  try {
    const state = getState().hostTasks;
    const filters = { ...state.filters, ...(params || {}) };
    const { data } = await axios.get<MarinaTaskListResponse>("/api/admin/tasks", {
      headers: hostAuthHeader(getState),
      params: {
        page: filters.page ?? 1,
        limit: filters.limit ?? 50,
        q: filters.q || undefined,
        statusKey: filters.statusKey || undefined,
        marinaId: filters.marinaId || undefined,
        assigneeHostId: filters.assigneeHostId || undefined,
        view: filters.view === "mine" ? "mine" : filters.view || undefined,
      },
    });
    return data;
  } catch (e) {
    return rejectWithValue(toApiErrorMessage(e, "Could not load tasks"));
  }
});

export const fetchHostTaskDetail = createAsyncThunk<
  MarinaTaskDetail,
  string,
  { rejectValue: string; state: RootState }
>("hostTasks/fetchTaskDetail", async (publicId, { getState, rejectWithValue }) => {
  try {
    const { data } = await axios.get<{ task: MarinaTaskDetail }>(
      `/api/admin/tasks/${publicId}`,
      { headers: hostAuthHeader(getState) },
    );
    return data.task;
  } catch (e) {
    return rejectWithValue(toApiErrorMessage(e, "Could not load task"));
  }
});

export const fetchHostTasksTeam = createAsyncThunk<
  MarinaTaskTeamHost[],
  number,
  { rejectValue: string; state: RootState }
>("hostTasks/fetchTeam", async (marinaId, { getState, rejectWithValue }) => {
  try {
    const { data } = await axios.get<{ hosts: MarinaTaskTeamHost[] }>(
      "/api/admin/tasks-team",
      {
        headers: hostAuthHeader(getState),
        params: { marinaId },
      },
    );
    return data.hosts || [];
  } catch (e) {
    return rejectWithValue(toApiErrorMessage(e, "Could not load team"));
  }
});

export const createHostTask = createAsyncThunk<
  MarinaTaskDetail,
  CreateMarinaTaskRequest,
  { rejectValue: string; state: RootState }
>("hostTasks/createTask", async (body, { getState, rejectWithValue }) => {
  try {
    const { data } = await axios.post<{ task: MarinaTaskDetail }>(
      "/api/admin/tasks",
      body,
      { headers: hostAuthHeader(getState) },
    );
    return data.task;
  } catch (e) {
    return rejectWithValue(toApiErrorMessage(e, "Could not create task"));
  }
});

export const patchHostTask = createAsyncThunk<
  MarinaTaskDetail,
  PatchMarinaTaskRequest & { publicId: string },
  { rejectValue: string; state: RootState }
>("hostTasks/patchTask", async ({ publicId, ...body }, { getState, rejectWithValue }) => {
  try {
    const { data } = await axios.patch<{ task: MarinaTaskDetail }>(
      `/api/admin/tasks/${publicId}`,
      body,
      { headers: hostAuthHeader(getState) },
    );
    return data.task;
  } catch (e) {
    return rejectWithValue(toApiErrorMessage(e, "Could not update task"));
  }
});

export const changeHostTaskStatus = createAsyncThunk<
  MarinaTaskDetail,
  { publicId: string; statusId: number },
  { rejectValue: string; state: RootState }
>("hostTasks/changeStatus", async ({ publicId, statusId }, { getState, rejectWithValue }) => {
  try {
    const { data } = await axios.post<{ task: MarinaTaskDetail }>(
      `/api/admin/tasks/${publicId}/status`,
      { statusId },
      { headers: hostAuthHeader(getState) },
    );
    return data.task;
  } catch (e) {
    return rejectWithValue(toApiErrorMessage(e, "Could not change status"));
  }
});

export const addHostTaskComment = createAsyncThunk<
  MarinaTaskDetail,
  { publicId: string; body: string },
  { rejectValue: string; state: RootState }
>("hostTasks/addComment", async ({ publicId, body }, { getState, rejectWithValue }) => {
  try {
    const { data } = await axios.post<{ task: MarinaTaskDetail }>(
      `/api/admin/tasks/${publicId}/comments`,
      { body },
      { headers: hostAuthHeader(getState) },
    );
    return data.task;
  } catch (e) {
    return rejectWithValue(toApiErrorMessage(e, "Could not add comment"));
  }
});

export const addHostTaskChecklistItem = createAsyncThunk<
  MarinaTaskDetail,
  { publicId: string; title: string; required?: boolean },
  { rejectValue: string; state: RootState }
>("hostTasks/addChecklist", async ({ publicId, title, required }, { getState, rejectWithValue }) => {
  try {
    const { data } = await axios.post<{ task: MarinaTaskDetail }>(
      `/api/admin/tasks/${publicId}/checklist`,
      { title, required },
      { headers: hostAuthHeader(getState) },
    );
    return data.task;
  } catch (e) {
    return rejectWithValue(toApiErrorMessage(e, "Could not add checklist item"));
  }
});

export const toggleHostTaskChecklistItem = createAsyncThunk<
  MarinaTaskDetail,
  { publicId: string; itemId: number; isDone: boolean },
  { rejectValue: string; state: RootState }
>("hostTasks/toggleChecklist", async ({ publicId, itemId, isDone }, { getState, rejectWithValue }) => {
  try {
    const { data } = await axios.patch<{ task: MarinaTaskDetail }>(
      `/api/admin/tasks/${publicId}/checklist/${itemId}`,
      { isDone },
      { headers: hostAuthHeader(getState) },
    );
    return data.task;
  } catch (e) {
    return rejectWithValue(toApiErrorMessage(e, "Could not update checklist"));
  }
});

export const deleteHostTask = createAsyncThunk<
  string,
  string,
  { rejectValue: string; state: RootState }
>("hostTasks/deleteTask", async (publicId, { getState, rejectWithValue }) => {
  try {
    await axios.delete(`/api/admin/tasks/${publicId}`, {
      headers: hostAuthHeader(getState),
    });
    return publicId;
  } catch (e) {
    return rejectWithValue(toApiErrorMessage(e, "Could not delete task"));
  }
});

export const convertSupportTicketToTask = createAsyncThunk<
  MarinaTaskDetail,
  { ticketId: number } & ConvertSupportTicketToTaskRequest,
  { rejectValue: string; state: RootState }
>("hostTasks/convertTicket", async ({ ticketId, ...body }, { getState, rejectWithValue }) => {
  try {
    const { data } = await axios.post<{ task: MarinaTaskDetail }>(
      `/api/admin/support-tickets/${ticketId}/convert-to-task`,
      body,
      { headers: hostAuthHeader(getState) },
    );
    return data.task;
  } catch (e) {
    return rejectWithValue(toApiErrorMessage(e, "Could not convert ticket"));
  }
});

export const snoozeHostTask = createAsyncThunk<
  MarinaTaskDetail,
  { publicId: string; snoozedUntil: string },
  { rejectValue: string; state: RootState }
>("hostTasks/snooze", async ({ publicId, snoozedUntil }, { getState, rejectWithValue }) => {
  try {
    const { data } = await axios.post<{ task: MarinaTaskDetail }>(
      `/api/admin/tasks/${publicId}/snooze`,
      { snoozedUntil },
      { headers: hostAuthHeader(getState) },
    );
    return data.task;
  } catch (e) {
    return rejectWithValue(toApiErrorMessage(e, "Could not snooze task"));
  }
});

export const setHostTaskWatchers = createAsyncThunk<
  MarinaTaskDetail,
  { publicId: string; hostIds: number[] },
  { rejectValue: string; state: RootState }
>("hostTasks/setWatchers", async ({ publicId, hostIds }, { getState, rejectWithValue }) => {
  try {
    const { data } = await axios.put<{ task: MarinaTaskDetail }>(
      `/api/admin/tasks/${publicId}/watchers`,
      { hostIds },
      { headers: hostAuthHeader(getState) },
    );
    return data.task;
  } catch (e) {
    return rejectWithValue(toApiErrorMessage(e, "Could not update watchers"));
  }
});

export const attachHostTaskDocument = createAsyncThunk<
  MarinaTaskDetail,
  {
    publicId: string;
    filename: string;
    originalFilename: string;
    fileUrl: string;
    mimeType?: string;
    sizeBytes?: number;
  },
  { rejectValue: string; state: RootState }
>("hostTasks/attach", async ({ publicId, ...body }, { getState, rejectWithValue }) => {
  try {
    const { data } = await axios.post<{ task: MarinaTaskDetail }>(
      `/api/admin/tasks/${publicId}/attachments`,
      body,
      { headers: hostAuthHeader(getState) },
    );
    return data.task;
  } catch (e) {
    return rejectWithValue(toApiErrorMessage(e, "Could not attach file"));
  }
});

export const setHostTaskReminders = createAsyncThunk<
  MarinaTaskDetail,
  {
    publicId: string;
    offsetsMinutes: number[];
    escalateAfterOverdueMinutes?: number | null;
    escalateToHostId?: number | null;
    channels?: Array<"in_app" | "email">;
  },
  { rejectValue: string; state: RootState }
>("hostTasks/setReminders", async ({ publicId, ...body }, { getState, rejectWithValue }) => {
  try {
    const { data } = await axios.put<{ task: MarinaTaskDetail }>(
      `/api/admin/tasks/${publicId}/reminders`,
      body,
      { headers: hostAuthHeader(getState) },
    );
    return data.task;
  } catch (e) {
    return rejectWithValue(toApiErrorMessage(e, "Could not update reminders"));
  }
});

export const addHostTaskDependency = createAsyncThunk<
  MarinaTaskDetail,
  {
    publicId: string;
    dependsOnPublicId?: string;
    dependsOnTaskKey?: string;
    depType?: "blocks" | "blocked_by" | "relates";
  },
  { rejectValue: string; state: RootState }
>(
  "hostTasks/addDependency",
  async (
    { publicId, dependsOnPublicId, dependsOnTaskKey, depType },
    { getState, rejectWithValue },
  ) => {
    try {
      const { data } = await axios.post<{ task: MarinaTaskDetail }>(
        `/api/admin/tasks/${publicId}/dependencies`,
        { dependsOnPublicId, dependsOnTaskKey, depType },
        { headers: hostAuthHeader(getState) },
      );
      return data.task;
    } catch (e) {
      return rejectWithValue(toApiErrorMessage(e, "Could not add dependency"));
    }
  },
);

export const fetchHostReminderFlows = createAsyncThunk<
  HostReminderFlow[],
  void,
  { rejectValue: string; state: RootState }
>("hostTasks/fetchReminderFlows", async (_, { getState, rejectWithValue }) => {
  try {
    const { data } = await axios.get<HostReminderFlowsResponse>(
      "/api/admin/reminder-flows",
      { headers: hostAuthHeader(getState) },
    );
    return data.flows || [];
  } catch (e) {
    return rejectWithValue(
      toApiErrorMessage(e, "Could not load reminder flows"),
    );
  }
});

const hostTasksSlice = createSlice({
  name: "hostTasks",
  initialState,
  reducers: {
    setHostTasksFilters(state, action: { payload: Partial<HostTasksListParams> }) {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearSelectedHostTask(state) {
      state.selectedTask = null;
    },
    clearHostTasksError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    const setSelected = (
      state: HostTasksState,
      task: MarinaTaskDetail | undefined,
    ) => {
      if (!task) return;
      state.selectedTask = task;
      const idx = state.tasks.findIndex((t) => t.publicId === task.publicId);
      if (idx >= 0) {
        state.tasks[idx] = {
          ...state.tasks[idx],
          ...task,
        };
      }
    };

    builder
      .addCase(fetchHostWorkflows.pending, (state) => {
        state.workflowsLoading = true;
        state.error = null;
      })
      .addCase(fetchHostWorkflows.fulfilled, (state, action) => {
        state.workflowsLoading = false;
        state.workflows = (action.payload.workflows || []).map((w) => ({
          ...w,
          transitions: w.transitions || [],
          statuses: w.statuses || [],
        }));
      })
      .addCase(fetchHostWorkflows.rejected, (state, action) => {
        state.workflowsLoading = false;
        state.error = action.payload || "Failed to load workflows";
      })
      .addCase(fetchHostTasks.pending, (state) => {
        state.listLoading = true;
        state.error = null;
      })
      .addCase(fetchHostTasks.fulfilled, (state, action) => {
        state.listLoading = false;
        state.tasks = action.payload.tasks || [];
        state.page = action.payload.page;
        state.limit = action.payload.limit;
        state.total = action.payload.total;
      })
      .addCase(fetchHostTasks.rejected, (state, action) => {
        state.listLoading = false;
        state.error = action.payload || "Failed to load tasks";
      })
      .addCase(fetchHostTaskDetail.pending, (state) => {
        state.detailLoading = true;
      })
      .addCase(fetchHostTaskDetail.fulfilled, (state, action) => {
        state.detailLoading = false;
        state.selectedTask = action.payload;
      })
      .addCase(fetchHostTaskDetail.rejected, (state, action) => {
        state.detailLoading = false;
        state.error = action.payload || "Failed to load task";
      })
      .addCase(fetchHostTasksTeam.pending, (state) => {
        state.teamLoading = true;
      })
      .addCase(fetchHostTasksTeam.fulfilled, (state, action) => {
        state.teamLoading = false;
        state.team = action.payload;
      })
      .addCase(fetchHostTasksTeam.rejected, (state, action) => {
        state.teamLoading = false;
        state.error = action.payload || "Failed to load team";
      })
      .addCase(createHostTask.pending, (state) => {
        state.mutating = true;
        state.error = null;
      })
      .addCase(createHostTask.fulfilled, (state, action) => {
        state.mutating = false;
        state.selectedTask = action.payload;
        state.tasks = [action.payload, ...state.tasks];
        state.total += 1;
      })
      .addCase(createHostTask.rejected, (state, action) => {
        state.mutating = false;
        state.error = action.payload || "Failed to create task";
      })
      .addCase(patchHostTask.pending, (state) => {
        state.mutating = true;
      })
      .addCase(patchHostTask.fulfilled, (state, action) => {
        state.mutating = false;
        setSelected(state, action.payload);
      })
      .addCase(patchHostTask.rejected, (state, action) => {
        state.mutating = false;
        state.error = action.payload || "Failed to update task";
      })
      .addCase(changeHostTaskStatus.fulfilled, (state, action) => {
        setSelected(state, action.payload);
      })
      .addCase(changeHostTaskStatus.rejected, (state, action) => {
        state.error = action.payload || "Failed to change status";
      })
      .addCase(addHostTaskComment.fulfilled, (state, action) => {
        setSelected(state, action.payload);
      })
      .addCase(addHostTaskChecklistItem.fulfilled, (state, action) => {
        setSelected(state, action.payload);
      })
      .addCase(toggleHostTaskChecklistItem.fulfilled, (state, action) => {
        setSelected(state, action.payload);
      })
      .addCase(snoozeHostTask.fulfilled, (state, action) => {
        setSelected(state, action.payload);
      })
      .addCase(setHostTaskWatchers.fulfilled, (state, action) => {
        setSelected(state, action.payload);
      })
      .addCase(attachHostTaskDocument.fulfilled, (state, action) => {
        setSelected(state, action.payload);
      })
      .addCase(setHostTaskReminders.fulfilled, (state, action) => {
        setSelected(state, action.payload);
      })
      .addCase(addHostTaskDependency.fulfilled, (state, action) => {
        setSelected(state, action.payload);
      })
      .addCase(addHostTaskDependency.rejected, (state, action) => {
        state.error = action.payload || "Failed to add dependency";
      })
      .addCase(fetchHostReminderFlows.pending, (state) => {
        state.reminderFlowsLoading = true;
      })
      .addCase(fetchHostReminderFlows.fulfilled, (state, action) => {
        state.reminderFlowsLoading = false;
        state.reminderFlows = action.payload;
      })
      .addCase(fetchHostReminderFlows.rejected, (state, action) => {
        state.reminderFlowsLoading = false;
        state.error = action.payload || "Failed to load reminder flows";
      })
      .addCase(deleteHostTask.fulfilled, (state, action) => {
        state.tasks = state.tasks.filter((t) => t.publicId !== action.payload);
        if (state.selectedTask?.publicId === action.payload) {
          state.selectedTask = null;
        }
        state.total = Math.max(0, state.total - 1);
      })
      .addCase(convertSupportTicketToTask.fulfilled, (state, action) => {
        state.selectedTask = action.payload;
        state.tasks = [action.payload, ...state.tasks];
        state.total += 1;
      })
      .addCase(convertSupportTicketToTask.rejected, (state, action) => {
        state.error = action.payload || "Failed to convert ticket";
      });
  },
});

export const {
  setHostTasksFilters,
  clearSelectedHostTask,
  clearHostTasksError,
} = hostTasksSlice.actions;

export default hostTasksSlice.reducer;
