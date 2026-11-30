import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import { AnimatePresence, motion } from "framer-motion";
import {
  Anchor,
  ArrowLeft,
  BellRing,
  CalendarRange,
  Check,
  Copy,
  FileSignature,
  History,
  Mail,
  MailCheck,
  Phone,
  Plane,
  Plus,
  Receipt,
  Save,
  Trash2,
  UserRound,
} from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import AdminSectionCard from "@/components/admin/AdminSectionCard";
import { AdminEmptyState } from "@/components/admin/AdminSidePanel";
import MetaHelmet from "@/components/MetaHelmet";
import OpsStatusBadge from "@/components/admin/ops/OpsStatusBadge";
import BerthPickerDialog from "@/components/admin/ops/BerthPickerDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useOpsMarina } from "@/hooks/useOpsMarina";
import { useAppLocale } from "@/i18n/useAppLocale";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  addContractTemporaryExit,
  clearContractDetail,
  deleteContract,
  duplicateContract,
  emailContractClient,
  fetchContractDetail,
  saveContractReminder,
  updateContract,
} from "@/store/slices/contractsSlice";
import { deleteBerthAbsence } from "@/store/slices/berthPlannerSlice";
import { fetchStaff } from "@/store/slices/staffSlice";
import {
  CONTRACT_BILLING_CYCLES,
  CONTRACT_STATUSES,
  CONTRACT_TYPES,
  addDaysIso,
  contractInstallments,
  nightsBetween,
  type ContractDetail as ContractDetailT,
} from "@shared/marinaOps";
import { toast } from "sonner";

const TABS = ["contract", "berth", "billing", "exits", "reminders", "audit"] as const;

export default function AdminContractDetail() {
  const { publicId } = useParams();
  const { t, formatAdminDate } = useAppLocale();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { marinaId, money } = useOpsMarina();
  const { detail: c, detailLoading, saving, error } = useAppSelector((s) => s.contracts);
  const staff = useAppSelector((s) => s.staff.staff);
  const [tab, setTab] = useState<(typeof TABS)[number]>("contract");
  const [emailOpen, setEmailOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    if (marinaId && publicId) void dispatch(fetchContractDetail({ marinaId, publicId }));
    return () => {
      dispatch(clearContractDetail());
    };
  }, [dispatch, marinaId, publicId]);
  useEffect(() => {
    if (marinaId && !staff.length) void dispatch(fetchStaff({ marinaId }));
  }, [dispatch, marinaId, staff.length]);

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      status: c?.status || "draft",
      contractType: c?.contractType || "annual",
      startDate: c?.startDate || "",
      endDate: c?.endDate || "",
      priceTotal: c ? String(c.priceTotal) : "",
      billingCycle: c?.billingCycle || "one_time",
      language: c?.language || "en",
      policyNote: c?.policyNote || "",
      contractDate: c?.contractDate || "",
      signedByHostId: c?.signedByHostId ? String(c.signedByHostId) : "",
      contractNotes: c?.contractNotes || "",
      internalNotes: c?.internalNotes || "",
    },
    validationSchema: Yup.object({
      endDate: Yup.string().test("after", t("admin.ops.errors.endAfterStart"), function (v) {
        return !!v && v > (this.parent as { startDate: string }).startDate;
      }),
      priceTotal: Yup.number().typeError(t("admin.ops.errors.amountInvalid")).min(0),
    }),
    onSubmit: async (v) => {
      if (!c || !marinaId) return;
      const res = await dispatch(
        updateContract({
          marinaId,
          publicId: c.publicId,
          patch: {
            ...v,
            priceTotal: Number(v.priceTotal) || 0,
            signedByHostId: v.signedByHostId ? Number(v.signedByHostId) : null,
            status: v.status,
          },
        }),
      );
      if (updateContract.fulfilled.match(res)) {
        if (res.payload.bookingError) toast.warning(t("admin.ops.contracts.bookingWarning", { error: res.payload.bookingError }));
        else toast.success(t("admin.ops.common.saved"));
      }
    },
  });

  const paidPct = c && c.billing.invoiced > 0 ? Math.min(100, Math.round((c.billing.paid / c.billing.invoiced) * 100)) : 0;
  const emails = c?.events.filter((e) => e.eventType === "email_sent") || [];

  return (
    <AdminLayout>
      <MetaHelmet title={c?.contractNumber || t("admin.ops.contracts.title")} />
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Button asChild variant="ghost" size="icon" aria-label={t("admin.ops.common.back")}>
              <Link to="/admin/contracts">
                <ArrowLeft className="h-5 w-5" />
              </Link>
            </Button>
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md">
              <FileSignature className="h-6 w-6" />
            </span>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                {c ? `${t("admin.ops.contracts.contract")} ${c.contractNumber}` : detailLoading ? t("admin.ops.common.loading") : "—"}
              </h1>
              {c ? (
                <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  <OpsStatusBadge status={c.status} label={t(`admin.ops.contracts.status.${c.status}`)} pulse={c.status === "active"} />
                  <span>{t(`admin.ops.contracts.types.${c.contractType}`)}</span>
                  {c.slipNumber ? (
                    <span className="flex items-center gap-1">
                      <Anchor className="h-3.5 w-3.5" />
                      {c.slipNumber}
                    </span>
                  ) : null}
                  {c.bookingId ? <span>· {t("admin.ops.contracts.bookingRef", { id: c.bookingId })}</span> : null}
                </div>
              ) : null}
            </div>
          </div>
          {c ? (
            <Button variant="outline" onClick={() => setEmailOpen(true)}>
              <Mail className="mr-1.5 h-4 w-4" />
              {t("admin.ops.contracts.emailClient")}
            </Button>
          ) : null}
        </div>
        <AdminErrorMessage error={error} />

        {c && marinaId ? (
          <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
            <div className="min-w-0 space-y-4">
              <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
                <TabsList className="flex h-auto w-full justify-start gap-1 overflow-x-auto bg-muted/60 p-1">
                  {TABS.map((k) => (
                    <TabsTrigger key={k} value={k} className="shrink-0">
                      {t(`admin.ops.contracts.tabs.${k}`)}
                      {k === "reminders" && c.dueReminders ? (
                        <span className="ml-1.5 rounded-full bg-destructive px-1.5 text-[10px] text-destructive-foreground">{c.dueReminders}</span>
                      ) : null}
                    </TabsTrigger>
                  ))}
                </TabsList>
                <AnimatePresence mode="wait">
                  <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
                    <TabsContent value="contract" className="mt-4">
                      <form onSubmit={formik.handleSubmit}>
                        <AdminSectionCard title={t("admin.ops.contracts.details")} icon={FileSignature}>
                          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            <div>
                              <Label>{t("admin.ops.common.status")}</Label>
                              <Select value={formik.values.status} onValueChange={(v) => formik.setFieldValue("status", v)}>
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {CONTRACT_STATUSES.map((s) => (
                                    <SelectItem key={s} value={s}>
                                      {t(`admin.ops.contracts.status.${s}`)}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div>
                              <Label>{t("admin.ops.contracts.signedBy")}</Label>
                              <Select value={formik.values.signedByHostId || undefined} onValueChange={(v) => formik.setFieldValue("signedByHostId", v)}>
                                <SelectTrigger>
                                  <SelectValue placeholder={t("admin.ops.common.select")} />
                                </SelectTrigger>
                                <SelectContent>
                                  {staff.map((s) => (
                                    <SelectItem key={s.hostId} value={String(s.hostId)}>
                                      {s.fullName}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div>
                              <Label>{t("admin.ops.contracts.contractDate")}</Label>
                              <Input type="date" {...formik.getFieldProps("contractDate")} />
                            </div>
                            <div>
                              <Label>{t("admin.ops.contracts.type")}</Label>
                              <Select value={formik.values.contractType} onValueChange={(v) => formik.setFieldValue("contractType", v)}>
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {CONTRACT_TYPES.map((x) => (
                                    <SelectItem key={x} value={x}>
                                      {t(`admin.ops.contracts.types.${x}`)}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div>
                              <Label>{t("admin.ops.contracts.language")}</Label>
                              <Select value={formik.values.language} onValueChange={(v) => formik.setFieldValue("language", v)}>
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="en">English</SelectItem>
                                  <SelectItem value="es">Español</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div>
                              <Label>{t("admin.ops.contracts.policyNote")}</Label>
                              <Input {...formik.getFieldProps("policyNote")} />
                            </div>
                            <div>
                              <Label>{t("admin.ops.contracts.start")}</Label>
                              <Input type="date" disabled={Boolean(c.bookingId)} {...formik.getFieldProps("startDate")} />
                            </div>
                            <div>
                              <Label>{t("admin.ops.contracts.end")}</Label>
                              <Input type="date" disabled={Boolean(c.bookingId)} {...formik.getFieldProps("endDate")} />
                              {formik.errors.endDate ? <p className="mt-1 text-xs text-destructive">{formik.errors.endDate}</p> : null}
                            </div>
                            <div>
                              <Label>{t("admin.ops.contracts.price")}</Label>
                              <Input type="number" min="0" step="0.01" {...formik.getFieldProps("priceTotal")} />
                            </div>
                            <div>
                              <Label>{t("admin.ops.contracts.billingCycle")}</Label>
                              <Select value={formik.values.billingCycle} onValueChange={(v) => formik.setFieldValue("billingCycle", v)}>
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {CONTRACT_BILLING_CYCLES.map((b) => (
                                    <SelectItem key={b} value={b}>
                                      {t(`admin.ops.contracts.cycles.${b}`)}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          </div>
                          {c.bookingId ? <p className="mt-2 text-xs text-muted-foreground">{t("admin.ops.contracts.datesLocked")}</p> : null}
                          <div className="mt-4 grid gap-3 lg:grid-cols-2">
                            <div>
                              <Label>{t("admin.ops.contracts.contractNotes")}</Label>
                              <Textarea rows={6} placeholder={t("admin.ops.contracts.contractNotesHint")} {...formik.getFieldProps("contractNotes")} />
                            </div>
                            <div>
                              <Label>{t("admin.ops.common.internalNotes")}</Label>
                              <Textarea rows={6} placeholder={t("admin.ops.contracts.internalNotesHint")} {...formik.getFieldProps("internalNotes")} />
                            </div>
                          </div>
                        </AdminSectionCard>
                      </form>
                    </TabsContent>
                    <TabsContent value="berth" className="mt-4">
                      <BerthTab contract={c} marinaId={marinaId} />
                    </TabsContent>
                    <TabsContent value="billing" className="mt-4">
                      <AdminSectionCard
                        title={t("admin.ops.contracts.tabs.billing")}
                        icon={Receipt}
                        toolbar={
                          <Button size="sm" onClick={() => navigate(`/admin/invoicing?new=contract&id=${c.publicId}`)}>
                            <Plus className="mr-1 h-3.5 w-3.5" />
                            {t("admin.ops.contracts.createInvoice")}
                          </Button>
                        }
                      >
                        <div className="grid gap-3 sm:grid-cols-4">
                          {[
                            [t("admin.ops.contracts.price"), money(c.priceTotal)],
                            [t("admin.ops.contracts.installments"), `${contractInstallments(c.startDate, c.endDate, c.billingCycle)} × ${money(c.priceTotal / contractInstallments(c.startDate, c.endDate, c.billingCycle))}`],
                            [t("admin.ops.contracts.invoiced"), money(c.billing.invoiced)],
                            [t("admin.ops.invoicing.balance"), money(c.billing.balance)],
                          ].map(([label, value]) => (
                            <div key={label} className="rounded-xl border border-border bg-muted/30 p-3">
                              <p className="text-xs text-muted-foreground">{label}</p>
                              <p className="mt-1 font-bold">{value}</p>
                            </div>
                          ))}
                        </div>
                        <Button asChild variant="link" className="mt-2 px-0">
                          <Link to="/admin/invoicing">{t("admin.ops.contracts.viewInvoices", { count: c.billing.invoiceCount })}</Link>
                        </Button>
                      </AdminSectionCard>
                    </TabsContent>
                    <TabsContent value="exits" className="mt-4">
                      <ExitsTab contract={c} marinaId={marinaId} />
                    </TabsContent>
                    <TabsContent value="reminders" className="mt-4">
                      <RemindersTab contract={c} marinaId={marinaId} />
                    </TabsContent>
                    <TabsContent value="audit" className="mt-4">
                      <AdminSectionCard title={t("admin.ops.contracts.tabs.audit")} icon={History}>
                        <ol className="relative space-y-3 border-l border-border pl-5">
                          {c.events.map((e) => (
                            <li key={e.id} className="relative">
                              <span className="absolute -left-[26px] top-1 h-2.5 w-2.5 rounded-full bg-primary" />
                              <p className="text-sm font-medium">
                                {t(`admin.ops.contracts.events.${e.eventType}`, { defaultValue: e.eventType })}
                                {e.eventType === "status_changed" && e.payload ? (
                                  <span className="ml-1 text-muted-foreground">
                                    {t(`admin.ops.contracts.status.${String(e.payload.from)}`)} → {t(`admin.ops.contracts.status.${String(e.payload.to)}`)}
                                  </span>
                                ) : null}
                              </p>
                              {e.eventType === "updated" && e.payload ? (
                                <p className="text-xs text-muted-foreground">{Object.keys(e.payload).map((k) => t(`admin.ops.contracts.fields.${k}`, { defaultValue: k })).join(", ")}</p>
                              ) : null}
                              <p className="text-xs text-muted-foreground">
                                {e.hostName || t("admin.ops.contracts.system")} · {new Date(e.createdAt).toLocaleString()}
                              </p>
                            </li>
                          ))}
                        </ol>
                      </AdminSectionCard>
                    </TabsContent>
                  </motion.div>
                </AnimatePresence>
              </Tabs>
              <div className="sticky bottom-3 z-10 flex flex-wrap justify-center gap-2 rounded-2xl border border-border bg-card/95 p-3 shadow-lg backdrop-blur">
                <Button onClick={() => void formik.submitForm()} disabled={saving || !formik.dirty}>
                  <Save className="mr-1.5 h-4 w-4" />
                  {t("admin.ops.common.save")}
                </Button>
                <Button
                  variant="outline"
                  disabled={saving}
                  onClick={() =>
                    void dispatch(duplicateContract({ marinaId, publicId: c.publicId })).then((r) => {
                      if (duplicateContract.fulfilled.match(r)) {
                        toast.success(t("admin.ops.contracts.copied", { number: r.payload.contractNumber }));
                        navigate(`/admin/contracts/${r.payload.publicId}`);
                      }
                    })
                  }
                >
                  <Copy className="mr-1.5 h-4 w-4" />
                  {t("admin.ops.contracts.copyRenewal")}
                </Button>
                <Button variant="outline" className="text-destructive" onClick={() => setDeleteOpen(true)} disabled={!["draft", "cancelled"].includes(c.status)}>
                  <Trash2 className="mr-1.5 h-4 w-4" />
                  {t("admin.ops.common.delete")}
                </Button>
              </div>
            </div>

            <aside className="space-y-4">
              <div className="rounded-2xl border border-border bg-card p-4">
                <p className="flex items-center gap-2 text-xs font-semibold uppercase text-muted-foreground">
                  <UserRound className="h-3.5 w-3.5" />
                  {t("admin.ops.common.client")}
                </p>
                <Link to={`/admin/clients/${c.client.userId}`} className="mt-2 block font-semibold hover:text-primary">
                  {c.client.fullName}
                </Link>
                <p className="text-sm text-muted-foreground">{c.client.email}</p>
                {c.client.phone ? (
                  <p className="mt-1 flex items-center gap-1 text-sm">
                    <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                    {c.client.phone}
                  </p>
                ) : null}
                <Link to={`/admin/vessels/${c.boat.boatId}`} className="mt-3 flex items-center gap-2 rounded-xl bg-muted/50 p-2 text-sm hover:bg-muted">
                  <Anchor className="h-4 w-4 text-primary" />
                  {c.boat.name}
                  <span className="ml-auto text-xs text-muted-foreground">{c.boat.lengthMeters ?? "?"} m</span>
                </Link>
              </div>
              <div className="rounded-2xl border border-border bg-card p-4">
                <p className="text-xs font-semibold uppercase text-muted-foreground">{t("admin.ops.contracts.atAGlance")}</p>
                <div className="mt-3 flex items-center gap-4">
                  <div
                    className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full"
                    style={{ background: `conic-gradient(hsl(var(--primary)) ${paidPct * 3.6}deg, hsl(var(--muted)) 0deg)` }}
                  >
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-card text-sm font-bold">{paidPct}%</span>
                  </div>
                  <dl className="flex-1 space-y-1 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-muted-foreground">{t("admin.ops.contracts.invoiced")}</dt>
                      <dd>{money(c.billing.invoiced)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-muted-foreground">{t("admin.ops.invoicing.paid")}</dt>
                      <dd className="text-primary">{money(c.billing.paid)}</dd>
                    </div>
                    <div className="flex justify-between font-semibold">
                      <dt>{t("admin.ops.invoicing.balance")}</dt>
                      <dd>{money(c.billing.balance)}</dd>
                    </div>
                  </dl>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-3 text-sm">
                  <div>
                    <p className="text-xs text-muted-foreground">{t("admin.ops.contracts.entry")}</p>
                    <p className="font-medium">{formatAdminDate(c.startDate)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">{t("admin.ops.contracts.exit")}</p>
                    <p className="font-medium">{formatAdminDate(c.endDate)}</p>
                  </div>
                </div>
              </div>
              <div className="rounded-2xl border border-border bg-card p-4">
                <p className="flex items-center gap-2 text-xs font-semibold uppercase text-muted-foreground">
                  <MailCheck className="h-3.5 w-3.5" />
                  {t("admin.ops.contracts.emailActivity")}
                </p>
                {emails.length ? (
                  <ul className="mt-2 space-y-2 text-sm">
                    {emails.slice(0, 5).map((e) => (
                      <li key={e.id}>
                        <p className="truncate font-medium">{String(e.payload?.subject || "")}</p>
                        <p className="text-xs text-muted-foreground">{new Date(e.createdAt).toLocaleString()}</p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-sm text-muted-foreground">{t("admin.ops.contracts.noEmails")}</p>
                )}
              </div>
            </aside>
          </div>
        ) : null}
      </div>

      {c && marinaId && emailOpen ? <EmailDialog contract={c} marinaId={marinaId} onClose={() => setEmailOpen(false)} /> : null}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("admin.ops.contracts.deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("admin.ops.contracts.deleteHint")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("admin.ops.common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                c &&
                marinaId &&
                void dispatch(deleteContract({ marinaId, publicId: c.publicId })).then((r) => {
                  if (deleteContract.fulfilled.match(r)) navigate("/admin/contracts");
                })
              }
            >
              {t("admin.ops.common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}

function BerthTab({ contract: c, marinaId }: { contract: ContractDetailT; marinaId: number }) {
  const { t, formatAdminDate } = useAppLocale();
  const dispatch = useAppDispatch();
  const [open, setOpen] = useState(false);
  const nights = nightsBetween(c.startDate, c.endDate);
  return (
    <AdminSectionCard title={t("admin.ops.contracts.tabs.berth")} icon={Anchor}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex h-28 w-20 shrink-0 flex-col items-center justify-center rounded-xl border-2 border-primary/40 bg-gradient-to-b from-primary/10 to-primary/5">
          <Anchor className="h-5 w-5 text-primary" />
          <span className="mt-1 text-lg font-bold text-primary">{c.slipNumber || "—"}</span>
        </div>
        <div className="flex-1 space-y-1 text-sm">
          <p className="flex items-center gap-2">
            <CalendarRange className="h-4 w-4 text-muted-foreground" />
            {formatAdminDate(c.startDate)} → {formatAdminDate(c.endDate)} · {t("admin.ops.common.nightsCount", { count: nights })}
          </p>
          <p className="text-muted-foreground">
            {c.bookingId ? t("admin.ops.contracts.reservedBy", { id: c.bookingId }) : t("admin.ops.contracts.notReserved")}
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
              {c.slipNumber ? t("admin.ops.contracts.changeBerth") : t("admin.ops.contracts.pickBerth")}
            </Button>
            {!c.bookingId && c.slipId && ["draft", "booked", "active"].includes(c.status) ? (
              <Button
                size="sm"
                onClick={() =>
                  void dispatch(updateContract({ marinaId, publicId: c.publicId, patch: { status: "booked" } })).then((r) => {
                    if (updateContract.fulfilled.match(r)) {
                      if (r.payload.bookingError) toast.error(r.payload.bookingError);
                      else toast.success(t("admin.ops.contracts.reserved"));
                    }
                  })
                }
              >
                <Check className="mr-1 h-3.5 w-3.5" />
                {t("admin.ops.contracts.reserveBerth")}
              </Button>
            ) : null}
          </div>
        </div>
      </div>
      {open ? (
        <BerthPickerDialog
          open
          onOpenChange={setOpen}
          marinaId={marinaId}
          from={c.startDate}
          to={c.endDate}
          boat={{ lengthMeters: c.boat.lengthMeters, widthMeters: c.boat.widthMeters }}
          selectedSlipId={c.slipId}
          onPick={(b) =>
            void dispatch(updateContract({ marinaId, publicId: c.publicId, patch: { slipId: b.slipId } })).then((r) => {
              if (updateContract.fulfilled.match(r)) toast.success(t("admin.ops.contracts.berthChanged", { berth: b.slipNumber }));
              else toast.error(r.payload as string);
            })
          }
        />
      ) : null}
    </AdminSectionCard>
  );
}

function ExitsTab({ contract: c, marinaId }: { contract: ContractDetailT; marinaId: number }) {
  const { t, formatAdminDate } = useAppLocale();
  const dispatch = useAppDispatch();
  const saving = useAppSelector((s) => s.contracts.saving);
  const today = new Date().toISOString().slice(0, 10);
  const start = c.startDate > today ? c.startDate : today;
  const formik = useFormik({
    initialValues: { fromDate: start, toDate: addDaysIso(start, 7), reason: "", allowSublet: true },
    validationSchema: Yup.object({
      toDate: Yup.string().test("after", t("admin.ops.errors.endAfterStart"), function (v) {
        return !!v && v > (this.parent as { fromDate: string }).fromDate;
      }),
    }),
    onSubmit: async (v, { resetForm }) => {
      const res = await dispatch(addContractTemporaryExit({ marinaId, publicId: c.publicId, ...v }));
      if (addContractTemporaryExit.fulfilled.match(res)) {
        toast.success(t("admin.ops.contracts.exitSaved"));
        resetForm();
      } else toast.error(res.payload as string);
    },
  });
  return (
    <AdminSectionCard title={t("admin.ops.contracts.tabs.exits")} icon={Plane} description={t("admin.ops.contracts.exitsHint")}>
      {c.bookingId ? (
        <form onSubmit={formik.handleSubmit} className="grid gap-2 rounded-xl border border-dashed border-border p-3 sm:grid-cols-[1fr_1fr_1.5fr_auto]">
          <div>
            <Label className="text-xs">{t("admin.ops.common.from")}</Label>
            <Input type="date" min={c.startDate} max={c.endDate} {...formik.getFieldProps("fromDate")} />
          </div>
          <div>
            <Label className="text-xs">{t("admin.ops.planner.returnDay")}</Label>
            <Input type="date" min={c.startDate} max={c.endDate} {...formik.getFieldProps("toDate")} />
            {formik.errors.toDate ? <p className="mt-1 text-xs text-destructive">{formik.errors.toDate}</p> : null}
          </div>
          <div>
            <Label className="text-xs">{t("admin.ops.common.reason")}</Label>
            <Input {...formik.getFieldProps("reason")} />
            <label className="mt-2 flex items-center gap-2 text-xs">
              <Switch checked={formik.values.allowSublet} onCheckedChange={(v) => formik.setFieldValue("allowSublet", v)} />
              {t("admin.ops.planner.allowSublet")}
            </label>
          </div>
          <Button type="submit" className="self-start sm:mt-5" disabled={saving}>
            <Plus className="mr-1 h-3.5 w-3.5" />
            {t("admin.ops.common.add")}
          </Button>
        </form>
      ) : (
        <p className="text-sm text-muted-foreground">{t("admin.ops.contracts.exitsNeedBooking")}</p>
      )}
      <div className="mt-4 space-y-2">
        {c.temporaryExits.length ? (
          c.temporaryExits.map((a) => (
            <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card p-3">
              <div>
                <p className="text-sm font-medium">
                  {formatAdminDate(a.fromDate)} → {formatAdminDate(a.toDate)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {a.reason || "—"} · {a.allowSublet ? t("admin.ops.contracts.subletOn", { count: a.sublets.length }) : t("admin.ops.contracts.subletOff")}
                </p>
              </div>
              <div className="flex gap-1">
                <Button asChild size="sm" variant="ghost">
                  <Link to="/admin/berth-planner">{t("admin.ops.contracts.openPlanner")}</Link>
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 text-destructive"
                  aria-label={t("admin.ops.common.delete")}
                  onClick={() =>
                    void dispatch(deleteBerthAbsence({ marinaId, absenceId: a.id })).then((r) => {
                      if (deleteBerthAbsence.fulfilled.match(r)) void dispatch(fetchContractDetail({ marinaId, publicId: c.publicId }));
                      else toast.error(r.payload as string);
                    })
                  }
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))
        ) : (
          <AdminEmptyState icon={<Plane className="h-5 w-5" />} title={t("admin.ops.contracts.noExits")} description={t("admin.ops.contracts.noExitsHint")} />
        )}
      </div>
    </AdminSectionCard>
  );
}

function RemindersTab({ contract: c, marinaId }: { contract: ContractDetailT; marinaId: number }) {
  const { t, formatAdminDate } = useAppLocale();
  const dispatch = useAppDispatch();
  const saving = useAppSelector((s) => s.contracts.saving);
  const today = new Date().toISOString().slice(0, 10);
  const formik = useFormik({
    initialValues: { remindOn: addDaysIso(c.endDate, -30) > today ? addDaysIso(c.endDate, -30) : today, message: "" },
    validationSchema: Yup.object({
      remindOn: Yup.string().required(t("admin.ops.errors.dateRequired")),
      message: Yup.string().trim().required(t("admin.ops.errors.messageRequired")).max(500),
    }),
    onSubmit: async (v, { resetForm }) => {
      const res = await dispatch(saveContractReminder({ marinaId, publicId: c.publicId, ...v }));
      if (saveContractReminder.fulfilled.match(res)) resetForm();
    },
  });
  return (
    <AdminSectionCard title={t("admin.ops.contracts.tabs.reminders")} icon={BellRing}>
      <form onSubmit={formik.handleSubmit} className="grid gap-2 sm:grid-cols-[160px_1fr_auto]">
        <Input type="date" {...formik.getFieldProps("remindOn")} />
        <div>
          <Input placeholder={t("admin.ops.contracts.reminderPlaceholder")} {...formik.getFieldProps("message")} />
          {formik.submitCount > 0 && formik.errors.message ? <p className="mt-1 text-xs text-destructive">{formik.errors.message}</p> : null}
        </div>
        <Button type="submit" disabled={saving}>
          <Plus className="mr-1 h-3.5 w-3.5" />
          {t("admin.ops.common.add")}
        </Button>
      </form>
      <div className="mt-2 flex flex-wrap gap-1">
        {[
          [t("admin.ops.contracts.quick.renewal"), addDaysIso(c.endDate, -30)],
          [t("admin.ops.contracts.quick.insurance"), addDaysIso(c.startDate, 335)],
        ].map(([label, date]) => (
          <button
            key={label}
            type="button"
            className="rounded-full border border-dashed border-border px-2.5 py-1 text-xs text-muted-foreground hover:border-primary hover:text-primary"
            onClick={() => void formik.setValues({ remindOn: date < today ? today : date, message: label })}
          >
            + {label}
          </button>
        ))}
      </div>
      <ul className="mt-4 space-y-2">
        {c.reminders.map((r) => {
          const due = !r.isDone && r.remindOn <= today;
          return (
            <li
              key={r.id}
              className={cn(
                "flex items-center gap-3 rounded-xl border p-3 transition-colors",
                due ? "border-destructive/40 bg-destructive/5" : "border-border bg-card",
                r.isDone && "opacity-60",
              )}
            >
              <button
                type="button"
                aria-label={t("admin.ops.contracts.markDone")}
                onClick={() => void dispatch(saveContractReminder({ marinaId, publicId: c.publicId, reminderId: r.id, isDone: !r.isDone }))}
                className={cn(
                  "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border",
                  r.isDone ? "border-primary bg-primary text-primary-foreground" : "border-border",
                )}
              >
                {r.isDone ? <Check className="h-3.5 w-3.5" /> : null}
              </button>
              <div className="min-w-0 flex-1">
                <p className={cn("text-sm", r.isDone && "line-through")}>{r.message}</p>
                <p className={cn("text-xs", due ? "font-semibold text-destructive" : "text-muted-foreground")}>{formatAdminDate(r.remindOn)}</p>
              </div>
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8"
                aria-label={t("admin.ops.common.delete")}
                onClick={() => void dispatch(saveContractReminder({ marinaId, publicId: c.publicId, reminderId: r.id, remove: true }))}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </li>
          );
        })}
      </ul>
    </AdminSectionCard>
  );
}

function EmailDialog({ contract: c, marinaId, onClose }: { contract: ContractDetailT; marinaId: number; onClose: () => void }) {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const saving = useAppSelector((s) => s.contracts.saving);
  const formik = useFormik({
    initialValues: { subject: t("admin.ops.contracts.emailSubject", { number: c.contractNumber }), message: "" },
    validationSchema: Yup.object({
      subject: Yup.string().trim().required(t("admin.ops.errors.subjectRequired")).max(200),
      message: Yup.string().trim().required(t("admin.ops.errors.messageRequired")),
    }),
    onSubmit: async (v) => {
      const res = await dispatch(emailContractClient({ marinaId, publicId: c.publicId, ...v }));
      if (emailContractClient.fulfilled.match(res)) {
        toast.success(t("admin.ops.contracts.emailSent"));
        onClose();
      } else toast.error(res.payload as string);
    },
  });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <form onSubmit={formik.handleSubmit} className="space-y-3">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-primary" />
              {t("admin.ops.contracts.emailClient")}
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">{c.client.email}</p>
          <div>
            <Label>{t("admin.ops.contracts.subject")}</Label>
            <Input {...formik.getFieldProps("subject")} />
          </div>
          <div>
            <Label>{t("admin.ops.contracts.message")}</Label>
            <Textarea rows={6} {...formik.getFieldProps("message")} />
            {formik.submitCount > 0 && formik.errors.message ? <p className="mt-1 text-xs text-destructive">{formik.errors.message}</p> : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {t("admin.ops.common.cancel")}
            </Button>
            <Button type="submit" disabled={saving}>
              {t("admin.ops.contracts.send")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
