import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  CalendarRange,
  Combine,
  LayoutGrid,
  Move,
  Plane,
  Plus,
  Puzzle,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminSectionCard from "@/components/admin/AdminSectionCard";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import { AdminEmptyState } from "@/components/admin/AdminSidePanel";
import MetaHelmet from "@/components/MetaHelmet";
import HostClientPicker from "@/components/admin/HostClientPicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  createBerthAbsence,
  deleteBerthAbsence,
  fetchBerthAbsences,
  fetchPlannerData,
} from "@/store/slices/berthPlannerSlice";
import { setBerthRequestAssignments } from "@/store/slices/berthRequestsSlice";
import {
  assignHostBookingSlip,
  createHostBlockedDate,
  createHostManualBooking,
} from "@/store/slices/adminBookingsSlice";
import {
  addDaysIso,
  findRoomProposals,
  nightsBetween,
  subletGaps,
  type BerthAbsence,
  type FindRoomProposal,
} from "@shared/marinaOps";
import { toast } from "sonner";

const today = () => new Date().toISOString().slice(0, 10);

export default function AdminBerthPlanner() {
  const { t } = useAppLocale();
  const [tab, setTab] = useState("find");
  return (
    <AdminLayout>
      <MetaHelmet title={t("admin.ops.planner.title")} />
      <div className="space-y-6">
        <AdminPageHeader icon={Puzzle} title={t("admin.ops.planner.title")} description={t("admin.ops.planner.subtitle")} />
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="find" className="gap-1.5">
              <Wand2 className="h-3.5 w-3.5" />
              {t("admin.ops.planner.tabs.find")}
            </TabsTrigger>
            <TabsTrigger value="sublet" className="gap-1.5">
              <Plane className="h-3.5 w-3.5" />
              {t("admin.ops.planner.tabs.sublet")}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="find" className="mt-4">
            <FindRoom />
          </TabsContent>
          <TabsContent value="sublet" className="mt-4">
            <SubLetting />
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}

/* ───────────────────────────── Find room ───────────────────────────── */

function FindRoom() {
  const { t, formatAdminDate } = useAppLocale();
  const dispatch = useAppDispatch();
  const { marinaId } = useOpsMarina();
  const { data, dataLoading, error } = useAppSelector((s) => s.berthPlanner);
  const [mode, setMode] = useState<"request" | "size">("request");
  const [requestId, setRequestId] = useState<string>("");
  const [from, setFrom] = useState(today());
  const [to, setTo] = useState(addDaysIso(today(), 3));
  const [length, setLength] = useState("");
  const [beam, setBeam] = useState("");
  const [draft, setDraft] = useState("");
  const [maxMoves, setMaxMoves] = useState("2");
  const [ran, setRan] = useState(false);
  const [hovered, setHovered] = useState<number[]>([]);
  const [applying, setApplying] = useState(false);

  // Load unplaced requests for the selector.
  useEffect(() => {
    if (marinaId) void dispatch(fetchPlannerData({ marinaId, from, to }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, marinaId]);

  const requests = data?.requests || [];
  const request = requests.find((r) => r.publicId === requestId) || null;

  useEffect(() => {
    if (!request) return;
    setFrom(request.arrivalDate);
    setTo(request.departureDate);
    setLength(request.boat.lengthMeters != null ? String(request.boat.lengthMeters) : "");
    setBeam(request.boat.widthMeters != null ? String(request.boat.widthMeters) : "");
    setDraft(request.boat.draftMeters != null ? String(request.boat.draftMeters) : "");
  }, [request]);

  const valid = Number(length) > 0 && to > from;
  const run = async () => {
    if (!marinaId || !valid) return;
    await dispatch(fetchPlannerData({ marinaId, from, to }));
    setRan(true);
  };

  const proposals: FindRoomProposal[] = useMemo(() => {
    if (!ran || !data || data.from !== from || data.to !== to || !valid) return [];
    return findRoomProposals({
      slips: data.slips,
      occupancy: data.occupancy,
      boat: { lengthMeters: Number(length), widthMeters: beam ? Number(beam) : null, draftMeters: draft ? Number(draft) : null },
      from,
      to,
      maxMoves: Number(maxMoves),
    });
  }, [ran, data, from, to, length, beam, draft, maxMoves, valid]);

  const apply = async (p: FindRoomProposal) => {
    if (!marinaId) return;
    setApplying(true);
    try {
      if (p.kind === "moves") {
        for (const mv of p.moves) {
          const res = await dispatch(assignHostBookingSlip({ bookingId: mv.bookingId, slipId: mv.toSlipId }));
          if (!assignHostBookingSlip.fulfilled.match(res)) {
            toast.error((res.payload as string) || t("admin.ops.planner.moveFailed"));
            return;
          }
        }
      }
      if (p.kind === "join") {
        const res = await dispatch(
          createHostBlockedDate({
            marinaId,
            slipId: p.slipIds[1],
            startDate: from,
            endDate: addDaysIso(to, -1),
            reason: t("admin.ops.planner.joinedReason", { berth: p.slipNumbers[0], request: request?.requestNumber || "" }),
            isAllDay: true,
          }),
        );
        if (!createHostBlockedDate.fulfilled.match(res)) {
          toast.error(t("admin.ops.planner.joinFailed"));
          return;
        }
      }
      if (request) {
        const slipId = p.kind === "join" ? p.slipIds[0] : p.slipId;
        const res = await dispatch(
          setBerthRequestAssignments({ marinaId, publicId: request.publicId, segments: [{ slipId, fromDate: from, toDate: to }] }),
        );
        if (!setBerthRequestAssignments.fulfilled.match(res)) {
          toast.error((res.payload as string) || t("admin.ops.planner.assignFailed"));
          return;
        }
      }
      toast.success(t("admin.ops.planner.applied"));
      await dispatch(fetchPlannerData({ marinaId, from, to }));
    } finally {
      setApplying(false);
    }
  };

  const slipsByDock = useMemo(() => {
    const map = new Map<string, NonNullable<typeof data>["slips"]>();
    for (const s of data?.slips || []) {
      const key = s.dockName || t("admin.ops.berthPicker.noDock");
      map.set(key, [...(map.get(key) || []), s]);
    }
    return [...map.entries()];
  }, [data, t]);

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
      <AdminSectionCard title={t("admin.ops.planner.dockView")} icon={LayoutGrid} description={t("admin.ops.planner.dockViewHint", { from: formatAdminDate(from), to: formatAdminDate(to) })}>
        <AdminErrorMessage error={error} />
        <div className="space-y-4">
          {slipsByDock.map(([dock, slips]) => (
            <div key={dock}>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{dock}</p>
              <div className="flex flex-wrap gap-2">
                {slips.map((s) => {
                  const occ = data?.occupancy.filter((o) => o.slipId === s.slipId && o.fromDate < to && o.toDate > from) || [];
                  const taken = occ.some((o) => !o.sublettable);
                  const sublet = !taken && occ.length > 0;
                  const lit = hovered.includes(s.slipId);
                  return (
                    <motion.div
                      key={s.slipId}
                      layout
                      animate={{ scale: lit ? 1.08 : 1 }}
                      className={cn(
                        "relative flex h-20 w-14 flex-col items-center justify-end rounded-lg border-2 pb-1 text-[10px] font-semibold transition-colors",
                        !s.isActive && "border-dashed border-border bg-muted text-muted-foreground",
                        s.isActive && taken && "border-border bg-secondary text-foreground",
                        s.isActive && sublet && "border-dashed border-primary bg-primary/10 text-primary",
                        s.isActive && !taken && !sublet && "border-primary/30 bg-accent/15 text-primary",
                        lit && "border-primary ring-4 ring-primary/25",
                      )}
                      title={`${s.slipNumber} · ${s.lengthMeters ?? "?"}×${s.widthMeters ?? "?"} m${occ[0]?.boatName ? ` · ${occ[0].boatName}` : ""}`}
                    >
                      {taken ? (
                        <span className="absolute inset-x-2 top-2 bottom-5 rounded-full bg-primary/70" />
                      ) : null}
                      <span className="relative">{s.slipNumber}</span>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          ))}
          {!dataLoading && !slipsByDock.length ? (
            <AdminEmptyState icon={<LayoutGrid className="h-5 w-5" />} title={t("admin.ops.planner.noBerths")} description={t("admin.ops.planner.noBerthsHint")} />
          ) : null}
          <div className="flex flex-wrap gap-4 border-t border-border pt-3 text-xs text-muted-foreground">
            <Legend className="border-primary/30 bg-accent/15" label={t("admin.ops.berthPicker.availability.free")} />
            <Legend className="border-border bg-secondary" label={t("admin.ops.berthPicker.availability.taken")} />
            <Legend className="border-dashed border-primary bg-primary/10" label={t("admin.ops.berthPicker.availability.sublet")} />
            <Legend className="border-primary ring-2 ring-primary/25" label={t("admin.ops.planner.proposed")} />
          </div>
        </div>
      </AdminSectionCard>

      <div className="space-y-4">
        <AdminSectionCard title={t("admin.ops.planner.findTitle")} icon={Sparkles} description={t("admin.ops.planner.findHint")}>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-muted/60 p-1">
              {(["request", "size"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={cn("rounded-lg py-1.5 text-sm transition-all", mode === m ? "bg-card font-semibold shadow-sm" : "text-muted-foreground")}
                >
                  {t(`admin.ops.planner.mode.${m}`)}
                </button>
              ))}
            </div>
            {mode === "request" ? (
              <div>
                <Label>{t("admin.ops.planner.stayWithoutBerth")}</Label>
                <Select value={requestId || undefined} onValueChange={setRequestId}>
                  <SelectTrigger>
                    <SelectValue placeholder={t("admin.ops.planner.pickRequest")} />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    {requests.map((r) => (
                      <SelectItem key={r.publicId} value={r.publicId}>
                        {r.requestNumber} · {r.boat.name} ({r.boat.lengthMeters ?? "?"} m)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {!requests.length ? <p className="mt-1 text-xs text-muted-foreground">{t("admin.ops.planner.noUnplaced")}</p> : null}
              </div>
            ) : null}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-xs">{t("admin.ops.common.from")}</Label>
                <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
              </div>
              <div>
                <Label className="text-xs">{t("admin.ops.common.to")}</Label>
                <Input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <Label className="text-xs">{t("admin.ops.common.lengthM")}</Label>
                <Input type="number" step="0.1" value={length} onChange={(e) => setLength(e.target.value)} />
              </div>
              <div>
                <Label className="text-xs">{t("admin.ops.common.beamM")}</Label>
                <Input type="number" step="0.1" value={beam} onChange={(e) => setBeam(e.target.value)} />
              </div>
              <div>
                <Label className="text-xs">{t("admin.ops.common.draftM")}</Label>
                <Input type="number" step="0.1" value={draft} onChange={(e) => setDraft(e.target.value)} />
              </div>
            </div>
            <div className="flex items-end gap-2">
              <div className="w-28">
                <Label className="text-xs">{t("admin.ops.planner.maxMoves")}</Label>
                <Select value={maxMoves} onValueChange={setMaxMoves}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["0", "1", "2", "3"].map((n) => (
                      <SelectItem key={n} value={n}>
                        {n}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button className="flex-1" onClick={() => void run()} disabled={!valid || dataLoading}>
                <Wand2 className="mr-1.5 h-4 w-4" />
                {t("admin.ops.planner.findRoom")}
              </Button>
            </div>
          </div>
        </AdminSectionCard>

        <AnimatePresence>
          {ran && valid ? (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-2">
              {proposals.length === 0 ? (
                <AdminEmptyState icon={<Sparkles className="h-5 w-5" />} title={t("admin.ops.planner.noRoom")} description={t("admin.ops.planner.noRoomHint")} />
              ) : (
                proposals.map((p, i) => {
                  const slipIds = p.kind === "join" ? p.slipIds : p.kind === "moves" ? [p.slipId, ...p.moves.map((m) => m.toSlipId)] : [p.slipId];
                  const Icon = p.kind === "direct" ? Sparkles : p.kind === "moves" ? Move : Combine;
                  return (
                    <motion.div
                      key={`${p.kind}-${slipIds.join("-")}`}
                      initial={{ opacity: 0, x: 12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.04 }}
                      onMouseEnter={() => setHovered(slipIds)}
                      onMouseLeave={() => setHovered([])}
                      className="rounded-2xl border border-border bg-card p-4 transition-shadow hover:shadow-md"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <Icon className="h-4 w-4" />
                          </span>
                          <div>
                            <p className="font-semibold">
                              {p.kind === "join" ? `${p.slipNumbers[0]} + ${p.slipNumbers[1]}` : p.slipNumber}
                            </p>
                            <p className="text-xs text-muted-foreground">{t(`admin.ops.planner.kind.${p.kind}`)}</p>
                          </div>
                        </div>
                        {p.kind !== "join" ? (
                          <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-semibold text-primary">
                            {t("admin.ops.berthPicker.spare", { meters: p.spareMeters })}
                          </span>
                        ) : (
                          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                            {p.combinedWidthMeters} m
                          </span>
                        )}
                      </div>
                      {p.kind === "moves" ? (
                        <ul className="mt-3 space-y-1 text-xs">
                          {p.moves.map((m) => (
                            <li key={m.bookingId} className="flex items-center gap-2 rounded-lg bg-muted/50 px-2 py-1">
                              <span className="font-medium">{m.boatName || `#${m.bookingId}`}</span>
                              <span className="text-muted-foreground">{m.fromSlipNumber}</span>
                              <ArrowRight className="h-3 w-3 text-primary" />
                              <span className="font-semibold text-primary">{m.toSlipNumber}</span>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                      <Button size="sm" className="mt-3 w-full" variant={i === 0 ? "default" : "outline"} disabled={applying} onClick={() => void apply(p)}>
                        {request ? t("admin.ops.planner.applyToRequest", { number: request.requestNumber }) : p.kind === "direct" ? t("admin.ops.planner.useBerth") : t("admin.ops.planner.applyPlan")}
                      </Button>
                    </motion.div>
                  );
                })
              )}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={cn("h-3 w-3 rounded border-2", className)} />
      {label}
    </span>
  );
}

/* ───────────────────────────── Sub-letting ───────────────────────────── */

function SubLetting() {
  const { t, formatAdminDate } = useAppLocale();
  const dispatch = useAppDispatch();
  const { marinaId, slips } = useOpsMarina();
  const { absences, absencesLoading, error } = useAppSelector((s) => s.berthPlanner);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [subletting, setSubletting] = useState<{ absence: BerthAbsence; from: string; to: string } | null>(null);

  useEffect(() => {
    if (marinaId) void dispatch(fetchBerthAbsences({ marinaId }));
  }, [dispatch, marinaId]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-gradient-to-r from-primary/10 to-transparent p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-semibold">{t("admin.ops.planner.subletHeadline")}</p>
          <p className="text-sm text-muted-foreground">{t("admin.ops.planner.subletHint")}</p>
        </div>
        <Button onClick={() => setRegisterOpen(true)} disabled={!marinaId}>
          <Plus className="mr-1.5 h-4 w-4" />
          {t("admin.ops.planner.registerAway")}
        </Button>
      </div>
      <AdminErrorMessage error={error} />
      {absencesLoading && !absences.length ? (
        <p className="text-sm text-muted-foreground">{t("admin.ops.common.loading")}</p>
      ) : absences.length === 0 ? (
        <AdminEmptyState icon={<Plane className="h-5 w-5" />} title={t("admin.ops.planner.noAway")} description={t("admin.ops.planner.noAwayHint")} />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {absences.map((a) => {
            const gaps = a.allowSublet ? subletGaps(a) : [];
            const total = nightsBetween(a.fromDate, a.toDate);
            const sold = a.sublets.reduce((n, s) => n + nightsBetween(s.fromDate > a.fromDate ? s.fromDate : a.fromDate, s.toDate < a.toDate ? s.toDate : a.toDate), 0);
            return (
              <motion.div layout key={a.id} className="rounded-2xl border border-border bg-card p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-lg font-bold">{a.slipNumber}</p>
                    <p className="text-sm text-muted-foreground">
                      {a.holderName || "—"} · {a.boatName || "—"}
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                      <CalendarRange className="h-3 w-3" />
                      {formatAdminDate(a.fromDate)} → {formatAdminDate(a.toDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    {a.contractPublicId ? (
                      <Button asChild size="sm" variant="ghost">
                        <Link to={`/admin/contracts/${a.contractPublicId}`}>{t("admin.ops.planner.contract")}</Link>
                      </Button>
                    ) : null}
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-destructive"
                      aria-label={t("admin.ops.common.delete")}
                      onClick={() =>
                        marinaId &&
                        void dispatch(deleteBerthAbsence({ marinaId, absenceId: a.id })).then((r) => {
                          if (deleteBerthAbsence.rejected.match(r)) toast.error(r.payload as string);
                        })
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${total ? (sold / total) * 100 : 0}%` }} />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{t("admin.ops.planner.soldNights", { sold, total })}</p>
                {a.sublets.length ? (
                  <ul className="mt-3 space-y-1 text-xs">
                    {a.sublets.map((s) => (
                      <li key={s.bookingId} className="flex justify-between rounded-lg bg-primary/5 px-2 py-1">
                        <span>{s.guestName || `#${s.bookingId}`}</span>
                        <span className="text-muted-foreground">
                          {formatAdminDate(s.fromDate)} → {formatAdminDate(s.toDate)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}
                {!a.allowSublet ? (
                  <p className="mt-3 text-xs text-muted-foreground">{t("admin.ops.planner.subletDisabled")}</p>
                ) : (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {gaps.map((g) => (
                      <Button key={g.fromDate} size="sm" variant="outline" onClick={() => setSubletting({ absence: a, from: g.fromDate, to: g.toDate })}>
                        {t("admin.ops.planner.subletGap", { nights: g.nights, from: formatAdminDate(g.fromDate) })}
                      </Button>
                    ))}
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      )}

      {marinaId && registerOpen ? (
        <RegisterAwayDialog marinaId={marinaId} slips={slips.map((s) => ({ id: s.id, number: s.slip_number }))} onClose={() => setRegisterOpen(false)} />
      ) : null}
      {marinaId && subletting ? (
        <SubletDialog marinaId={marinaId} target={subletting} onClose={() => setSubletting(null)} />
      ) : null}
    </div>
  );
}

function RegisterAwayDialog({ marinaId, slips, onClose }: { marinaId: number; slips: Array<{ id: number; number: string }>; onClose: () => void }) {
  const { t, formatAdminDate } = useAppLocale();
  const dispatch = useAppDispatch();
  const { data, saving } = useAppSelector((s) => s.berthPlanner);
  const formik = useFormik({
    initialValues: { slipId: "", bookingId: "", fromDate: today(), toDate: addDaysIso(today(), 7), reason: "", allowSublet: true },
    validationSchema: Yup.object({
      slipId: Yup.string().required(t("admin.ops.errors.berthRequired")),
      bookingId: Yup.string().required(t("admin.ops.errors.holderRequired")),
      toDate: Yup.string().test("after", t("admin.ops.errors.endAfterStart"), function (v) {
        return !!v && v > (this.parent as { fromDate: string }).fromDate;
      }),
    }),
    onSubmit: async (v) => {
      const res = await dispatch(
        createBerthAbsence({
          marinaId,
          slipId: Number(v.slipId),
          bookingId: Number(v.bookingId),
          fromDate: v.fromDate,
          toDate: v.toDate,
          reason: v.reason || undefined,
          allowSublet: v.allowSublet,
        }),
      );
      if (createBerthAbsence.fulfilled.match(res)) {
        toast.success(t("admin.ops.planner.awaySaved"));
        onClose();
      } else toast.error(res.payload as string);
    },
  });
  const v = formik.values;
  useEffect(() => {
    if (v.fromDate && v.toDate > v.fromDate) void dispatch(fetchPlannerData({ marinaId, from: v.fromDate, to: v.toDate }));
  }, [dispatch, marinaId, v.fromDate, v.toDate]);
  const holders = (data?.occupancy || []).filter((o) => String(o.slipId) === v.slipId && o.fromDate <= v.fromDate && o.toDate >= v.toDate);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <form onSubmit={formik.handleSubmit} className="space-y-3">
          <DialogHeader>
            <DialogTitle>{t("admin.ops.planner.registerAway")}</DialogTitle>
            <DialogDescription>{t("admin.ops.planner.registerAwayHint")}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>{t("admin.ops.common.from")}</Label>
              <Input type="date" {...formik.getFieldProps("fromDate")} />
            </div>
            <div>
              <Label>{t("admin.ops.planner.returnDay")}</Label>
              <Input type="date" {...formik.getFieldProps("toDate")} />
              {formik.errors.toDate ? <p className="mt-1 text-xs text-destructive">{formik.errors.toDate}</p> : null}
            </div>
          </div>
          <div>
            <Label>{t("admin.ops.common.berth")}</Label>
            <Select value={v.slipId || undefined} onValueChange={(x) => void formik.setValues({ ...v, slipId: x, bookingId: "" })}>
              <SelectTrigger>
                <SelectValue placeholder={t("admin.ops.common.select")} />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                {slips.map((s) => (
                  <SelectItem key={s.id} value={String(s.id)}>
                    {s.number}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {formik.touched.slipId && formik.errors.slipId ? <p className="mt-1 text-xs text-destructive">{formik.errors.slipId}</p> : null}
          </div>
          <div>
            <Label>{t("admin.ops.planner.holderStay")}</Label>
            <Select value={v.bookingId || undefined} onValueChange={(x) => formik.setFieldValue("bookingId", x)} disabled={!v.slipId}>
              <SelectTrigger>
                <SelectValue placeholder={holders.length ? t("admin.ops.common.select") : t("admin.ops.planner.noHolder")} />
              </SelectTrigger>
              <SelectContent>
                {holders.map((h) => (
                  <SelectItem key={h.bookingId} value={String(h.bookingId)}>
                    {h.boatName || `#${h.bookingId}`} · {formatAdminDate(h.fromDate)} → {formatAdminDate(h.toDate)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {formik.submitCount > 0 && formik.errors.bookingId ? <p className="mt-1 text-xs text-destructive">{formik.errors.bookingId}</p> : null}
          </div>
          <div>
            <Label>{t("admin.ops.common.reason")}</Label>
            <Input {...formik.getFieldProps("reason")} />
          </div>
          <label className="flex items-center justify-between rounded-xl border border-border p-3 text-sm">
            <span>
              <span className="block font-medium">{t("admin.ops.planner.allowSublet")}</span>
              <span className="block text-xs text-muted-foreground">{t("admin.ops.planner.allowSubletHint")}</span>
            </span>
            <Switch checked={v.allowSublet} onCheckedChange={(c) => formik.setFieldValue("allowSublet", c)} />
          </label>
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

function SubletDialog({
  marinaId,
  target,
  onClose,
}: {
  marinaId: number;
  target: { absence: BerthAbsence; from: string; to: string };
  onClose: () => void;
}) {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const creating = useAppSelector((s) => s.adminBookings.creatingBooking);
  const formik = useFormik({
    initialValues: {
      userId: "" as number | "",
      clientLabel: "",
      clientEmail: "",
      fromDate: target.from,
      toDate: target.to,
      boatName: "",
      boatLengthMeters: "",
      pricePerDay: "",
    },
    validationSchema: Yup.object({
      userId: Yup.number().typeError(t("admin.ops.errors.clientRequired")).required(t("admin.ops.errors.clientRequired")),
      boatName: Yup.string().trim().required(t("admin.ops.errors.vesselNameRequired")),
      boatLengthMeters: Yup.number().typeError(t("admin.ops.errors.lengthRequired")).positive(t("admin.ops.errors.lengthRequired")).required(t("admin.ops.errors.lengthRequired")),
      fromDate: Yup.string().test("inside", t("admin.ops.errors.insideAway"), (v) => !!v && v >= target.from),
      toDate: Yup.string().test("inside", t("admin.ops.errors.insideAway"), function (v) {
        return !!v && v <= target.to && v > (this.parent as { fromDate: string }).fromDate;
      }),
    }),
    onSubmit: async (v) => {
      const res = await dispatch(
        createHostManualBooking({
          marinaId,
          slipId: target.absence.slipId,
          checkIn: v.fromDate,
          checkOut: v.toDate,
          guestName: v.clientLabel,
          guestEmail: v.clientEmail,
          userId: Number(v.userId),
          boatName: v.boatName.trim(),
          boatLengthMeters: Number(v.boatLengthMeters),
          pricePerDay: v.pricePerDay === "" ? null : Number(v.pricePerDay),
          notes: t("admin.ops.planner.subletNote", { berth: target.absence.slipNumber }),
        }),
      );
      if (createHostManualBooking.fulfilled.match(res)) {
        toast.success(t("admin.ops.planner.subletCreated"));
        void dispatch(fetchBerthAbsences({ marinaId }));
        onClose();
      } else toast.error((res.payload as string) || t("admin.ops.planner.subletFailed"));
    },
  });
  const err = (k: keyof typeof formik.values) =>
    formik.submitCount > 0 && formik.errors[k] ? <p className="mt-1 text-xs text-destructive">{String(formik.errors[k])}</p> : null;
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <form onSubmit={formik.handleSubmit} className="space-y-3">
          <DialogHeader>
            <DialogTitle>{t("admin.ops.planner.subletTitle", { berth: target.absence.slipNumber })}</DialogTitle>
            <DialogDescription>{t("admin.ops.planner.subletDialogHint")}</DialogDescription>
          </DialogHeader>
          <HostClientPicker
            marinaId={String(marinaId)}
            selectedUserId={formik.values.userId}
            selectedLabel={formik.values.clientLabel}
            selectedEmail={formik.values.clientEmail}
            onSelect={(c) => void formik.setValues({ ...formik.values, userId: c.id, clientLabel: c.full_name, clientEmail: c.email })}
          />
          {err("userId")}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>{t("admin.ops.common.from")}</Label>
              <Input type="date" min={target.from} max={target.to} {...formik.getFieldProps("fromDate")} />
              {err("fromDate")}
            </div>
            <div>
              <Label>{t("admin.ops.common.to")}</Label>
              <Input type="date" min={target.from} max={target.to} {...formik.getFieldProps("toDate")} />
              {err("toDate")}
            </div>
            <div>
              <Label>{t("admin.ops.common.vesselName")}</Label>
              <Input {...formik.getFieldProps("boatName")} />
              {err("boatName")}
            </div>
            <div>
              <Label>{t("admin.ops.common.lengthM")}</Label>
              <Input type="number" step="0.01" {...formik.getFieldProps("boatLengthMeters")} />
              {err("boatLengthMeters")}
            </div>
            <div className="sm:col-span-2">
              <Label>{t("admin.ops.requests.berthRate")}</Label>
              <Input type="number" step="0.01" placeholder={t("admin.ops.requests.marinaDefaultRate")} {...formik.getFieldProps("pricePerDay")} />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {t("admin.ops.common.cancel")}
            </Button>
            <Button type="submit" disabled={Boolean(creating)}>
              {t("admin.ops.planner.createSublet")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
