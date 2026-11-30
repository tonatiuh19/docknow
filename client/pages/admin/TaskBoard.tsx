import type {
  MarinaTaskListItem,
  MarinaWorkflow,
  MarinaWorkflowTransition,
} from "@shared/api";
import { allowedStatusIds } from "@shared/api";
import { cn } from "@/lib/utils";
import { useAppLocale } from "@/i18n/useAppLocale";

type Status = MarinaWorkflow["statuses"][number];

export default function TaskBoard({
  tasks,
  statuses,
  transitions,
  onOpen,
  onMove,
}: {
  tasks: MarinaTaskListItem[];
  statuses: Status[];
  transitions: MarinaWorkflowTransition[];
  onOpen: (publicId: string) => void;
  onMove: (publicId: string, statusId: number) => void;
}) {
  const { t } = useAppLocale();
  const columns = statuses.filter((s) => !s.isTerminal || s.keySlug === "done");

  return (
    <div className="flex gap-3 overflow-x-auto pb-2">
      {columns.map((status) => {
        const colTasks = tasks.filter((task) => task.statusId === status.id);
        return (
          <div
            key={status.id}
            className="min-w-[240px] max-w-[280px] flex-1 rounded-2xl border border-border bg-card"
          >
            <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full bg-primary"
                  style={
                    status.color
                      ? { backgroundColor: status.color }
                      : undefined
                  }
                />
                <span className="truncate text-sm font-semibold text-foreground">
                  {status.name}
                </span>
              </div>
              <span className="text-xs text-muted-foreground">
                {colTasks.length}
              </span>
            </div>
            <div className="space-y-2 p-2 max-h-[60vh] overflow-y-auto">
              {colTasks.length === 0 ? (
                <p className="px-2 py-6 text-center text-xs text-muted-foreground">
                  {t("admin.tasks.empty")}
                </p>
              ) : (
                colTasks.map((task) => {
                  const moveIds = new Set(
                    allowedStatusIds(task.statusId, transitions),
                  );
                  const moveStatuses = statuses.filter((s) =>
                    moveIds.has(s.id),
                  );
                  return (
                    <button
                      key={task.publicId}
                      type="button"
                      onClick={() => onOpen(task.publicId)}
                      className={cn(
                        "w-full rounded-xl border border-border bg-background p-3 text-left transition-colors",
                        "hover:border-primary/40 hover:bg-secondary/60",
                      )}
                    >
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                          {task.taskKey}
                        </span>
                        {task.overdue ? (
                          <span className="text-[10px] font-medium text-destructive">
                            {t("admin.tasks.overdue")}
                          </span>
                        ) : null}
                      </div>
                      <p className="text-sm font-medium text-foreground line-clamp-2">
                        {task.title}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                        <span className="truncate">
                          {task.assigneeName || "—"}
                        </span>
                        <select
                          className="max-w-[110px] rounded-md border border-border bg-background px-1.5 py-0.5 text-[11px]"
                          value={task.statusId}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => {
                            e.stopPropagation();
                            onMove(task.publicId, Number(e.target.value));
                          }}
                        >
                          {moveStatuses.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
