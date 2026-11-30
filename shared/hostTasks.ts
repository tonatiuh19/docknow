/** Marina Tasks module — Jira-class work items (gomez-framework CRM pattern). */

export type MarinaTaskPriority =
  | "none"
  | "low"
  | "medium"
  | "high"
  | "urgent";

export type MarinaWorkflowStatusCategory = "triage" | "active" | "done";

export type MarinaTaskSource =
  | "manual"
  | "support_ticket"
  | "api"
  | "mcp"
  | "reminder_flow"
  | "system";

export type MarinaTaskDepType = "blocks" | "blocked_by" | "relates";

export interface MarinaWorkflowStatus {
  id: number;
  keySlug: string;
  name: string;
  category: MarinaWorkflowStatusCategory;
  color: string | null;
  sortOrder: number;
  isInitial: boolean;
  isTerminal: boolean;
}

export interface MarinaWorkflowTransition {
  id: number;
  fromStatusId: number;
  toStatusId: number;
  name: string | null;
}

export interface MarinaWorkflow {
  id: number;
  publicId: string;
  marinaId: number | null;
  name: string;
  slug: string;
  description: string | null;
  isDefault: boolean;
  isActive: boolean;
  statuses: MarinaWorkflowStatus[];
  /** Valid status moves; board/detail selects use current + reachable only. */
  transitions: MarinaWorkflowTransition[];
}

/**
 * Status ids selectable from `fromStatusId`: current status plus transition targets.
 */
export function allowedStatusIds(
  fromStatusId: number,
  transitions: Array<{ fromStatusId: number; toStatusId: number }>,
): number[] {
  const ids = new Set<number>([fromStatusId]);
  for (const t of transitions) {
    if (Number(t.fromStatusId) === Number(fromStatusId)) {
      ids.add(Number(t.toStatusId));
    }
  }
  return Array.from(ids);
}

export interface MarinaWorkflowsResponse {
  workflows: MarinaWorkflow[];
}

export interface MarinaTaskWatcher {
  hostId: number;
  fullName: string;
  email: string;
}

export interface MarinaTaskChecklistItem {
  id: number;
  title: string;
  isDone: boolean;
  required: boolean;
  sortOrder: number;
  doneAt: string | null;
}

export interface MarinaTaskComment {
  id: number;
  authorHostId: number;
  authorName: string;
  body: string;
  createdAt: string;
  editedAt: string | null;
}

export interface MarinaTaskEvent {
  id: number;
  actorHostId: number | null;
  actorName: string | null;
  eventType: string;
  payload: Record<string, unknown> | null;
  createdAt: string;
}

export interface MarinaTaskAttachment {
  id: number;
  publicId: string;
  filename: string;
  originalFilename: string;
  mimeType: string | null;
  sizeBytes: number;
  fileUrl: string;
  uploadedByHostId: number | null;
  createdAt: string;
}

export interface MarinaTaskDependency {
  id: number;
  dependsOnTaskId: number;
  dependsOnTaskKey: string;
  dependsOnTitle: string;
  depType: MarinaTaskDepType;
}

export interface MarinaTaskReminderOverride {
  offsetsMinutes: number[];
  escalateAfterOverdueMinutes: number | null;
  escalateToHostId: number | null;
  channels: Array<"in_app" | "email">;
}

export interface MarinaTaskListItem {
  id: number;
  publicId: string;
  taskKey: string;
  marinaId: number;
  marinaName: string;
  title: string;
  priority: MarinaTaskPriority;
  statusId: number;
  statusKey: string;
  statusName: string;
  statusColor: string | null;
  statusCategory: MarinaWorkflowStatusCategory;
  assigneeHostId: number | null;
  assigneeName: string | null;
  dueAt: string | null;
  startAt: string | null;
  snoozedUntil: string | null;
  bookingId: number | null;
  supportTicketId: number | null;
  updatedAt: string;
  overdue: boolean;
}

export interface MarinaTaskDetail extends MarinaTaskListItem {
  description: string | null;
  extraNotes: string | null;
  workflowId: number;
  reporterHostId: number | null;
  reporterName: string | null;
  parentTaskId: number | null;
  slipId: number | null;
  blockedReason: string | null;
  estimateMinutes: number | null;
  labels: string[];
  source: MarinaTaskSource;
  sourceRef: string | null;
  version: number;
  sortOrder: number;
  completedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  watchers: MarinaTaskWatcher[];
  checklist: MarinaTaskChecklistItem[];
  comments: MarinaTaskComment[];
  events: MarinaTaskEvent[];
  attachments: MarinaTaskAttachment[];
  dependencies: MarinaTaskDependency[];
  reminderOverride: MarinaTaskReminderOverride | null;
}

export interface MarinaTaskListResponse {
  tasks: MarinaTaskListItem[];
  page: number;
  limit: number;
  total: number;
}

export interface MarinaTaskTeamHost {
  id: number;
  fullName: string;
  email: string;
  role: string;
  marinaId: number;
}

export interface CreateMarinaTaskRequest {
  marinaId: number;
  title: string;
  description?: string | null;
  extraNotes?: string | null;
  priority?: MarinaTaskPriority;
  assigneeHostId?: number | null;
  dueAt?: string | null;
  startAt?: string | null;
  statusId?: number;
  bookingId?: number | null;
  slipId?: number | null;
  watcherHostIds?: number[];
  labels?: string[];
  estimateMinutes?: number | null;
}

export interface PatchMarinaTaskRequest {
  expectedVersion: number;
  title?: string;
  description?: string | null;
  extraNotes?: string | null;
  priority?: MarinaTaskPriority;
  assigneeHostId?: number | null;
  dueAt?: string | null;
  startAt?: string | null;
  blockedReason?: string | null;
  estimateMinutes?: number | null;
  labels?: string[];
  bookingId?: number | null;
  slipId?: number | null;
  watcherHostIds?: number[];
  snoozedUntil?: string | null;
}

export interface ConvertSupportTicketToTaskRequest {
  marinaId: number;
  title?: string;
  priority?: MarinaTaskPriority;
  assigneeHostId?: number | null;
  dueAt?: string | null;
}

export interface HostReminderFlowStep {
  id: number;
  stepOrder: number;
  stepType: "send_email" | "internal_alert";
  delayMinutes: number;
  label: string | null;
  subject: string | null;
  body: string | null;
}

export interface HostReminderFlow {
  id: number;
  publicId: string;
  name: string;
  description: string | null;
  triggerEvent: string;
  isActive: boolean;
  steps: HostReminderFlowStep[];
}

export interface HostReminderFlowsResponse {
  flows: HostReminderFlow[];
}
