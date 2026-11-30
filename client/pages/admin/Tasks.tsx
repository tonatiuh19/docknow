import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  CheckSquare,
  LayoutGrid,
  List,
  Loader2,
  Plus,
  Search,
} from "lucide-react";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import TaskRecurrenceCard from "@/components/admin/ops/TaskRecurrenceCard";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminSectionCard from "@/components/admin/AdminSectionCard";
import MetaHelmet from "@/components/MetaHelmet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useAppLocale } from "@/i18n/useAppLocale";
import { fetchHostMarinasForBookings } from "@/store/slices/adminBookingsSlice";
import {
  addHostTaskChecklistItem,
  addHostTaskComment,
  addHostTaskDependency,
  changeHostTaskStatus,
  clearSelectedHostTask,
  createHostTask,
  deleteHostTask,
  fetchHostReminderFlows,
  fetchHostTaskDetail,
  fetchHostTasks,
  fetchHostTasksTeam,
  fetchHostWorkflows,
  patchHostTask,
  setHostTaskReminders,
  setHostTasksFilters,
  setHostTaskWatchers,
  snoozeHostTask,
  attachHostTaskDocument,
  toggleHostTaskChecklistItem,
  type TasksView,
} from "@/store/slices/hostTasksSlice";
import type { MarinaTaskListItem, MarinaTaskPriority } from "@shared/api";
import { allowedStatusIds } from "@shared/api";
import TaskBoard from "./TaskBoard";

const PRIORITIES: MarinaTaskPriority[] = [
  "none",
  "low",
  "medium",
  "high",
  "urgent",
];

function toDatetimeLocal(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromDatetimeLocal(value: string): string | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export default function AdminTasks() {
  const { t, formatAdminDate } = useAppLocale();
  const dispatch = useAppDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    workflows,
    tasks,
    team,
    reminderFlows,
    total,
    filters,
    selectedTask,
    listLoading,
    detailLoading,
    mutating,
    error,
  } = useAppSelector((s) => s.hostTasks);
  const marinas = useAppSelector((s) => s.adminBookings.marinas);
  const host = useAppSelector((s) => s.hostAuth.host);
  const [searchInput, setSearchInput] = useState(filters.q || "");
  const [createOpen, setCreateOpen] = useState(false);
  const [createTitle, setCreateTitle] = useState("");
  const [createDescription, setCreateDescription] = useState("");
  const [createExtraNotes, setCreateExtraNotes] = useState("");
  const [createPriority, setCreatePriority] =
    useState<MarinaTaskPriority>("medium");
  const [createAssignee, setCreateAssignee] = useState<string>("");
  const [createDueAt, setCreateDueAt] = useState("");
  const [commentBody, setCommentBody] = useState("");
  const [checklistTitle, setChecklistTitle] = useState("");
  const [dependencyKey, setDependencyKey] = useState("");
  const [attachUrl, setAttachUrl] = useState("");
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editExtraNotes, setEditExtraNotes] = useState("");
  const [editPriority, setEditPriority] =
    useState<MarinaTaskPriority>("medium");
  const [editDueAt, setEditDueAt] = useState("");

  const defaultWorkflow = useMemo(
    () =>
      workflows.find((w) => w.isDefault) ||
      workflows.find((w) => w.slug === "default") ||
      workflows[0],
    [workflows],
  );
  const statuses = defaultWorkflow?.statuses || [];
  const transitions = defaultWorkflow?.transitions || [];
  const view: TasksView =
    filters.view === "list" || filters.view === "board"
      ? filters.view
      : "board";
  const assignedToMe =
    !!host?.id &&
    filters.assigneeHostId != null &&
    Number(filters.assigneeHostId) === Number(host.id);

  useEffect(() => {
    dispatch(fetchHostMarinasForBookings());
    dispatch(fetchHostWorkflows());
    dispatch(fetchHostReminderFlows());
  }, [dispatch]);

  useEffect(() => {
    if (!filters.marinaId && marinas.length > 0) {
      dispatch(
        setHostTasksFilters({ marinaId: marinas[0].id, page: 1 }),
      );
    }
  }, [dispatch, filters.marinaId, marinas]);

  useEffect(() => {
    if (!filters.marinaId) return;
    dispatch(fetchHostTasks());
    dispatch(fetchHostTasksTeam(filters.marinaId));
  }, [
    dispatch,
    filters.marinaId,
    filters.page,
    filters.q,
    filters.statusKey,
    filters.assigneeHostId,
    filters.view,
  ]);

  useEffect(() => {
    const openId = searchParams.get("open");
    if (openId) {
      dispatch(fetchHostTaskDetail(openId));
    }
  }, [dispatch, searchParams]);

  useEffect(() => {
    if (!selectedTask) return;
    setEditTitle(selectedTask.title);
    setEditDescription(selectedTask.description || "");
    setEditExtraNotes(selectedTask.extraNotes || "");
    setEditPriority(selectedTask.priority);
    setEditDueAt(toDatetimeLocal(selectedTask.dueAt));
    setCommentBody("");
    setChecklistTitle("");
    setDependencyKey("");
  }, [selectedTask?.publicId, selectedTask?.version]);

  const openTask = (publicId: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("open", publicId);
      return next;
    });
    dispatch(fetchHostTaskDetail(publicId));
  };

  const closeTask = () => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete("open");
      return next;
    });
    dispatch(clearSelectedHostTask());
  };

  const columns: DataGridColumn<MarinaTaskListItem>[] = useMemo(
    () => [
      {
        key: "taskKey",
        label: "Key",
        render: (task) => (
          <button
            type="button"
            className="font-semibold text-primary hover:underline"
            onClick={() => openTask(task.publicId)}
          >
            {task.taskKey}
          </button>
        ),
      },
      {
        key: "title",
        label: t("admin.tasks.fields.title"),
        render: (task) => (
          <div>
            <div className="font-medium text-foreground">{task.title}</div>
            {task.overdue ? (
              <div className="text-xs text-destructive">
                {t("admin.tasks.overdue")}
              </div>
            ) : null}
          </div>
        ),
      },
      {
        key: "status",
        label: t("admin.tasks.fields.status"),
        render: (task) => task.statusName,
      },
      {
        key: "priority",
        label: t("admin.tasks.fields.priority"),
        render: (task) => t(`admin.tasks.priority.${task.priority}`),
      },
      {
        key: "assignee",
        label: t("admin.tasks.fields.assignee"),
        render: (task) => task.assigneeName || "—",
      },
      {
        key: "dueAt",
        label: t("admin.tasks.fields.dueAt"),
        render: (task) =>
          task.dueAt ? formatAdminDate(task.dueAt) : "—",
      },
    ],
    [t, formatAdminDate],
  );

  const handleCreate = async () => {
    if (!filters.marinaId || !createTitle.trim()) return;
    const result = await dispatch(
      createHostTask({
        marinaId: filters.marinaId,
        title: createTitle.trim(),
        description: createDescription.trim() || null,
        extraNotes: createExtraNotes.trim() || null,
        priority: createPriority,
        assigneeHostId: createAssignee ? Number(createAssignee) : null,
        dueAt: fromDatetimeLocal(createDueAt),
      }),
    );
    if (createHostTask.fulfilled.match(result)) {
      setCreateOpen(false);
      setCreateTitle("");
      setCreateDescription("");
      setCreateExtraNotes("");
      setCreatePriority("medium");
      setCreateAssignee("");
      setCreateDueAt("");
      openTask(result.payload.publicId);
      dispatch(fetchHostTasks());
    }
  };

  const handleSaveDetail = async () => {
    if (!selectedTask) return;
    const result = await dispatch(
      patchHostTask({
        publicId: selectedTask.publicId,
        expectedVersion: selectedTask.version,
        title: editTitle.trim(),
        description: editDescription.trim() || null,
        extraNotes: editExtraNotes.trim() || null,
        priority: editPriority,
        dueAt: fromDatetimeLocal(editDueAt),
      }),
    );
    if (patchHostTask.fulfilled.match(result)) {
      dispatch(fetchHostTasks());
    }
  };

  return (
    <AdminLayout>
      <MetaHelmet title={t("admin.tasks.title")} />
      <AdminPageHeader
        icon={CheckSquare}
        title={t("admin.tasks.title")}
        description={t("admin.tasks.subtitle")}
        actions={
          <Button
            onClick={() => setCreateOpen(true)}
            disabled={!filters.marinaId}
          >
            <Plus className="mr-2 h-4 w-4" />
            {t("admin.tasks.create")}
          </Button>
        }
      />

      {error ? <AdminErrorMessage error={error} className="mb-4" /> : null}

      <AdminSectionCard className="mb-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
            <Select
              value={filters.marinaId ? String(filters.marinaId) : undefined}
              onValueChange={(v) =>
                dispatch(
                  setHostTasksFilters({ marinaId: Number(v), page: 1 }),
                )
              }
            >
              <SelectTrigger className="w-full sm:w-[220px]">
                <SelectValue placeholder={t("admin.tasks.filters.marina")} />
              </SelectTrigger>
              <SelectContent>
                {marinas.map((m) => (
                  <SelectItem key={m.id} value={String(m.id)}>
                    {m.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9"
                value={searchInput}
                placeholder={t("admin.tasks.searchPlaceholder")}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    dispatch(
                      setHostTasksFilters({ q: searchInput.trim(), page: 1 }),
                    );
                  }
                }}
              />
            </div>
            <Select
              value={filters.statusKey || "all"}
              onValueChange={(v) =>
                dispatch(
                  setHostTasksFilters({
                    statusKey: v === "all" ? undefined : v,
                    page: 1,
                  }),
                )
              }
            >
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder={t("admin.tasks.filters.allStatuses")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  {t("admin.tasks.filters.allStatuses")}
                </SelectItem>
                {statuses.map((s) => (
                  <SelectItem key={s.id} value={s.keySlug}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button"
              variant={assignedToMe ? "default" : "outline"}
              size="sm"
              className="w-full sm:w-auto"
              disabled={!host?.id}
              onClick={() => {
                if (!host?.id) return;
                dispatch(
                  setHostTasksFilters({
                    assigneeHostId: assignedToMe ? null : host.id,
                    page: 1,
                  }),
                );
              }}
            >
              {t("admin.tasks.filters.me")}
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant={view === "board" ? "default" : "outline"}
              size="sm"
              onClick={() => dispatch(setHostTasksFilters({ view: "board" }))}
            >
              <LayoutGrid className="mr-1.5 h-4 w-4" />
              {t("admin.tasks.board")}
            </Button>
            <Button
              type="button"
              variant={view === "list" ? "default" : "outline"}
              size="sm"
              onClick={() => dispatch(setHostTasksFilters({ view: "list" }))}
            >
              <List className="mr-1.5 h-4 w-4" />
              {t("admin.tasks.list")}
            </Button>
          </div>
        </div>
      </AdminSectionCard>

      <AdminSectionCard>
        {listLoading ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground">
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            Loading…
          </div>
        ) : tasks.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-foreground font-medium">
              {t("admin.tasks.empty")}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("admin.tasks.emptyHint")}
            </p>
          </div>
        ) : view === "board" ? (
          <TaskBoard
            tasks={tasks}
            statuses={statuses}
            transitions={transitions}
            onOpen={openTask}
            onMove={(publicId, statusId) => {
              void dispatch(changeHostTaskStatus({ publicId, statusId })).then(
                () => dispatch(fetchHostTasks()),
              );
            }}
          />
        ) : (
          <DataGrid columns={columns} data={tasks} rowKey={(r) => r.publicId} />
        )}
        <div className="mt-3 text-xs text-muted-foreground">
          {total} task{total === 1 ? "" : "s"}
        </div>
      </AdminSectionCard>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("admin.tasks.create")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>{t("admin.tasks.fields.title")}</Label>
              <Input
                value={createTitle}
                onChange={(e) => setCreateTitle(e.target.value)}
              />
            </div>
            <div>
              <Label>{t("admin.tasks.fields.description")}</Label>
              <Textarea
                value={createDescription}
                onChange={(e) => setCreateDescription(e.target.value)}
                rows={3}
              />
            </div>
            <div>
              <Label>{t("admin.tasks.fields.extraNotes")}</Label>
              <Textarea
                value={createExtraNotes}
                onChange={(e) => setCreateExtraNotes(e.target.value)}
                rows={2}
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <Label>{t("admin.tasks.fields.priority")}</Label>
                <Select
                  value={createPriority}
                  onValueChange={(v) =>
                    setCreatePriority(v as MarinaTaskPriority)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PRIORITIES.map((p) => (
                      <SelectItem key={p} value={p}>
                        {t(`admin.tasks.priority.${p}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>{t("admin.tasks.fields.assignee")}</Label>
                <Select
                  value={createAssignee || "none"}
                  onValueChange={(v) =>
                    setCreateAssignee(v === "none" ? "" : v)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">
                      {t("admin.tasks.filters.allAssignees")}
                    </SelectItem>
                    {team.map((h) => (
                      <SelectItem key={h.id} value={String(h.id)}>
                        {h.fullName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>{t("admin.tasks.fields.dueAt")}</Label>
              <Input
                type="datetime-local"
                value={createDueAt}
                onChange={(e) => setCreateDueAt(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              {t("admin.tasks.actions.cancel")}
            </Button>
            <Button
              onClick={() => void handleCreate()}
              disabled={mutating || !createTitle.trim()}
            >
              {mutating ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              {t("admin.tasks.actions.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Sheet
        open={!!selectedTask || detailLoading}
        onOpenChange={(open) => {
          if (!open) closeTask();
        }}
      >
        <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle>
              {selectedTask
                ? `${selectedTask.taskKey} · ${selectedTask.title}`
                : t("admin.tasks.title")}
            </SheetTitle>
          </SheetHeader>
          {detailLoading && !selectedTask ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : selectedTask ? (
            <div className="mt-4 space-y-4">
              <div>
                <Label>{t("admin.tasks.fields.title")}</Label>
                <Input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                />
              </div>
              <div>
                <Label>{t("admin.tasks.fields.description")}</Label>
                <Textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  rows={4}
                />
              </div>
              <div>
                <Label>{t("admin.tasks.fields.extraNotes")}</Label>
                <Textarea
                  value={editExtraNotes}
                  onChange={(e) => setEditExtraNotes(e.target.value)}
                  rows={2}
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <Label>{t("admin.tasks.fields.priority")}</Label>
                  <Select
                    value={editPriority}
                    onValueChange={(v) =>
                      setEditPriority(v as MarinaTaskPriority)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PRIORITIES.map((p) => (
                        <SelectItem key={p} value={p}>
                          {t(`admin.tasks.priority.${p}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>{t("admin.tasks.fields.status")}</Label>
                  <Select
                    value={String(selectedTask.statusId)}
                    onValueChange={(v) => {
                      void dispatch(
                        changeHostTaskStatus({
                          publicId: selectedTask.publicId,
                          statusId: Number(v),
                        }),
                      ).then(() => dispatch(fetchHostTasks()));
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {statuses
                        .filter((s) =>
                          allowedStatusIds(
                            selectedTask.statusId,
                            transitions,
                          ).includes(s.id),
                        )
                        .map((s) => (
                          <SelectItem key={s.id} value={String(s.id)}>
                            {s.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label>{t("admin.tasks.fields.dueAt")}</Label>
                <Input
                  type="datetime-local"
                  value={editDueAt}
                  onChange={(e) => setEditDueAt(e.target.value)}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  onClick={() => void handleSaveDetail()}
                  disabled={mutating}
                >
                  {t("admin.tasks.actions.save")}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    const until = new Date(Date.now() + 24 * 60 * 60 * 1000);
                    void dispatch(
                      snoozeHostTask({
                        publicId: selectedTask.publicId,
                        snoozedUntil: until.toISOString(),
                      }),
                    );
                  }}
                >
                  {t("admin.tasks.actions.snooze")}
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => {
                    if (!window.confirm(t("admin.tasks.confirmDelete"))) return;
                    void dispatch(deleteHostTask(selectedTask.publicId)).then(
                      () => closeTask(),
                    );
                  }}
                >
                  {t("admin.tasks.actions.delete")}
                </Button>
              </div>

              <div className="border-t border-border pt-4">
                <h3 className="mb-2 text-sm font-semibold">
                  {t("admin.tasks.fields.watchers")}
                </h3>
                <div className="max-h-40 space-y-2 overflow-y-auto">
                  {team.map((h) => {
                    const checked = selectedTask.watchers.some(
                      (w) => w.hostId === h.id,
                    );
                    return (
                      <label
                        key={h.id}
                        className="flex items-center gap-2 text-sm"
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(on) => {
                            const next = new Set(
                              selectedTask.watchers.map((w) => w.hostId),
                            );
                            if (on) next.add(h.id);
                            else next.delete(h.id);
                            void dispatch(
                              setHostTaskWatchers({
                                publicId: selectedTask.publicId,
                                hostIds: Array.from(next),
                              }),
                            );
                          }}
                        />
                        <span>{h.fullName}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-border pt-4">
                <h3 className="mb-2 text-sm font-semibold">
                  {t("admin.tasks.fields.attachments")}
                </h3>
                <div className="mb-2 space-y-1">
                  {selectedTask.attachments.map((a) => (
                    <a
                      key={a.id}
                      href={a.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="block truncate text-sm text-primary hover:underline"
                    >
                      {a.originalFilename}
                    </a>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input
                    value={attachUrl}
                    placeholder="https://…"
                    onChange={(e) => setAttachUrl(e.target.value)}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!attachUrl.trim()}
                    onClick={() => {
                      const url = attachUrl.trim();
                      const name =
                        url.split("/").pop()?.split("?")[0] || "attachment";
                      void dispatch(
                        attachHostTaskDocument({
                          publicId: selectedTask.publicId,
                          filename: name,
                          originalFilename: name,
                          fileUrl: url,
                        }),
                      ).then(() => setAttachUrl(""));
                    }}
                  >
                    {t("admin.tasks.actions.attach")}
                  </Button>
                </div>
              </div>

              <div className="border-t border-border pt-4">
                <h3 className="mb-2 text-sm font-semibold">
                  {t("admin.tasks.fields.dependencies")}
                </h3>
                <div className="mb-2 space-y-1">
                  {(selectedTask.dependencies || []).length === 0 ? (
                    <p className="text-xs text-muted-foreground">—</p>
                  ) : (
                    selectedTask.dependencies.map((d) => (
                      <div
                        key={d.id}
                        className="text-sm text-foreground"
                      >
                        <span className="font-semibold text-primary">
                          {d.dependsOnTaskKey}
                        </span>
                        <span className="text-muted-foreground">
                          {" "}
                          · {d.depType} · {d.dependsOnTitle}
                        </span>
                      </div>
                    ))
                  )}
                </div>
                <div className="flex gap-2">
                  <Input
                    value={dependencyKey}
                    placeholder={t("admin.tasks.dependencyPlaceholder")}
                    onChange={(e) => setDependencyKey(e.target.value)}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!dependencyKey.trim()}
                    onClick={() => {
                      void dispatch(
                        addHostTaskDependency({
                          publicId: selectedTask.publicId,
                          dependsOnTaskKey: dependencyKey.trim(),
                        }),
                      ).then(() => setDependencyKey(""));
                    }}
                  >
                    {t("admin.tasks.actions.addDependency")}
                  </Button>
                </div>
              </div>

              <div className="border-t border-border pt-4">
                <h3 className="mb-2 text-sm font-semibold">
                  {t("admin.tasks.fields.reminders")}
                </h3>
                <p className="mb-2 text-xs text-muted-foreground">
                  {selectedTask.reminderOverride
                    ? selectedTask.reminderOverride.offsetsMinutes
                        .map((m) => `${m}m`)
                        .join(", ")
                    : "-1440m, 0m (default due soon / overdue)"}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    void dispatch(
                      setHostTaskReminders({
                        publicId: selectedTask.publicId,
                        offsetsMinutes: [-10080, -1440, 0, 1440],
                        escalateAfterOverdueMinutes: 1440,
                        channels: ["in_app", "email"],
                      }),
                    );
                  }}
                >
                  {t("admin.tasks.fields.reminders")} (−7d, −1d, due, +1d)
                </Button>
              </div>

              <div className="border-t border-border pt-4">
                <h3 className="mb-2 text-sm font-semibold">
                  {t("admin.tasks.fields.reminderFlows")}
                </h3>
                {reminderFlows.length === 0 ? (
                  <p className="text-xs text-muted-foreground">—</p>
                ) : (
                  <ul className="space-y-1 text-sm text-foreground">
                    {reminderFlows.map((f) => (
                      <li key={f.id}>
                        <span className="font-medium">{f.name}</span>
                        <span className="text-muted-foreground">
                          {" "}
                          · {f.triggerEvent}
                          {f.isActive
                            ? ""
                            : ` (${t("admin.tasks.fields.reminderFlowInactive")})`}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <TaskRecurrenceCard publicId={selectedTask.publicId} />

              <div className="border-t border-border pt-4">
                <h3 className="mb-2 text-sm font-semibold">
                  {t("admin.tasks.fields.checklist")}
                </h3>
                <div className="space-y-2">
                  {selectedTask.checklist.map((item) => (
                    <label
                      key={item.id}
                      className="flex items-start gap-2 text-sm"
                    >
                      <Checkbox
                        checked={item.isDone}
                        onCheckedChange={(checked) => {
                          void dispatch(
                            toggleHostTaskChecklistItem({
                              publicId: selectedTask.publicId,
                              itemId: item.id,
                              isDone: !!checked,
                            }),
                          );
                        }}
                      />
                      <span
                        className={
                          item.isDone
                            ? "text-muted-foreground line-through"
                            : "text-foreground"
                        }
                      >
                        {item.title}
                      </span>
                    </label>
                  ))}
                </div>
                <div className="mt-2 flex gap-2">
                  <Input
                    value={checklistTitle}
                    placeholder={t("admin.tasks.actions.addChecklist")}
                    onChange={(e) => setChecklistTitle(e.target.value)}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!checklistTitle.trim()}
                    onClick={() => {
                      void dispatch(
                        addHostTaskChecklistItem({
                          publicId: selectedTask.publicId,
                          title: checklistTitle.trim(),
                        }),
                      ).then(() => setChecklistTitle(""));
                    }}
                  >
                    {t("admin.tasks.actions.addChecklist")}
                  </Button>
                </div>
              </div>

              <div className="border-t border-border pt-4">
                <h3 className="mb-2 text-sm font-semibold">
                  {t("admin.tasks.fields.comments")}
                </h3>
                <div className="mb-3 max-h-48 space-y-2 overflow-y-auto">
                  {selectedTask.comments.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-xl border border-border bg-secondary/40 p-2.5 text-sm"
                    >
                      <div className="mb-1 text-xs text-muted-foreground">
                        {c.authorName} · {formatAdminDate(c.createdAt)}
                      </div>
                      <div className="whitespace-pre-wrap text-foreground">
                        {c.body}
                      </div>
                    </div>
                  ))}
                </div>
                <Textarea
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  rows={3}
                  placeholder={t("admin.tasks.actions.comment")}
                />
                <Button
                  className="mt-2"
                  variant="outline"
                  disabled={!commentBody.trim()}
                  onClick={() => {
                    void dispatch(
                      addHostTaskComment({
                        publicId: selectedTask.publicId,
                        body: commentBody.trim(),
                      }),
                    ).then(() => setCommentBody(""));
                  }}
                >
                  {t("admin.tasks.actions.comment")}
                </Button>
              </div>
            </div>
          ) : null}
        </SheetContent>
      </Sheet>
    </AdminLayout>
  );
}
