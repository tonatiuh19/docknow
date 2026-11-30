import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import { motion } from "framer-motion";
import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  List,
  Plus,
  Trash2,
  UsersRound,
  XCircle,
} from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminSectionCard from "@/components/admin/AdminSectionCard";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import { AdminEmptyState } from "@/components/admin/AdminSidePanel";
import MetaHelmet from "@/components/MetaHelmet";
import OpsKpiCard from "@/components/admin/ops/OpsKpiCard";
import OpsStatusBadge from "@/components/admin/ops/OpsStatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useOpsMarina } from "@/hooks/useOpsMarina";
import { useAppLocale } from "@/i18n/useAppLocale";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  deleteStaffAbsence,
  fetchStaff,
  fetchStaffAbsences,
  saveStaffAbsence,
} from "@/store/slices/staffSlice";
import {
  STAFF_ABSENCE_TYPES,
  addDaysIso,
  type StaffAbsence,
  type StaffAbsenceType,
} from "@shared/marinaOps";
import { toast } from "sonner";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

export default function AdminStaff() {
  const { t, formatAdminDate } = useAppLocale();
  const dispatch = useAppDispatch();
  const { marinaId } = useOpsMarina();
  const { staff, canManage, staffLoading, absences, absencesLoading, error } = useAppSelector((s) => s.staff);
  const thisYear = new Date().getUTCFullYear();
  const [year, setYear] = useState(thisYear);
  const [hostFilter, setHostFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [view, setView] = useState<"list" | "calendar">("list");
  const [registerOpen, setRegisterOpen] = useState(false);

  const reload = () => {
    if (!marinaId) return;
    void dispatch(fetchStaff({ marinaId, year }));
    void dispatch(fetchStaffAbsences({ marinaId, year }));
  };
  useEffect(reload, [dispatch, marinaId, year]); // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = absences.filter(
    (a) =>
      (hostFilter === "all" || String(a.hostId) === hostFilter) &&
      (statusFilter === "all" || a.status === statusFilter) &&
      (typeFilter === "all" || a.absenceType === typeFilter),
  );
  const pending = absences.filter((a) => a.status === "pending").length;
  const outToday = staff.filter((s) => s.absentToday).length;
  const totalDays = absences.filter((a) => a.status === "approved").reduce((n, a) => n + a.days, 0);

  const review = async (a: StaffAbsence, status: "approved" | "rejected") => {
    if (!marinaId) return;
    const res = await dispatch(saveStaffAbsence({ marinaId, absenceId: a.id, status }));
    if (saveStaffAbsence.fulfilled.match(res)) {
      toast.success(t(`admin.ops.staff.reviewed.${status}`));
      reload();
    }
  };

  return (
    <AdminLayout>
      <MetaHelmet title={t("admin.ops.staff.title")} />
      <div className="space-y-6">
        <AdminPageHeader
          icon={UsersRound}
          title={t("admin.ops.staff.title")}
          description={t("admin.ops.staff.subtitle")}
          actions={
            <div className="flex gap-2">
              <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
                <SelectTrigger className="w-28">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[thisYear - 1, thisYear, thisYear + 1].map((y) => (
                    <SelectItem key={y} value={String(y)}>
                      {y}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button onClick={() => setRegisterOpen(true)} disabled={!marinaId}>
                <Plus className="mr-1.5 h-4 w-4" />
                {t("admin.ops.staff.register")}
              </Button>
            </div>
          }
        />
        <AdminErrorMessage error={error} />

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <OpsKpiCard icon={UsersRound} label={t("admin.ops.staff.kpi.team")} value={staff.length} index={0} />
          <OpsKpiCard icon={CalendarDays} label={t("admin.ops.staff.kpi.outToday")} value={outToday} tone={outToday ? "primary" : "default"} index={1} />
          <OpsKpiCard icon={ClipboardList} label={t("admin.ops.staff.kpi.pending")} value={pending} tone={pending ? "danger" : "default"} index={2} onClick={() => setStatusFilter("pending")} active={statusFilter === "pending"} />
          <OpsKpiCard icon={CheckCircle2} label={t("admin.ops.staff.kpi.days", { year })} value={totalDays} index={3} />
        </div>

        <AdminSectionCard title={t("admin.ops.staff.team")} icon={UsersRound}>
          {staffLoading && !staff.length ? (
            <p className="text-sm text-muted-foreground">{t("admin.ops.common.loading")}</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {staff.map((m, i) => (
                <motion.button
                  key={m.hostId}
                  type="button"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                  onClick={() => setHostFilter(hostFilter === String(m.hostId) ? "all" : String(m.hostId))}
                  className={cn(
                    "flex items-center gap-3 rounded-2xl border bg-card p-4 text-left transition-all hover:shadow-md",
                    hostFilter === String(m.hostId) ? "border-primary ring-2 ring-primary/20" : "border-border",
                  )}
                >
                  <span className="relative">
                    {m.avatarUrl ? (
                      <img src={m.avatarUrl} alt="" className="h-12 w-12 rounded-full object-cover" />
                    ) : (
                      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-primary/25 to-primary/5 text-sm font-bold text-primary">
                        {initials(m.fullName)}
                      </span>
                    )}
                    <span
                      className={cn(
                        "absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-card",
                        m.absentToday ? "bg-muted-foreground" : "bg-primary",
                      )}
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-foreground">{m.fullName}</span>
                    <span className="block truncate text-xs text-muted-foreground">{t(`admin.ops.staff.roles.${m.role}`)} · {m.email}</span>
                    <span className="mt-1 flex flex-wrap gap-1 text-[11px]">
                      <span className="rounded-full bg-secondary px-2">{t("admin.ops.staff.openTasks", { count: m.openTasks })}</span>
                      <span className="rounded-full bg-secondary px-2">{t("admin.ops.staff.daysOff", { count: m.absenceSummary.total })}</span>
                      {m.absentToday ? <span className="rounded-full bg-primary/10 px-2 text-primary">{t("admin.ops.staff.outToday")}</span> : null}
                    </span>
                  </span>
                </motion.button>
              ))}
            </div>
          )}
        </AdminSectionCard>

        <AdminSectionCard
          title={t("admin.ops.staff.absences")}
          icon={CalendarDays}
          toolbar={
            <div className="flex flex-wrap items-center gap-2">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="h-9 w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("admin.ops.staff.allStatus")}</SelectItem>
                  {["pending", "approved", "rejected"].map((s) => (
                    <SelectItem key={s} value={s}>
                      {t(`admin.ops.staff.status.${s}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="h-9 w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("admin.ops.staff.allTypes")}</SelectItem>
                  {STAFF_ABSENCE_TYPES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {t(`admin.ops.staff.types.${s}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="inline-flex rounded-lg border border-border p-0.5">
                <Button size="sm" variant={view === "list" ? "default" : "ghost"} className="h-8" onClick={() => setView("list")}>
                  <List className="mr-1 h-3.5 w-3.5" />
                  {t("admin.ops.staff.list")}
                </Button>
                <Button size="sm" variant={view === "calendar" ? "default" : "ghost"} className="h-8" onClick={() => setView("calendar")}>
                  <CalendarDays className="mr-1 h-3.5 w-3.5" />
                  {t("admin.ops.staff.calendar")}
                </Button>
              </div>
            </div>
          }
        >
          {view === "calendar" ? (
            <AbsenceCalendar absences={filtered} year={year} />
          ) : absencesLoading && !absences.length ? (
            <p className="text-sm text-muted-foreground">{t("admin.ops.common.loading")}</p>
          ) : filtered.length === 0 ? (
            <AdminEmptyState icon={<CalendarDays className="h-5 w-5" />} title={t("admin.ops.staff.noAbsences")} description={t("admin.ops.staff.noAbsencesHint")} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="py-2">{t("admin.ops.staff.member")}</th>
                    <th className="py-2">{t("admin.ops.staff.type")}</th>
                    <th className="py-2">{t("admin.ops.staff.period")}</th>
                    <th className="py-2 text-center">{t("admin.ops.staff.days")}</th>
                    <th className="py-2">{t("admin.ops.common.reason")}</th>
                    <th className="py-2">{t("admin.ops.common.status")}</th>
                    <th className="py-2 text-right">{t("admin.ops.common.actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((a) => (
                    <tr key={a.id} className="border-t border-border">
                      <td className="py-3 font-medium">{a.hostName}</td>
                      <td className="py-3">
                        <span className="rounded-md bg-secondary px-2 py-0.5 text-xs font-semibold">{t(`admin.ops.staff.types.${a.absenceType}`)}</span>
                      </td>
                      <td className="py-3 text-muted-foreground">
                        {formatAdminDate(a.fromDate)} – {formatAdminDate(a.toDate)}
                      </td>
                      <td className="py-3 text-center">{a.days}</td>
                      <td className="max-w-[220px] truncate py-3 text-muted-foreground">{a.reason || "—"}</td>
                      <td className="py-3">
                        <OpsStatusBadge status={a.status} label={t(`admin.ops.staff.status.${a.status}`)} />
                      </td>
                      <td className="py-3">
                        <div className="flex justify-end gap-1">
                          {canManage && a.status === "pending" ? (
                            <>
                              <Button size="icon" variant="ghost" className="h-8 w-8 text-primary" title={t("admin.ops.staff.approve")} onClick={() => void review(a, "approved")}>
                                <CheckCircle2 className="h-4 w-4" />
                              </Button>
                              <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" title={t("admin.ops.staff.reject")} onClick={() => void review(a, "rejected")}>
                                <XCircle className="h-4 w-4" />
                              </Button>
                            </>
                          ) : null}
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8"
                            title={t("admin.ops.common.delete")}
                            onClick={() =>
                              marinaId &&
                              void dispatch(deleteStaffAbsence({ marinaId, absenceId: a.id })).then((r) => {
                                if (deleteStaffAbsence.fulfilled.match(r)) reload();
                                else toast.error(r.payload as string);
                              })
                            }
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-4 text-xs text-muted-foreground">
            {t("admin.ops.staff.tasksHint")}{" "}
            <Link to="/admin/tasks" className="font-medium text-primary hover:underline">
              {t("admin.ops.staff.goToTasks")}
            </Link>
          </p>
        </AdminSectionCard>
      </div>

      {marinaId && registerOpen ? (
        <RegisterAbsenceDialog
          marinaId={marinaId}
          canManage={canManage}
          staff={staff.map((s) => ({ id: s.hostId, name: s.fullName }))}
          onClose={() => setRegisterOpen(false)}
          onSaved={() => {
            setRegisterOpen(false);
            reload();
          }}
        />
      ) : null}
    </AdminLayout>
  );
}

function AbsenceCalendar({ absences, year }: { absences: StaffAbsence[]; year: number }) {
  const { t, appLocale } = useAppLocale();
  const now = new Date();
  const [month, setMonth] = useState(now.getUTCFullYear() === year ? now.getUTCMonth() : 0);
  const first = new Date(Date.UTC(year, month, 1));
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const offset = (first.getUTCDay() + 6) % 7; // Monday first
  const label = first.toLocaleDateString(appLocale, { month: "long", year: "numeric", timeZone: "UTC" });
  const cells = useMemo(() => {
    const out: Array<{ day: number; iso: string } | null> = Array.from({ length: offset }, () => null);
    for (let d = 1; d <= daysInMonth; d += 1) {
      out.push({ day: d, iso: `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}` });
    }
    return out;
  }, [offset, daysInMonth, year, month]);
  const todayIso = new Date().toISOString().slice(0, 10);
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <Button size="icon" variant="ghost" onClick={() => setMonth((m) => Math.max(0, m - 1))} disabled={month === 0} aria-label={t("admin.ops.common.previous")}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <p className="font-semibold capitalize">{label}</p>
        <Button size="icon" variant="ghost" onClick={() => setMonth((m) => Math.min(11, m + 1))} disabled={month === 11} aria-label={t("admin.ops.common.next")}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-muted-foreground">
        {Array.from({ length: 7 }, (_, i) =>
          new Date(Date.UTC(2024, 0, 1 + i)).toLocaleDateString(appLocale, { weekday: "short", timeZone: "UTC" }),
        ).map((d) => (
          <span key={d} className="py-1 capitalize">
            {d}
          </span>
        ))}
        {cells.map((c, i) =>
          c ? (
            <div
              key={c.iso}
              className={cn(
                "min-h-[72px] rounded-lg border border-border bg-card p-1 text-left",
                c.iso === todayIso && "border-primary ring-1 ring-primary/30",
              )}
            >
              <span className="text-xs font-medium text-foreground">{c.day}</span>
              <div className="mt-0.5 space-y-0.5">
                {absences
                  .filter((a) => a.fromDate <= c.iso && a.toDate >= c.iso)
                  .slice(0, 3)
                  .map((a) => (
                    <span
                      key={a.id}
                      title={`${a.hostName} · ${t(`admin.ops.staff.types.${a.absenceType}`)}`}
                      className={cn(
                        "block truncate rounded px-1 text-[10px]",
                        a.status === "approved" && "bg-primary/15 text-primary",
                        a.status === "pending" && "border border-dashed border-primary/50 text-primary",
                        a.status === "rejected" && "bg-muted text-muted-foreground line-through",
                      )}
                    >
                      {a.hostName.split(" ")[0]}
                    </span>
                  ))}
              </div>
            </div>
          ) : (
            <span key={`pad-${i}`} />
          ),
        )}
      </div>
    </div>
  );
}

function RegisterAbsenceDialog({
  marinaId,
  canManage,
  staff,
  onClose,
  onSaved,
}: {
  marinaId: number;
  canManage: boolean;
  staff: Array<{ id: number; name: string }>;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const { saving, error } = useAppSelector((s) => s.staff);
  const myId = useAppSelector((s) => s.hostAuth.host?.id);
  const today = new Date().toISOString().slice(0, 10);
  const formik = useFormik({
    initialValues: {
      hostId: String(myId || staff[0]?.id || ""),
      absenceType: "vacation" as StaffAbsenceType,
      fromDate: today,
      toDate: addDaysIso(today, 1),
      reason: "",
    },
    validationSchema: Yup.object({
      hostId: Yup.string().required(t("admin.ops.errors.memberRequired")),
      toDate: Yup.string().test("after", t("admin.ops.errors.endAfterStart"), function (v) {
        return !!v && v >= (this.parent as { fromDate: string }).fromDate;
      }),
      reason: Yup.string().max(500),
    }),
    onSubmit: async (v) => {
      const res = await dispatch(saveStaffAbsence({ marinaId, ...v, hostId: Number(v.hostId) }));
      if (saveStaffAbsence.fulfilled.match(res)) {
        toast.success(t("admin.ops.staff.saved"));
        onSaved();
      }
    },
  });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <form onSubmit={formik.handleSubmit} className="space-y-3">
          <DialogHeader>
            <DialogTitle>{t("admin.ops.staff.register")}</DialogTitle>
            <DialogDescription>{canManage ? t("admin.ops.staff.registerHintManager") : t("admin.ops.staff.registerHint")}</DialogDescription>
          </DialogHeader>
          {canManage ? (
            <div>
              <Label>{t("admin.ops.staff.member")}</Label>
              <Select value={formik.values.hostId} onValueChange={(v) => formik.setFieldValue("hostId", v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {staff.map((s) => (
                    <SelectItem key={s.id} value={String(s.id)}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}
          <div>
            <Label>{t("admin.ops.staff.type")}</Label>
            <Select value={formik.values.absenceType} onValueChange={(v) => formik.setFieldValue("absenceType", v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STAFF_ABSENCE_TYPES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {t(`admin.ops.staff.types.${s}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>{t("admin.ops.common.from")}</Label>
              <Input type="date" {...formik.getFieldProps("fromDate")} />
            </div>
            <div>
              <Label>{t("admin.ops.staff.lastDay")}</Label>
              <Input type="date" {...formik.getFieldProps("toDate")} />
              {formik.errors.toDate ? <p className="mt-1 text-xs text-destructive">{formik.errors.toDate}</p> : null}
            </div>
          </div>
          <div>
            <Label>{t("admin.ops.common.reason")}</Label>
            <Textarea rows={2} {...formik.getFieldProps("reason")} />
          </div>
          <AdminErrorMessage error={error} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {t("admin.ops.common.cancel")}
            </Button>
            <Button type="submit" disabled={saving}>
              {t("admin.ops.common.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
