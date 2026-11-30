import { useEffect, useMemo, useState } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarClock, Check, FileSignature, FilePlus2, Inbox, Mail, Save, Send, Ship } from "lucide-react";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import HostClientPicker from "@/components/admin/HostClientPicker";
import InvoiceLineEditor, {
  blankLine,
  itemsFromLines,
  linesFromItems,
  type EditableLine,
} from "@/components/admin/ops/InvoiceLineEditor";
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
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAppLocale } from "@/i18n/useAppLocale";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchHostBookings } from "@/store/slices/adminBookingsSlice";
import { fetchSlipAddons } from "@/store/slices/adminSlipsSlice";
import { fetchBerthRequests } from "@/store/slices/berthRequestsSlice";
import { fetchContracts } from "@/store/slices/contractsSlice";
import { createInvoice, fetchInvoicePrefill, type InvoiceAction } from "@/store/slices/invoicingSlice";
import { fetchHostClientPickerBoats } from "@/store/slices/adminClientsSlice";
import { INVOICE_DOC_TYPES, addDaysIso, computeInvoiceTotals, type InvoiceDocType } from "@shared/marinaOps";
import { toast } from "sonner";

type Source = "manual" | "booking" | "request" | "contract";
const STEPS = ["source", "client", "items", "review", "finalize"] as const;
const SOURCE_ICON: Record<Source, typeof Inbox> = {
  manual: FilePlus2,
  booking: Ship,
  request: Inbox,
  contract: FileSignature,
};

const today = () => new Date().toISOString().slice(0, 10);

export default function InvoiceWizardDialog({
  marinaId,
  currency,
  money,
  initialSource,
  onClose,
  onCreated,
}: {
  marinaId: number;
  currency: string;
  money: (n: number) => string;
  initialSource?: { source: Exclude<Source, "manual">; id: string } | null;
  onClose: () => void;
  onCreated: (publicId: string) => void;
}) {
  const { t, formatAdminDate } = useAppLocale();
  const dispatch = useAppDispatch();
  const [step, setStep] = useState(0);
  const [lines, setLines] = useState<EditableLine[]>([blankLine()]);
  const [prefillError, setPrefillError] = useState<string | null>(null);
  const bookings = useAppSelector((s) => s.adminBookings.bookings);
  const requests = useAppSelector((s) => s.berthRequests.list);
  const contracts = useAppSelector((s) => s.contracts.list);
  const boats = useAppSelector((s) => s.adminClients.picker.boats);
  const { saving, error } = useAppSelector((s) => s.invoicing);

  const formik = useFormik({
    initialValues: {
      docType: "invoice" as InvoiceDocType,
      source: (initialSource?.source || "manual") as Source,
      sourceId: initialSource?.id || "",
      userId: "" as number | "",
      clientLabel: "",
      clientEmail: "",
      boatId: "" as number | "",
      bookingId: null as number | null,
      requestPublicId: null as string | null,
      contractPublicId: null as string | null,
      issueDate: today(),
      dueDate: addDaysIso(today(), 15),
      scheduledSendOn: addDaysIso(today(), 1),
      notes: "",
      internalNotes: "",
      action: "issue" as InvoiceAction,
    },
    validationSchema: Yup.object({
      userId: Yup.number().typeError(t("admin.ops.errors.clientRequired")).required(t("admin.ops.errors.clientRequired")),
      dueDate: Yup.string().test("after", t("admin.ops.errors.dueAfterIssue"), function (v) {
        const { issueDate } = this.parent as { issueDate: string };
        return !v || !issueDate || v >= issueDate;
      }),
      scheduledSendOn: Yup.string().when("action", {
        is: "schedule",
        then: (s) => s.required(t("admin.ops.errors.dateRequired")).test("future", t("admin.ops.errors.scheduleFuture"), (v) => !!v && v >= today()),
      }),
    }),
    onSubmit: async (v) => {
      const items = itemsFromLines(lines);
      const result = await dispatch(
        createInvoice({
          marinaId,
          docType: v.docType,
          source: v.source,
          userId: Number(v.userId),
          boatId: v.boatId ? Number(v.boatId) : null,
          bookingId: v.bookingId,
          requestPublicId: v.requestPublicId,
          contractPublicId: v.contractPublicId,
          currencyCode: currency,
          issueDate: v.action === "draft" || v.action === "schedule" ? null : v.issueDate,
          dueDate: v.docType === "quote" ? null : v.dueDate || null,
          scheduledSendOn: v.action === "schedule" ? v.scheduledSendOn : null,
          items,
          notes: v.notes || undefined,
          internalNotes: v.internalNotes || undefined,
          action: v.action,
        }),
      );
      if (createInvoice.fulfilled.match(result)) {
        toast.success(
          result.payload.emailed
            ? t("admin.ops.invoicing.createdEmailed", { number: result.payload.invoice.docNumber })
            : t("admin.ops.invoicing.created"),
        );
        onCreated(result.payload.invoice.publicId);
      }
    },
  });
  const v = formik.values;

  useEffect(() => {
    void dispatch(fetchSlipAddons({ marinaId }));
    void dispatch(fetchHostBookings({ marinaId }));
    void dispatch(fetchBerthRequests({ marinaId }));
    void dispatch(fetchContracts({ marinaId }));
  }, [dispatch, marinaId]);

  useEffect(() => {
    if (v.userId) void dispatch(fetchHostClientPickerBoats(Number(v.userId)));
  }, [dispatch, v.userId]);

  const loadPrefill = async (source: Exclude<Source, "manual">, id: string) => {
    setPrefillError(null);
    const res = await dispatch(fetchInvoicePrefill({ marinaId, source, id }));
    if (!fetchInvoicePrefill.fulfilled.match(res)) {
      setPrefillError((res.payload as string) || t("admin.ops.invoicing.sourceFailed"));
      return false;
    }
    const p = res.payload;
    const label =
      source === "booking"
        ? bookings.find((b) => String(b.id) === id)
        : null;
    const req = source === "request" ? requests.find((r) => r.publicId === id) : null;
    const ctr = source === "contract" ? contracts.find((c) => c.publicId === id) : null;
    await formik.setValues({
      ...formik.values,
      source,
      sourceId: id,
      userId: p.userId ?? "",
      boatId: p.boatId ?? "",
      bookingId: p.bookingId,
      requestPublicId: p.requestPublicId,
      contractPublicId: p.contractPublicId,
      clientLabel: label?.guest_name || req?.client.fullName || ctr?.client.fullName || "",
      clientEmail: label?.guest_email || req?.client.email || ctr?.client.email || "",
    });
    setLines(p.items.length ? linesFromItems(p.items) : [blankLine()]);
    return true;
  };

  useEffect(() => {
    if (initialSource) void loadPrefill(initialSource.source, initialSource.id).then((ok) => ok && setStep(2));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totals = useMemo(() => computeInvoiceTotals(itemsFromLines(lines)), [lines]);
  const sourceOptions = useMemo(() => {
    if (v.source === "booking") {
      return bookings
        .filter((b) => b.marina_id === marinaId && b.status !== "cancelled")
        .slice(0, 200)
        .map((b) => ({
          id: String(b.id),
          label: `#${b.id} · ${b.guest_name} · ${b.boat_name || ""}`,
          sub: `${formatAdminDate(b.check_in_date)} → ${formatAdminDate(b.check_out_date)}`,
        }));
    }
    if (v.source === "request") {
      return requests.map((r) => ({
        id: r.publicId,
        label: `${r.requestNumber} · ${r.client.fullName} · ${r.boat.name}`,
        sub: `${formatAdminDate(r.arrivalDate)} → ${formatAdminDate(r.departureDate)}`,
      }));
    }
    if (v.source === "contract") {
      return contracts.map((c) => ({
        id: c.publicId,
        label: `${c.contractNumber} · ${c.client.fullName} · ${c.boat.name}`,
        sub: `${formatAdminDate(c.startDate)} → ${formatAdminDate(c.endDate)}`,
      }));
    }
    return [];
  }, [v.source, bookings, requests, contracts, marinaId, formatAdminDate]);

  const canContinue = () => {
    if (step === 0) return v.source === "manual" || Boolean(v.sourceId);
    if (step === 1) return Boolean(v.userId);
    if (step === 2) return itemsFromLines(lines).length > 0 && itemsFromLines(lines).every((i) => i.quantity !== 0);
    return true;
  };

  const next = async () => {
    if (step === 0 && v.source !== "manual") {
      const ok = await loadPrefill(v.source, v.sourceId);
      if (!ok) return;
    }
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-4xl overflow-hidden p-0">
        <form onSubmit={formik.handleSubmit} className="flex max-h-[92vh] flex-col">
          <DialogHeader className="border-b border-border px-6 py-4">
            <DialogTitle>{t("admin.ops.invoicing.wizard.title")}</DialogTitle>
            <DialogDescription>{t("admin.ops.invoicing.wizard.subtitle")}</DialogDescription>
          </DialogHeader>
          <ol className="flex items-center gap-1 overflow-x-auto border-b border-border bg-muted/30 px-6 py-3">
            {STEPS.map((key, i) => (
              <li key={key} className="flex shrink-0 items-center gap-2">
                <span
                  className={cn(
                    "flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold transition-colors",
                    i < step ? "bg-primary text-primary-foreground" : i === step ? "bg-primary/15 text-primary ring-2 ring-primary" : "bg-muted text-muted-foreground",
                  )}
                >
                  {i < step ? <Check className="h-3.5 w-3.5" /> : i + 1}
                </span>
                <span className={cn("text-xs", i === step ? "font-semibold text-foreground" : "text-muted-foreground")}>
                  {t(`admin.ops.invoicing.wizard.steps.${key}`)}
                </span>
                {i < STEPS.length - 1 ? <span className="mx-1 h-px w-6 bg-border" /> : null}
              </li>
            ))}
          </ol>

          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
            <AnimatePresence mode="wait">
              <motion.div key={step} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.18 }}>
                {step === 0 ? (
                  <div className="space-y-5">
                    <div className="max-w-sm">
                      <Label>{t("admin.ops.invoicing.docType")}</Label>
                      <Select value={v.docType} onValueChange={(x) => formik.setFieldValue("docType", x)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {INVOICE_DOC_TYPES.map((d) => (
                            <SelectItem key={d} value={d}>
                              {t(`admin.ops.invoicing.docTypes.${d}`)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      {(["manual", "booking", "request", "contract"] as Source[]).map((src) => {
                        const Icon = SOURCE_ICON[src];
                        return (
                          <button
                            key={src}
                            type="button"
                            onClick={() => void formik.setValues({ ...v, source: src, sourceId: "" })}
                            className={cn(
                              "rounded-2xl border p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-md",
                              v.source === src ? "border-primary bg-primary/5 ring-2 ring-primary/20" : "border-border bg-card",
                            )}
                          >
                            <Icon className="h-5 w-5 text-primary" />
                            <p className="mt-3 font-semibold text-foreground">{t(`admin.ops.invoicing.sources.${src}.title`)}</p>
                            <p className="mt-1 text-xs text-muted-foreground">{t(`admin.ops.invoicing.sources.${src}.hint`)}</p>
                          </button>
                        );
                      })}
                    </div>
                    {v.source !== "manual" ? (
                      <div>
                        <Label>{t(`admin.ops.invoicing.sources.${v.source}.pick`)}</Label>
                        <Select value={v.sourceId || undefined} onValueChange={(x) => formik.setFieldValue("sourceId", x)}>
                          <SelectTrigger>
                            <SelectValue placeholder={t("admin.ops.common.select")} />
                          </SelectTrigger>
                          <SelectContent className="max-h-72">
                            {sourceOptions.map((o) => (
                              <SelectItem key={o.id} value={o.id}>
                                {o.label} — {o.sub}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {prefillError ? <p className="mt-1 text-xs text-destructive">{prefillError}</p> : null}
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {step === 1 ? (
                  <div className="space-y-4">
                    <HostClientPicker
                      marinaId={String(marinaId)}
                      selectedUserId={v.userId}
                      selectedLabel={v.clientLabel}
                      selectedEmail={v.clientEmail}
                      onSelect={(c) =>
                        void formik.setValues({ ...v, userId: c.id, clientLabel: c.full_name, clientEmail: c.email, boatId: "" })
                      }
                    />
                    {v.userId ? (
                      <div>
                        <Label>{t("admin.ops.common.vessel")}</Label>
                        <Select
                          value={v.boatId ? String(v.boatId) : "none"}
                          onValueChange={(x) => formik.setFieldValue("boatId", x === "none" ? "" : Number(x))}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">{t("admin.ops.invoicing.noVessel")}</SelectItem>
                            {boats.map((b) => (
                              <SelectItem key={b.id} value={String(b.id)}>
                                {b.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {step === 2 ? <InvoiceLineEditor lines={lines} onChange={setLines} money={money} /> : null}

                {step === 3 ? (
                  <div className="grid gap-4 lg:grid-cols-2">
                    <div className="space-y-3">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <Label>{t("admin.ops.invoicing.issueDate")}</Label>
                          <Input type="date" {...formik.getFieldProps("issueDate")} />
                        </div>
                        {v.docType !== "quote" ? (
                          <div>
                            <Label>{t("admin.ops.invoicing.dueDate")}</Label>
                            <Input type="date" {...formik.getFieldProps("dueDate")} />
                            {formik.errors.dueDate ? <p className="mt-1 text-xs text-destructive">{formik.errors.dueDate}</p> : null}
                          </div>
                        ) : null}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {[0, 7, 15, 30].map((d) => (
                          <Button key={d} type="button" size="sm" variant="ghost" onClick={() => formik.setFieldValue("dueDate", addDaysIso(v.issueDate || today(), d))}>
                            {d === 0 ? t("admin.ops.invoicing.dueOnReceipt") : t("admin.ops.invoicing.netDays", { days: d })}
                          </Button>
                        ))}
                      </div>
                      <div>
                        <Label>{t("admin.ops.invoicing.notesPrinted")}</Label>
                        <Textarea rows={3} {...formik.getFieldProps("notes")} />
                      </div>
                      <div>
                        <Label>{t("admin.ops.common.internalNotes")}</Label>
                        <Textarea rows={2} {...formik.getFieldProps("internalNotes")} />
                      </div>
                    </div>
                    <div className="rounded-2xl border border-border bg-muted/30 p-5">
                      <p className="text-xs font-semibold uppercase text-muted-foreground">{t(`admin.ops.invoicing.docTypes.${v.docType}`)}</p>
                      <p className="mt-1 font-semibold">{v.clientLabel || "—"}</p>
                      <p className="text-xs text-muted-foreground">{v.clientEmail}</p>
                      <div className="mt-4 space-y-1 text-sm">
                        {itemsFromLines(lines).map((it, i) => (
                          <div key={i} className="flex justify-between gap-2">
                            <span className="truncate text-muted-foreground">{it.description}</span>
                            <span>{money(totals.items[i]?.lineTotal ?? 0)}</span>
                          </div>
                        ))}
                      </div>
                      <div className="mt-3 flex justify-between border-t border-border pt-3 text-lg font-bold">
                        <span>{t("admin.ops.common.total")}</span>
                        <span>{money(totals.total)}</span>
                      </div>
                    </div>
                  </div>
                ) : null}

                {step === 4 ? (
                  <div className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      {(
                        [
                          ["draft", Save],
                          ["issue", Check],
                          ["send", Mail],
                          ["schedule", CalendarClock],
                        ] as const
                      ).map(([action, Icon]) => (
                        <button
                          key={action}
                          type="button"
                          onClick={() => formik.setFieldValue("action", action)}
                          className={cn(
                            "flex items-start gap-3 rounded-2xl border p-4 text-left transition-all",
                            v.action === action ? "border-primary bg-primary/5 ring-2 ring-primary/20" : "border-border bg-card hover:border-primary/40",
                          )}
                        >
                          <Icon className="mt-0.5 h-5 w-5 text-primary" />
                          <span>
                            <span className="block font-semibold">{t(`admin.ops.invoicing.actions.${action}.title`)}</span>
                            <span className="block text-xs text-muted-foreground">{t(`admin.ops.invoicing.actions.${action}.hint`)}</span>
                          </span>
                        </button>
                      ))}
                    </div>
                    {v.action === "schedule" ? (
                      <div className="max-w-xs">
                        <Label>{t("admin.ops.invoicing.sendOn")}</Label>
                        <Input type="date" min={today()} {...formik.getFieldProps("scheduledSendOn")} />
                        {formik.errors.scheduledSendOn ? <p className="mt-1 text-xs text-destructive">{formik.errors.scheduledSendOn}</p> : null}
                      </div>
                    ) : null}
                    {v.action === "send" && !v.clientEmail ? (
                      <p className="text-xs text-muted-foreground">{t("admin.ops.invoicing.sendUsesClientEmail")}</p>
                    ) : null}
                  </div>
                ) : null}
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="border-t border-border px-6 py-3">
            <AdminErrorMessage error={error} />
            <div className="flex items-center justify-between gap-2">
              <Button type="button" variant="outline" onClick={() => (step === 0 ? onClose() : setStep(step - 1))}>
                {step === 0 ? t("admin.ops.common.cancel") : t("admin.ops.common.back")}
              </Button>
              <div className="flex items-center gap-3">
                {step >= 2 ? <span className="text-sm font-semibold">{money(totals.total)}</span> : null}
                {step < STEPS.length - 1 ? (
                  <Button type="button" onClick={() => void next()} disabled={!canContinue()}>
                    {t("admin.ops.common.continue")}
                  </Button>
                ) : (
                  <Button type="submit" disabled={saving}>
                    {v.action === "send" ? <Send className="mr-1 h-4 w-4" /> : null}
                    {t(`admin.ops.invoicing.actions.${v.action}.cta`)}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
