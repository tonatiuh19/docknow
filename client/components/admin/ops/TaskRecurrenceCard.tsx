import { useEffect, useState } from "react";
import { Repeat } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAppLocale } from "@/i18n/useAppLocale";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchTaskRecurrence, saveTaskRecurrence } from "@/store/slices/staffSlice";
import { nextRecurrenceDate, type TaskRecurrenceFrequency } from "@shared/marinaOps";
import { toast } from "sonner";

/**
 * Recurring schedule for a maintenance task: occurrences (with the same
 * checklist, assignee and berth) are generated when the task list loads.
 */
export default function TaskRecurrenceCard({ publicId }: { publicId: string }) {
  const { t, formatAdminDate } = useAppLocale();
  const dispatch = useAppDispatch();
  const recurrence = useAppSelector((s) => s.staff.recurrences[publicId]);
  const saving = useAppSelector((s) => s.staff.saving);
  const today = new Date().toISOString().slice(0, 10);
  const [frequency, setFrequency] = useState<TaskRecurrenceFrequency | "none">("none");
  const [interval, setInterval] = useState("1");
  const [startOn, setStartOn] = useState(nextRecurrenceDate(today, "weekly"));
  const [endsOn, setEndsOn] = useState("");

  useEffect(() => {
    void dispatch(fetchTaskRecurrence(publicId));
  }, [dispatch, publicId]);

  useEffect(() => {
    if (recurrence) {
      setFrequency(recurrence.frequency);
      setInterval(String(recurrence.intervalCount));
      setStartOn(recurrence.nextRunOn);
      setEndsOn(recurrence.endsOn || "");
    } else if (recurrence === null) {
      setFrequency("none");
    }
  }, [recurrence]);

  const save = async () => {
    const res =
      frequency === "none"
        ? await dispatch(saveTaskRecurrence({ publicId, remove: true }))
        : await dispatch(
            saveTaskRecurrence({
              publicId,
              frequency,
              intervalCount: Math.max(1, Number(interval) || 1),
              startOn,
              endsOn: endsOn || null,
            }),
          );
    if (saveTaskRecurrence.fulfilled.match(res)) toast.success(t("admin.ops.recurrence.saved"));
    else toast.error((res.payload as string) || t("admin.ops.recurrence.failed"));
  };

  return (
    <div className="rounded-xl border border-border bg-muted/30 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-1.5 text-sm font-semibold">
          <Repeat className="h-4 w-4 text-primary" />
          {t("admin.ops.recurrence.title")}
        </h3>
        {recurrence?.isActive ? (
          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
            {t("admin.ops.recurrence.next", { date: formatAdminDate(recurrence.nextRunOn) })}
          </span>
        ) : null}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <div>
          <Label className="text-xs">{t("admin.ops.recurrence.schedule")}</Label>
          <Select value={frequency} onValueChange={(v) => setFrequency(v as TaskRecurrenceFrequency | "none")}>
            <SelectTrigger className="h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(["none", "daily", "weekly", "monthly"] as const).map((f) => (
                <SelectItem key={f} value={f}>
                  {t(`admin.ops.recurrence.frequency.${f}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {frequency !== "none" ? (
          <>
            <div>
              <Label className="text-xs">{t("admin.ops.recurrence.every")}</Label>
              <Input className="h-9" type="number" min="1" max="52" value={interval} onChange={(e) => setInterval(e.target.value)} />
            </div>
            <div>
              <Label className="text-xs">{t("admin.ops.recurrence.firstOn")}</Label>
              <Input className="h-9" type="date" min={today} value={startOn} onChange={(e) => setStartOn(e.target.value)} />
            </div>
            <div>
              <Label className="text-xs">{t("admin.ops.recurrence.endsOn")}</Label>
              <Input className="h-9" type="date" min={startOn} value={endsOn} onChange={(e) => setEndsOn(e.target.value)} />
            </div>
          </>
        ) : null}
      </div>
      {frequency !== "none" ? (
        <p className="mt-2 text-xs text-muted-foreground">
          {t(`admin.ops.recurrence.summary.${frequency}`, { count: Math.max(1, Number(interval) || 1) })}
        </p>
      ) : null}
      <div className="mt-2 flex justify-end">
        <Button size="sm" variant="outline" onClick={() => void save()} disabled={saving || (frequency === "none" && !recurrence)}>
          {t("admin.ops.common.save")}
        </Button>
      </div>
    </div>
  );
}
