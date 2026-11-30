import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import { AnimatePresence, motion } from "framer-motion";
import {
  Anchor,


  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileText,
  Globe,
  Inbox,
  Mail,
  MessageCircle,
  Phone,
  Plus,
  Receipt,
  Search,
  Send,
  Split,
  Trash2,
  UserRound,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminSectionCard from "@/components/admin/AdminSectionCard";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import AdminSidePanel, { AdminEmptyState, AdminPanelSection } from "@/components/admin/AdminSidePanel";
import MetaHelmet from "@/components/MetaHelmet";
import OpsStatusBadge from "@/components/admin/ops/OpsStatusBadge";
import ClientVesselFields, {
  clientVesselErrors,
  clientVesselPayload,
  emptyClientVessel,
  type ClientVesselValue,
} from "@/components/admin/ops/ClientVesselFields";
import ServicesPicker, { type ServiceSelection } from "@/components/admin/ops/ServicesPicker";
import BerthPickerDialog from "@/components/admin/ops/BerthPickerDialog";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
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
  clearBerthRequestDetail,
  convertBerthRequest,
  createBerthRequest,
  fetchBerthRequestDetail,
  fetchBerthRequests,
  requestBerthDocuments,
  setBerthRequestAssignments,
  updateBerthRequest,
  updateBerthRequestDocument,
} from "@/store/slices/berthRequestsSlice";
import {
  BERTH_REQUEST_CHANNELS,
  BERTH_REQUEST_STATUSES,
  BERTH_UTILITIES,
  addDaysIso,
  nightsBetween,
  serviceLineTotal,
  type BerthRequestChannel,
  type BerthRequestDetail,
  type BerthRequestSummary,
  type BerthUtility,
} from "@shared/marinaOps";
import { toast } from "sonner";

const CHANNEL_ICON: Record<BerthRequestChannel, typeof Phone> = {
  phone: Phone,
  email: Mail,
  website: Globe,
  walk_in: UserRound,
  whatsapp: MessageCircle,
  other: Inbox,
};

const today = () => new Date().toISOString().slice(0, 10);

export default function AdminBerthRequests() {
  const { t, formatAdminDate } = useAppLocale();
  const dispatch = useAppDispatch();
  const [params, setParams] = useSearchParams();
  const { marinaId, money } = useOpsMarina();
  const { list, statusCounts, listLoading, error } = useAppSelector((s) => s.berthRequests);
  const [status, setStatus] = useState<string>("");
  const [q, setQ] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const openId = params.get("open");

  useEffect(() => {
    if (!marinaId) return;
    const handle = window.setTimeout(() => {
      void dispatch(fetchBerthRequests({ marinaId, status: status || undefined, q: q.trim() || undefined }));
    }, 250);
    return () => window.clearTimeout(handle);
  }, [dispatch, marinaId, status, q]);

  useEffect(() => {
    if (marinaId && openId) void dispatch(fetchBerthRequestDetail({ marinaId, publicId: openId }));
  }, [dispatch, marinaId, openId]);

  const total = Object.values(statusCounts).reduce((a, b) => a + b, 0);

  const columns: DataGridColumn<BerthRequestSummary>[] = [
    {
      key: "number",
      label: t("admin.ops.requests.number"),
      render: (r) => {
        const Icon = CHANNEL_ICON[r.channel as BerthRequestChannel] || Inbox;
        return (
          <div>
            <p className="font-mono text-sm font-semibold text-foreground">{r.requestNumber}</p>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
              <Icon className="h-3 w-3" />
              {t(`admin.ops.requests.channels.${r.channel}`)}
            </p>
          </div>
        );
      },
    },
    {
      key: "client",
      label: t("admin.ops.common.client"),
      render: (r) => (
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{r.client.fullName}</p>
          <p className="truncate text-xs text-muted-foreground">{r.client.email}</p>
        </div>
      ),
    },
    {
      key: "vessel",
      label: t("admin.ops.common.vessel"),
      render: (r) => (
        <div>
          <p className="text-sm">{r.boat.name}</p>
          <p className="text-xs text-muted-foreground">
            {r.boat.widthMeters ?? "—"}m × {r.boat.lengthMeters ?? "—"}m
          </p>
        </div>
      ),
    },
    {
      key: "dates",
      label: t("admin.ops.requests.dates"),
      render: (r) => (
        <div className="text-sm">
          <p>{formatAdminDate(r.arrivalDate)}</p>
          <p className="text-xs text-muted-foreground">→ {formatAdminDate(r.departureDate)} · {t("admin.ops.common.nightsCount", { count: r.nights })}</p>
        </div>
      ),
    },
    {
      key: "assigned",
      label: t("admin.ops.requests.assigned"),
      render: (r) => (
        <div className="w-24">
          <Progress value={r.nights ? (r.assignedNights / r.nights) * 100 : 0} className="h-1.5" />
          <p className="mt-1 text-[11px] text-muted-foreground">
            {r.assignedNights}/{r.nights}
          </p>
        </div>
      ),
    },
    {
      key: "status",
      label: t("admin.ops.common.status"),
      render: (r) => (
        <div className="flex flex-col items-start gap-1">
          <OpsStatusBadge status={r.status} label={t(`admin.ops.requests.status.${r.status}`)} pulse={r.status === "pending"} />
          <span className="text-xs font-medium text-foreground">{money(r.quotedTotal)}</span>
        </div>
      ),
    },
  ];

  const open = (publicId: string | null) => {
    const next = new URLSearchParams(params);
    if (publicId) next.set("open", publicId);
    else next.delete("open");
    setParams(next, { replace: true });
    if (!publicId) dispatch(clearBerthRequestDetail());
  };

  return (
    <AdminLayout>
      <MetaHelmet title={t("admin.ops.requests.title")} />
      <div className="space-y-6">
        <AdminPageHeader
          icon={Inbox}
          title={t("admin.ops.requests.title")}
          description={t("admin.ops.requests.subtitle")}
          actions={
            <Button onClick={() => setCreateOpen(true)} disabled={!marinaId}>
              <Plus className="mr-1.5 h-4 w-4" />
              {t("admin.ops.requests.add")}
            </Button>
          }
        />

        <AdminSectionCard
          toolbar={
            <div className="flex w-full flex-col gap-3">
              <div className="relative w-full sm:max-w-md">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input className="pl-9" placeholder={t("admin.ops.requests.search")} value={q} onChange={(e) => setQ(e.target.value)} />
              </div>
              <div className="flex gap-1 overflow-x-auto rounded-xl bg-muted/60 p-1">
                {["", ...BERTH_REQUEST_STATUSES].map((s) => (
                  <button
                    key={s || "all"}
                    type="button"
                    onClick={() => setStatus(s)}
                    className={cn(
                      "flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-sm transition-all",
                      status === s ? "bg-card font-semibold text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {s ? t(`admin.ops.requests.status.${s}`) : t("admin.ops.common.all")}
                    <span className="rounded-full bg-background px-1.5 text-[11px]">
                      {s ? statusCounts[s] || 0 : total}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          }
        >
          <AdminErrorMessage error={error} />
          <DataGrid
            data={list}
            columns={columns}
            rowKey={(r) => r.publicId}
            isLoading={listLoading && !list.length}
            emptyMessage={t("admin.ops.requests.empty")}
            onRowClick={(r) => open(r.publicId)}
            mobileCard={(r) => (
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-semibold">{r.requestNumber}</span>
                  <OpsStatusBadge status={r.status} label={t(`admin.ops.requests.status.${r.status}`)} />
                </div>
                <p className="text-sm">{r.client.fullName} · {r.boat.name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatAdminDate(r.arrivalDate)} → {formatAdminDate(r.departureDate)}
                </p>
              </div>
            )}
          />
        </AdminSectionCard>
      </div>

      {marinaId && createOpen ? (
        <NewRequestDialog
          marinaId={marinaId}
          money={money}
          onClose={() => setCreateOpen(false)}
          onCreated={(publicId) => {
            setCreateOpen(false);
            open(publicId);
          }}
        />
      ) : null}
      {marinaId ? <RequestPanel marinaId={marinaId} open={Boolean(openId)} onClose={() => open(null)} money={money} /> : null}
    </AdminLayout>
  );
}

/* ─────────────────────────── Create dialog ─────────────────────────── */

const NEW_TABS = ["client", "details", "services", "utilities", "payment"] as const;

function NewRequestDialog({
  marinaId,
  money,
  onClose,
  onCreated,
}: {
  marinaId: number;
  money: (n: number) => string;
  onClose: () => void;
  onCreated: (publicId: string) => void;
}) {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const { saving, error } = useAppSelector((s) => s.berthRequests);
  const catalog = useAppSelector((s) => s.adminSlips.catalog);
  const [tab, setTab] = useState<(typeof NEW_TABS)[number]>("client");
  const [cv, setCv] = useState<ClientVesselValue>(emptyClientVessel);
  const [services, setServices] = useState<ServiceSelection>({});
  const [utilities, setUtilities] = useState<BerthUtility[]>(["electricity", "water"]);
  const [triedSubmit, setTriedSubmit] = useState(false);

  const formik = useFormik({
    initialValues: {
      arrivalDate: today(),
      departureDate: addDaysIso(today(), 3),
      departurePort: "",
      arrivalPort: "",
      channel: "phone" as BerthRequestChannel,
      status: "pending",
      berthPricePerDay: "",
      paymentStatus: "unpaid",
      paymentMethod: "",
      notes: "",
      internalNotes: "",
    },
    validationSchema: Yup.object({
      arrivalDate: Yup.string().required(t("admin.ops.errors.dateRequired")),
      departureDate: Yup.string()
        .required(t("admin.ops.errors.dateRequired"))
        .test("after", t("admin.ops.errors.departureAfterArrival"), function (value) {
          return !!value && value > (this.parent as { arrivalDate: string }).arrivalDate;
        }),
      berthPricePerDay: Yup.number().min(0).nullable(),
    }),
    onSubmit: async (values) => {
      setTriedSubmit(true);
      if (Object.keys(clientVesselErrors(cv)).length) {
        setTab("client");
        return;
      }
      const result = await dispatch(
        createBerthRequest({
          marinaId,
          ...clientVesselPayload(cv),
          arrivalDate: values.arrivalDate,
          departureDate: values.departureDate,
          departurePort: values.departurePort || undefined,
          arrivalPort: values.arrivalPort || undefined,
          channel: values.channel,
          status: values.status as "pending",
          utilities,
          services: Object.entries(services).map(([addonId, quantity]) => ({ addonId: Number(addonId), quantity })),
          berthPricePerDay: values.berthPricePerDay === "" ? null : Number(values.berthPricePerDay),
          paymentStatus: values.paymentStatus as "unpaid",
          paymentMethod: values.paymentMethod || undefined,
          notes: values.notes || undefined,
          internalNotes: values.internalNotes || undefined,
        }),
      );
      if (createBerthRequest.fulfilled.match(result)) {
        toast.success(t("admin.ops.requests.created", { number: result.payload.requestNumber }));
        onCreated(result.payload.publicId);
      }
    },
  });

  const nights = nightsBetween(formik.values.arrivalDate, formik.values.departureDate);
  const servicesTotal = Object.entries(services).reduce((sum, [id, qty]) => {
    const svc = catalog.find((c) => c.id === Number(id));
    if (!svc) return sum;
    return sum + serviceLineTotal(svc.chargeBasis || "fixed", svc.defaultUnitPriceUsd || 0, qty, nights);
  }, 0);
  const berthTotal = (Number(formik.values.berthPricePerDay) || 0) * nights;
  const cvErrors = triedSubmit ? clientVesselErrors(cv) : {};

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-4xl overflow-hidden p-0">
        <form onSubmit={formik.handleSubmit} className="flex max-h-[92vh] flex-col">
          <DialogHeader className="border-b border-border px-6 py-4">
            <DialogTitle>{t("admin.ops.requests.add")}</DialogTitle>
            <DialogDescription>{t("admin.ops.requests.addHint")}</DialogDescription>
          </DialogHeader>
          <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-[1fr_260px]">
            <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)} className="flex min-h-0 flex-col">
              <TabsList className="mx-6 mt-4 grid h-auto grid-cols-5">
                {NEW_TABS.map((key) => (
                  <TabsTrigger key={key} value={key} className="text-xs sm:text-sm">
                    {t(`admin.ops.requests.tabs.${key}`)}
                  </TabsTrigger>
                ))}
              </TabsList>
              <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
                <TabsContent value="client" className="mt-0">
                  <ClientVesselFields marinaId={marinaId} value={cv} onChange={setCv} errors={cvErrors} />
                </TabsContent>
                <TabsContent value="details" className="mt-0 space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <Label>{t("admin.ops.requests.arrival")} *</Label>
                      <Input type="date" {...formik.getFieldProps("arrivalDate")} />
                    </div>
                    <div>
                      <Label>{t("admin.ops.requests.departure")} *</Label>
                      <Input type="date" {...formik.getFieldProps("departureDate")} />
                      {formik.errors.departureDate ? <p className="mt-1 text-xs text-destructive">{formik.errors.departureDate}</p> : null}
                    </div>
                    <div>
                      <Label>{t("admin.ops.requests.departurePort")}</Label>
                      <Input {...formik.getFieldProps("departurePort")} />
                    </div>
                    <div>
                      <Label>{t("admin.ops.requests.arrivalPort")}</Label>
                      <Input {...formik.getFieldProps("arrivalPort")} />
                    </div>
                    <div>
                      <Label>{t("admin.ops.requests.channel")}</Label>
                      <Select value={formik.values.channel} onValueChange={(v) => formik.setFieldValue("channel", v)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {BERTH_REQUEST_CHANNELS.map((c) => (
                            <SelectItem key={c} value={c}>
                              {t(`admin.ops.requests.channels.${c}`)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>{t("admin.ops.requests.initialStatus")}</Label>
                      <Select value={formik.values.status} onValueChange={(v) => formik.setFieldValue("status", v)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {["pending", "waitlisted", "confirmed"].map((s) => (
                            <SelectItem key={s} value={s}>
                              {t(`admin.ops.requests.status.${s}`)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div>
                    <Label>{t("admin.ops.requests.specialNotes")}</Label>
                    <Textarea rows={3} {...formik.getFieldProps("notes")} />
                  </div>
                </TabsContent>
                <TabsContent value="services" className="mt-0">
                  <ServicesPicker marinaId={marinaId} value={services} onChange={setServices} money={money} nights={nights} />
                </TabsContent>
                <TabsContent value="utilities" className="mt-0">
                  <UtilitiesPicker value={utilities} onChange={setUtilities} />
                </TabsContent>
                <TabsContent value="payment" className="mt-0 space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <Label>{t("admin.ops.requests.berthRate")}</Label>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder={t("admin.ops.requests.marinaDefaultRate")}
                        {...formik.getFieldProps("berthPricePerDay")}
                      />
                    </div>
                    <div>
                      <Label>{t("admin.ops.requests.paymentStatus")}</Label>
                      <Select value={formik.values.paymentStatus} onValueChange={(v) => formik.setFieldValue("paymentStatus", v)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {["unpaid", "deposit", "paid"].map((s) => (
                            <SelectItem key={s} value={s}>
                              {t(`admin.ops.requests.payment.${s}`)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="sm:col-span-2">
                      <Label>{t("admin.ops.requests.paymentMethod")}</Label>
                      <Input {...formik.getFieldProps("paymentMethod")} placeholder={t("admin.ops.requests.paymentMethodHint")} />
                    </div>
                  </div>
                  <div>
                    <Label>{t("admin.ops.common.internalNotes")}</Label>
                    <Textarea rows={3} {...formik.getFieldProps("internalNotes")} />
                  </div>
                </TabsContent>
              </div>
            </Tabs>
            <aside className="hidden border-l border-border bg-muted/30 p-5 lg:block">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("admin.ops.requests.quote")}</p>
              <div className="mt-3 space-y-2 text-sm">
                <QuoteRow label={t("admin.ops.requests.berthNights", { count: nights })} value={money(berthTotal)} />
                <QuoteRow label={t("admin.ops.requests.servicesLabel")} value={money(servicesTotal)} />
                <div className="border-t border-border pt-2">
                  <QuoteRow label={t("admin.ops.common.total")} value={money(berthTotal + servicesTotal)} strong />
                </div>
              </div>
              {cv.clientLabel ? (
                <div className="mt-6 rounded-xl border border-border bg-card p-3 text-xs">
                  <p className="font-semibold text-foreground">{cv.clientLabel}</p>
                  <p className="text-muted-foreground">{cv.clientEmail}</p>
                </div>
              ) : null}
            </aside>
          </div>
          <div className="border-t border-border px-6 py-3">
            <AdminErrorMessage error={error} />
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold lg:hidden">{money(berthTotal + servicesTotal)}</span>
              <div className="ml-auto flex gap-2">
                <Button type="button" variant="outline" onClick={onClose}>
                  {t("admin.ops.common.cancel")}
                </Button>
                <Button type="submit" disabled={saving}>
                  {t("admin.ops.requests.create")}
                </Button>
              </div>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function QuoteRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={cn("flex items-center justify-between gap-2", strong && "text-base font-bold text-foreground")}>
      <span className={strong ? "" : "text-muted-foreground"}>{label}</span>
      <span>{value}</span>
    </div>
  );
}

const UTILITY_ICON: Record<BerthUtility, typeof Zap> = {
  electricity: Zap,
  water: Anchor,
  wifi: Globe,
  pump_out: Wrench,
};

function UtilitiesPicker({ value, onChange }: { value: BerthUtility[]; onChange: (v: BerthUtility[]) => void }) {
  const { t } = useAppLocale();
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {BERTH_UTILITIES.map((u) => {
        const Icon = UTILITY_ICON[u];
        const on = value.includes(u);
        return (
          <button
            key={u}
            type="button"
            onClick={() => onChange(on ? value.filter((x) => x !== u) : [...value, u])}
            className={cn(
              "flex items-center gap-3 rounded-xl border p-4 text-left transition-all",
              on ? "border-primary bg-primary/5 ring-2 ring-primary/15" : "border-border bg-card hover:border-primary/40",
            )}
          >
            <span className={cn("flex h-9 w-9 items-center justify-center rounded-lg", on ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
              <Icon className="h-4 w-4" />
            </span>
            <span className="text-sm font-medium">{t(`admin.ops.requests.utilities.${u}`)}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ─────────────────────────── Detail panel ─────────────────────────── */

function RequestPanel({
  marinaId,
  open,
  onClose,
  money,
}: {
  marinaId: number;
  open: boolean;
  onClose: () => void;
  money: (n: number) => string;
}) {
  const { t, formatAdminDate } = useAppLocale();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { detail: r, saving, error } = useAppSelector((s) => s.berthRequests);
  const [tab, setTab] = useState("overview");
  const [declineOpen, setDeclineOpen] = useState(false);

  useEffect(() => setTab("overview"), [r?.publicId]);

  const setStatus = async (status: string, declineReason?: string) => {
    if (!r) return;
    const res = await dispatch(updateBerthRequest({ marinaId, publicId: r.publicId, patch: { status: status as "pending", declineReason } }));
    if (updateBerthRequest.fulfilled.match(res)) toast.success(t(`admin.ops.requests.status.${status}`));
  };

  const convert = async () => {
    if (!r) return;
    const res = await dispatch(convertBerthRequest({ marinaId, publicId: r.publicId }));
    if (convertBerthRequest.fulfilled.match(res)) {
      toast.success(t("admin.ops.requests.bookingCreated", { count: res.payload.bookingIds.length }));
    } else {
      toast.error((res.payload as string) || t("admin.ops.requests.bookingFailed"));
    }
  };

  const closed = r ? ["declined", "expired"].includes(r.status) : true;

  return (
    <AdminSidePanel
      open={open}
      onOpenChange={(o) => !o && onClose()}
      width="wide"
      title={r ? `${t("admin.ops.requests.request")} ${r.requestNumber}` : t("admin.ops.common.loading")}
      description={r ? t("admin.ops.requests.requestedOn", { date: formatAdminDate(r.createdAt.slice(0, 10)) }) : undefined}
      badges={r ? <OpsStatusBadge status={r.status} label={t(`admin.ops.requests.status.${r.status}`)} pulse={r.status === "pending"} /> : null}
      footer={
        r ? (
          <div className="flex flex-wrap items-center justify-end gap-2">
            {!closed && r.status !== "waitlisted" && !r.bookingId ? (
              <Button variant="outline" size="sm" onClick={() => void setStatus("waitlisted")} disabled={saving}>
                {t("admin.ops.requests.actions.waitlist")}
              </Button>
            ) : null}
            {!closed && !r.bookingId ? (
              <Button variant="outline" size="sm" className="text-destructive" onClick={() => setDeclineOpen(true)} disabled={saving}>
                {t("admin.ops.requests.actions.decline")}
              </Button>
            ) : null}
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(`/admin/invoicing?new=request&id=${r.publicId}`)}
            >
              <Receipt className="mr-1 h-3.5 w-3.5" />
              {t("admin.ops.requests.actions.invoice")}
            </Button>
            {!closed ? (
              <Button size="sm" onClick={() => void convert()} disabled={saving || (r.assignments.length > 0 && r.assignments.every((a) => a.bookingId))}>
                <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                {t("admin.ops.requests.actions.createBooking")}
              </Button>
            ) : null}
          </div>
        ) : null
      }
    >
      <AdminErrorMessage error={error} />
      {r ? (
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="grid h-auto w-full grid-cols-5">
            {["overview", "services", "berth", "payment", "docs"].map((k) => (
              <TabsTrigger key={k} value={k} className="text-xs sm:text-sm">
                {t(`admin.ops.requests.detailTabs.${k}`)}
              </TabsTrigger>
            ))}
          </TabsList>
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
              <TabsContent value="overview" className="mt-4 space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-border bg-card p-4">
                    <p className="flex items-center gap-2 text-xs font-semibold uppercase text-muted-foreground">
                      <UserRound className="h-3.5 w-3.5" />
                      {t("admin.ops.common.client")}
                    </p>
                    <p className="mt-2 font-semibold">{r.client.fullName}</p>
                    <p className="text-sm text-muted-foreground">{r.client.email}</p>
                    {r.client.phone ? <p className="text-sm text-muted-foreground">{r.client.phone}</p> : null}
                    <Button variant="outline" size="sm" className="mt-3 w-full" onClick={() => navigate(`/admin/clients/${r.client.userId}`)}>
                      {t("admin.ops.requests.viewClient")}
                    </Button>
                  </div>
                  <div className="rounded-2xl border border-border bg-card p-4">
                    <p className="flex items-center gap-2 text-xs font-semibold uppercase text-muted-foreground">
                      <Anchor className="h-3.5 w-3.5" />
                      {t("admin.ops.common.vessel")}
                    </p>
                    <p className="mt-2 font-semibold">{r.boat.name}</p>
                    <p className="text-sm text-muted-foreground">{r.boat.boatTypeName || "—"}</p>
                    <dl className="mt-2 grid grid-cols-2 gap-1 text-xs">
                      <dt className="text-muted-foreground">{t("admin.ops.common.lengthM")}</dt>
                      <dd className="text-right">{r.boat.lengthMeters ?? "—"}</dd>
                      <dt className="text-muted-foreground">{t("admin.ops.common.beamM")}</dt>
                      <dd className="text-right">{r.boat.widthMeters ?? "—"}</dd>
                      <dt className="text-muted-foreground">{t("admin.ops.common.draftM")}</dt>
                      <dd className="text-right">{r.boat.draftMeters ?? "—"}</dd>
                    </dl>
                    <Button variant="ghost" size="sm" className="mt-2 w-full" onClick={() => navigate(`/admin/vessels/${r.boat.boatId}`)}>
                      {t("admin.ops.requests.viewVessel")}
                    </Button>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-border bg-card p-4">
                    <p className="text-xs font-semibold uppercase text-muted-foreground">{t("admin.ops.requests.stay")}</p>
                    <p className="mt-2 text-xs text-muted-foreground">{t("admin.ops.requests.arrival")}</p>
                    <p className="font-semibold text-primary">{formatAdminDate(r.arrivalDate)}</p>
                    <p className="mt-2 text-xs text-muted-foreground">{t("admin.ops.requests.departure")}</p>
                    <p className="font-semibold text-destructive">{formatAdminDate(r.departureDate)}</p>
                  </div>
                  <div className="rounded-2xl border border-border bg-card p-4 text-sm">
                    <p className="text-xs font-semibold uppercase text-muted-foreground">{t("admin.ops.requests.ports")}</p>
                    <p className="mt-2 text-xs text-muted-foreground">{t("admin.ops.requests.departurePort")}</p>
                    <p>{r.departurePort || t("admin.ops.common.notSpecified")}</p>
                    <p className="mt-2 text-xs text-muted-foreground">{t("admin.ops.requests.arrivalPort")}</p>
                    <p>{r.arrivalPort || t("admin.ops.common.notSpecified")}</p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {r.utilities.map((u) => (
                        <span key={u} className="rounded-md bg-secondary px-2 py-0.5 text-[11px] font-medium">
                          {t(`admin.ops.requests.utilities.${u}`)}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-border bg-card p-4">
                    <p className="text-xs font-semibold uppercase text-muted-foreground">{t("admin.ops.requests.assignment")}</p>
                    <Progress value={r.nights ? (r.assignedNights / r.nights) * 100 : 0} className="mt-3 h-2" />
                    <p className="mt-2 text-sm font-medium">
                      {t("admin.ops.requests.nightsAssigned", { assigned: r.assignedNights, total: r.nights })}
                    </p>
                    <p className="mt-3 text-xs text-muted-foreground">{t("admin.ops.requests.quote")}</p>
                    <p className="text-lg font-bold text-foreground">{money(r.quotedTotal)}</p>
                  </div>
                </div>
                {r.notes ? (
                  <AdminPanelSection title={t("admin.ops.requests.specialNotes")}>
                    <p className="whitespace-pre-line text-sm">{r.notes}</p>
                  </AdminPanelSection>
                ) : null}
                {r.declineReason ? (
                  <p className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{r.declineReason}</p>
                ) : null}
              </TabsContent>
              <TabsContent value="services" className="mt-4">
                <ServicesTab request={r} marinaId={marinaId} money={money} />
              </TabsContent>
              <TabsContent value="berth" className="mt-4">
                <BerthTab request={r} marinaId={marinaId} />
              </TabsContent>
              <TabsContent value="payment" className="mt-4">
                <PaymentTab request={r} marinaId={marinaId} money={money} />
              </TabsContent>
              <TabsContent value="docs" className="mt-4">
                <DocsTab request={r} marinaId={marinaId} />
              </TabsContent>
            </motion.div>
          </AnimatePresence>
        </Tabs>
      ) : null}

      <DeclineDialog
        open={declineOpen}
        onClose={() => setDeclineOpen(false)}
        onConfirm={async (reason) => {
          await setStatus("declined", reason);
          setDeclineOpen(false);
        }}
      />
    </AdminSidePanel>
  );
}

function DeclineDialog({ open, onClose, onConfirm }: { open: boolean; onClose: () => void; onConfirm: (reason: string) => Promise<void> }) {
  const { t } = useAppLocale();
  const formik = useFormik({
    initialValues: { reason: "" },
    validationSchema: Yup.object({ reason: Yup.string().trim().max(500) }),
    onSubmit: (v) => onConfirm(v.reason.trim()),
  });
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <form onSubmit={formik.handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{t("admin.ops.requests.declineTitle")}</DialogTitle>
            <DialogDescription>{t("admin.ops.requests.declineHint")}</DialogDescription>
          </DialogHeader>
          <Textarea rows={3} placeholder={t("admin.ops.common.reason")} {...formik.getFieldProps("reason")} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {t("admin.ops.common.cancel")}
            </Button>
            <Button type="submit" variant="destructive">
              {t("admin.ops.requests.actions.decline")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ServicesTab({ request: r, marinaId, money }: { request: BerthRequestDetail; marinaId: number; money: (n: number) => string }) {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const saving = useAppSelector((s) => s.berthRequests.saving);
  const initial = useMemo(() => Object.fromEntries(r.services.map((s) => [s.addonId, s.quantity])) as ServiceSelection, [r.services]);
  const [sel, setSel] = useState<ServiceSelection>(initial);
  useEffect(() => setSel(initial), [initial]);
  const dirty = JSON.stringify(sel) !== JSON.stringify(initial);
  return (
    <div className="space-y-4">
      <ServicesPicker marinaId={marinaId} value={sel} onChange={setSel} money={money} nights={r.nights} />
      {r.services.length ? (
        <div className="rounded-xl border border-border">
          {r.services.map((s) => (
            <div key={s.addonId} className="flex items-center justify-between border-b border-border px-4 py-2 text-sm last:border-0">
              <span>
                {s.name}
                <span className="ml-2 text-xs text-muted-foreground">
                  {money(s.unitPrice)} {t(`admin.ops.services.basisShort.${s.basis}`)} × {s.quantity}
                </span>
              </span>
              <span className="font-semibold">{money(s.total)}</span>
            </div>
          ))}
        </div>
      ) : null}
      <div className="flex justify-end">
        <Button
          size="sm"
          disabled={!dirty || saving}
          onClick={() =>
            void dispatch(
              updateBerthRequest({
                marinaId,
                publicId: r.publicId,
                patch: { services: Object.entries(sel).map(([addonId, quantity]) => ({ addonId: Number(addonId), quantity })) },
              }),
            ).then((res) => {
              if (updateBerthRequest.fulfilled.match(res)) toast.success(t("admin.ops.common.saved"));
            })
          }
        >
          {t("admin.ops.common.save")}
        </Button>
      </div>
    </div>
  );
}

type Segment = { slipId: number | null; slipNumber: string; fromDate: string; toDate: string; bookingId: number | null };

function BerthTab({ request: r, marinaId }: { request: BerthRequestDetail; marinaId: number }) {
  const { t, formatAdminDate } = useAppLocale();
  const dispatch = useAppDispatch();
  const saving = useAppSelector((s) => s.berthRequests.saving);
  const fromRequest = (): Segment[] =>
    r.assignments.length
      ? r.assignments.map((a) => ({ slipId: a.slipId, slipNumber: a.slipNumber, fromDate: a.fromDate, toDate: a.toDate, bookingId: a.bookingId }))
      : [{ slipId: null, slipNumber: "", fromDate: r.arrivalDate, toDate: r.departureDate, bookingId: null }];
  const [segments, setSegments] = useState<Segment[]>(fromRequest);
  const [picking, setPicking] = useState<number | null>(null);
  useEffect(() => setSegments(fromRequest()), [r.publicId, r.assignments]); // eslint-disable-line react-hooks/exhaustive-deps
  const locked = r.assignments.some((a) => a.bookingId);

  const split = (index: number) => {
    const seg = segments[index];
    const nights = nightsBetween(seg.fromDate, seg.toDate);
    if (nights < 2) return;
    const mid = addDaysIso(seg.fromDate, Math.floor(nights / 2));
    const next = [...segments];
    next.splice(index, 1, { ...seg, toDate: mid }, { slipId: null, slipNumber: "", fromDate: mid, toDate: seg.toDate, bookingId: null });
    setSegments(next);
  };

  const save = async () => {
    const valid = segments.filter((s) => s.slipId);
    const res = await dispatch(
      setBerthRequestAssignments({
        marinaId,
        publicId: r.publicId,
        segments: valid.map((s) => ({ slipId: s.slipId as number, fromDate: s.fromDate, toDate: s.toDate })),
      }),
    );
    if (setBerthRequestAssignments.fulfilled.match(res)) toast.success(t("admin.ops.common.saved"));
    else toast.error((res.payload as string) || t("admin.ops.requests.assignFailed"));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3 rounded-xl bg-primary/5 p-3 text-sm text-foreground">
        <Split className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <p>{t("admin.ops.requests.splitHint")}</p>
      </div>
      {segments.map((seg, i) => (
        <motion.div layout key={i} className="grid gap-2 rounded-2xl border border-border bg-card p-3 sm:grid-cols-[1fr_140px_140px_auto]">
          <Button
            type="button"
            variant={seg.slipId ? "secondary" : "outline"}
            className="justify-start"
            disabled={locked}
            onClick={() => setPicking(i)}
          >
            <Anchor className="mr-2 h-4 w-4 text-primary" />
            {seg.slipNumber || t("admin.ops.requests.pickBerth")}
          </Button>
          <Input
            type="date"
            value={seg.fromDate}
            min={r.arrivalDate}
            max={r.departureDate}
            disabled={locked}
            onChange={(e) => setSegments(segments.map((s, j) => (j === i ? { ...s, fromDate: e.target.value } : s)))}
          />
          <Input
            type="date"
            value={seg.toDate}
            min={r.arrivalDate}
            max={r.departureDate}
            disabled={locked}
            onChange={(e) => setSegments(segments.map((s, j) => (j === i ? { ...s, toDate: e.target.value } : s)))}
          />
          <div className="flex gap-1">
            {seg.bookingId ? (
              <OpsStatusBadge status="confirmed" label={`#${seg.bookingId}`} />
            ) : (
              <>
                <Button type="button" size="icon" variant="ghost" title={t("admin.ops.requests.split")} onClick={() => split(i)} disabled={locked}>
                  <Split className="h-4 w-4" />
                </Button>
                {segments.length > 1 ? (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="text-destructive"
                    disabled={locked}
                    onClick={() => setSegments(segments.filter((_, j) => j !== i))}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                ) : null}
              </>
            )}
          </div>
          <p className="text-xs text-muted-foreground sm:col-span-4">
            {formatAdminDate(seg.fromDate)} → {formatAdminDate(seg.toDate)} · {t("admin.ops.common.nightsCount", { count: nightsBetween(seg.fromDate, seg.toDate) })}
          </p>
        </motion.div>
      ))}
      {!locked ? (
        <div className="flex justify-end">
          <Button size="sm" onClick={() => void save()} disabled={saving || !segments.some((s) => s.slipId)}>
            {t("admin.ops.requests.saveBerths")}
          </Button>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">{t("admin.ops.requests.lockedHint")}</p>
      )}
      {picking != null ? (
        <BerthPickerDialog
          open
          onOpenChange={(o) => !o && setPicking(null)}
          marinaId={marinaId}
          from={segments[picking].fromDate}
          to={segments[picking].toDate}
          boat={{ lengthMeters: r.boat.lengthMeters, widthMeters: r.boat.widthMeters }}
          selectedSlipId={segments[picking].slipId}
          onPick={(b) => setSegments(segments.map((s, j) => (j === picking ? { ...s, slipId: b.slipId, slipNumber: b.slipNumber } : s)))}
        />
      ) : null}
    </div>
  );
}

function PaymentTab({ request: r, marinaId, money }: { request: BerthRequestDetail; marinaId: number; money: (n: number) => string }) {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const saving = useAppSelector((s) => s.berthRequests.saving);
  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      berthPricePerDay: r.berthPricePerDay != null ? String(r.berthPricePerDay) : "",
      paymentStatus: r.paymentStatus,
      paymentMethod: r.paymentMethod || "",
      internalNotes: r.internalNotes || "",
    },
    validationSchema: Yup.object({ berthPricePerDay: Yup.number().min(0).nullable() }),
    onSubmit: async (v) => {
      const res = await dispatch(
        updateBerthRequest({
          marinaId,
          publicId: r.publicId,
          patch: {
            berthPricePerDay: v.berthPricePerDay === "" ? null : Number(v.berthPricePerDay),
            paymentStatus: v.paymentStatus,
            paymentMethod: v.paymentMethod,
            internalNotes: v.internalNotes,
          },
        }),
      );
      if (updateBerthRequest.fulfilled.match(res)) toast.success(t("admin.ops.common.saved"));
    },
  });
  const berth = (r.berthPricePerDay || 0) * r.nights;
  const svc = r.services.reduce((a, s) => a + s.total, 0);
  return (
    <form onSubmit={formik.handleSubmit} className="space-y-4">
      <div className="rounded-2xl border border-border bg-muted/30 p-4 text-sm">
        <QuoteRow label={t("admin.ops.requests.berthNights", { count: r.nights })} value={money(berth)} />
        <QuoteRow label={t("admin.ops.requests.servicesLabel")} value={money(svc)} />
        <div className="mt-2 border-t border-border pt-2">
          <QuoteRow label={t("admin.ops.common.total")} value={money(r.quotedTotal)} strong />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label>{t("admin.ops.requests.berthRate")}</Label>
          <Input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder={t("admin.ops.requests.marinaDefaultRate")}
                        {...formik.getFieldProps("berthPricePerDay")}
                      />
        </div>
        <div>
          <Label>{t("admin.ops.requests.paymentStatus")}</Label>
          <Select value={formik.values.paymentStatus} onValueChange={(v) => formik.setFieldValue("paymentStatus", v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {["unpaid", "deposit", "paid"].map((s) => (
                <SelectItem key={s} value={s}>
                  {t(`admin.ops.requests.payment.${s}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="sm:col-span-2">
          <Label>{t("admin.ops.requests.paymentMethod")}</Label>
          <Input {...formik.getFieldProps("paymentMethod")} />
        </div>
        <div className="sm:col-span-2">
          <Label>{t("admin.ops.common.internalNotes")}</Label>
          <Textarea rows={3} {...formik.getFieldProps("internalNotes")} />
        </div>
      </div>
      <div className="flex justify-end">
        <Button type="submit" size="sm" disabled={saving || !formik.dirty}>
          <CreditCard className="mr-1 h-3.5 w-3.5" />
          {t("admin.ops.common.save")}
        </Button>
      </div>
    </form>
  );
}

function DocsTab({ request: r, marinaId }: { request: BerthRequestDetail; marinaId: number }) {
  const { t, formatAdminDateTime } = useAppLocale();
  const dispatch = useAppDispatch();
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-2xl border border-border bg-card p-4">
        <div className="flex items-center gap-3">
          <FileText className="h-5 w-5 text-primary" />
          <div>
            <p className="font-semibold">{t("admin.ops.requests.docsOverview")}</p>
            <p className="text-xs text-muted-foreground">
              {t("admin.ops.requests.docsCount", {
                approved: r.documents.filter((d) => d.status === "approved").length,
                total: r.documents.length,
              })}
            </p>
          </div>
        </div>
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="mr-1 h-3.5 w-3.5" />
          {t("admin.ops.requests.requestDocs")}
        </Button>
      </div>
      {r.documents.length ? (
        <div className="space-y-2">
          {r.documents.map((d) => (
            <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card p-3">
              <div>
                <p className="text-sm font-medium">{d.name}</p>
                <p className="text-xs text-muted-foreground">
                  {d.emailedAt ? `${t("admin.ops.requests.emailedAt")} ${formatAdminDateTime(d.emailedAt)}` : t("admin.ops.requests.notEmailed")}
                  {d.notifySms ? ` · ${t("admin.ops.requests.smsPending")}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Select
                  value={d.status}
                  onValueChange={(v) =>
                    void dispatch(updateBerthRequestDocument({ marinaId, publicId: r.publicId, docId: d.id, status: v as "received" }))
                  }
                >
                  <SelectTrigger className="h-8 w-36">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["requested", "received", "approved", "rejected"].map((s) => (
                      <SelectItem key={s} value={s}>
                        {t(`admin.ops.requests.docStatus.${s}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 text-destructive"
                  aria-label={t("admin.ops.common.delete")}
                  onClick={() => void dispatch(updateBerthRequestDocument({ marinaId, publicId: r.publicId, docId: d.id, remove: true }))}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <AdminEmptyState icon={<ClipboardList className="h-5 w-5" />} title={t("admin.ops.requests.noDocs")} description={t("admin.ops.requests.noDocsHint")} />
      )}
      {open ? <RequestDocsDialog request={r} marinaId={marinaId} onClose={() => setOpen(false)} /> : null}
    </div>
  );
}

function RequestDocsDialog({ request: r, marinaId, onClose }: { request: BerthRequestDetail; marinaId: number; onClose: () => void }) {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const saving = useAppSelector((s) => s.berthRequests.saving);
  const [draft, setDraft] = useState("");
  const formik = useFormik({
    initialValues: { names: [] as string[], message: "", notifyEmail: true, notifySms: false },
    validationSchema: Yup.object({
      names: Yup.array().of(Yup.string()).min(1, t("admin.ops.errors.addOneDocument")),
      message: Yup.string().max(5000),
    }),
    onSubmit: async (v) => {
      const res = await dispatch(requestBerthDocuments({ marinaId, publicId: r.publicId, ...v }));
      if (requestBerthDocuments.fulfilled.match(res)) {
        toast.success(res.payload.emailed ? t("admin.ops.requests.docsEmailed") : t("admin.ops.requests.docsSaved"));
        onClose();
      }
    },
  });
  const addName = () => {
    const name = draft.trim();
    if (!name || formik.values.names.includes(name)) return;
    void formik.setFieldValue("names", [...formik.values.names, name]);
    setDraft("");
  };
  const suggestions = ["Insurance certificate", "Vessel registration", "Passport / ID", "Crew list"];
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <form onSubmit={formik.handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              {t("admin.ops.requests.requestDocs")}
            </DialogTitle>
            <DialogDescription>{t("admin.ops.requests.requestDocsHint")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label>{t("admin.ops.requests.documents")}</Label>
            <div className="flex gap-2">
              <Input
                value={draft}
                placeholder={t("admin.ops.requests.docNamePlaceholder")}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addName();
                  }
                }}
              />
              <Button type="button" variant="outline" onClick={addName}>
                {t("admin.ops.common.add")}
              </Button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {formik.values.names.map((n) => (
                <span key={n} className="flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                  {n}
                  <button type="button" onClick={() => void formik.setFieldValue("names", formik.values.names.filter((x) => x !== n))}>
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              {suggestions
                .filter((s) => !formik.values.names.includes(s))
                .map((s) => (
                  <button
                    key={s}
                    type="button"
                    className="rounded-full border border-dashed border-border px-2.5 py-1 text-xs text-muted-foreground hover:border-primary hover:text-primary"
                    onClick={() => void formik.setFieldValue("names", [...formik.values.names, s])}
                  >
                    + {s}
                  </button>
                ))}
            </div>
            {formik.submitCount > 0 && formik.errors.names ? <p className="text-xs text-destructive">{String(formik.errors.names)}</p> : null}
          </div>
          <div>
            <Label>{t("admin.ops.requests.additionalMessage")}</Label>
            <Textarea rows={3} placeholder={t("admin.ops.requests.additionalMessageHint")} {...formik.getFieldProps("message")} />
          </div>
          <div className="space-y-2 border-t border-border pt-3">
            <p className="text-sm font-semibold">{t("admin.ops.requests.sendNotification")}</p>
            <div className="flex flex-wrap gap-6">
              <label className="flex items-center gap-2 text-sm">
                <Checkbox checked={formik.values.notifyEmail} onCheckedChange={(c) => void formik.setFieldValue("notifyEmail", c === true)} />
                <Mail className="h-4 w-4 text-muted-foreground" />
                {t("admin.ops.requests.emailNotification")}
              </label>
              <label className="flex items-center gap-2 text-sm">
                <Checkbox checked={formik.values.notifySms} onCheckedChange={(c) => void formik.setFieldValue("notifySms", c === true)} />
                <MessageCircle className="h-4 w-4 text-muted-foreground" />
                {t("admin.ops.requests.smsNotification")}
                <span className="rounded-full bg-muted px-2 text-[10px] text-muted-foreground">{t("admin.ops.common.comingSoon")}</span>
              </label>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {t("admin.ops.common.cancel")}
            </Button>
            <Button type="submit" disabled={saving || !formik.values.names.length}>
              <Send className="mr-1 h-4 w-4" />
              {formik.values.names.length ? t("admin.ops.requests.sendRequest") : t("admin.ops.requests.addDocsFirst")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

