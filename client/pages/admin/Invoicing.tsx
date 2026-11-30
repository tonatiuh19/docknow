import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import {
  AlertTriangle,
  Banknote,
  CalendarClock,
  CheckCircle2,
  FilePen,
  FileText,
  Mail,
  Plus,
  Printer,
  Receipt,
  Search,
  Trash2,
  Wallet,
  XCircle,
} from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminSectionCard from "@/components/admin/AdminSectionCard";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import AdminSidePanel, { AdminPanelSection } from "@/components/admin/AdminSidePanel";
import MetaHelmet from "@/components/MetaHelmet";
import OpsKpiCard from "@/components/admin/ops/OpsKpiCard";
import OpsStatusBadge from "@/components/admin/ops/OpsStatusBadge";
import InvoiceWizardDialog from "@/components/admin/ops/InvoiceWizardDialog";
import InvoiceLineEditor, {
  itemsFromLines,
  linesFromItems,
  type EditableLine,
} from "@/components/admin/ops/InvoiceLineEditor";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  addInvoicePayment,
  batchCollectInvoices,
  clearInvoiceDetail,
  createInvoice,
  deleteInvoice,
  fetchInvoiceDetail,
  fetchInvoices,
  updateInvoice,
} from "@/store/slices/invoicingSlice";
import {
  INVOICE_DOC_TYPES,
  INVOICE_PAYMENT_METHODS,
  type InvoiceDetail,
  type InvoicePaymentMethod,
  type InvoiceSummary,
} from "@shared/marinaOps";
import { toast } from "sonner";

const STATUS_FILTERS = ["", "draft", "scheduled", "sent", "partially_paid", "overdue", "paid", "accepted", "void"];

export default function AdminInvoicing() {
  const { t, formatAdminDate } = useAppLocale();
  const dispatch = useAppDispatch();
  const [params, setParams] = useSearchParams();
  const { marinaId, money, currency } = useOpsMarina();
  const { list, summary, listLoading, error } = useAppSelector((s) => s.invoicing);
  const [status, setStatus] = useState("");
  const [docType, setDocType] = useState("");
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [batchOpen, setBatchOpen] = useState(false);
  const openId = params.get("open");
  const newSource = params.get("new");
  const newId = params.get("id");
  const [wizardOpen, setWizardOpen] = useState(Boolean(newSource && newId));

  const reload = () => {
    if (marinaId) void dispatch(fetchInvoices({ marinaId, status: status || undefined, docType: docType || undefined, q: q.trim() || undefined }));
  };

  useEffect(() => {
    const handle = window.setTimeout(reload, 250);
    return () => window.clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, marinaId, status, docType, q]);

  useEffect(() => {
    if (marinaId && openId) void dispatch(fetchInvoiceDetail({ marinaId, publicId: openId }));
  }, [dispatch, marinaId, openId]);

  const setOpen = (publicId: string | null) => {
    const next = new URLSearchParams(params);
    next.delete("new");
    next.delete("id");
    if (publicId) next.set("open", publicId);
    else next.delete("open");
    setParams(next, { replace: true });
    if (!publicId) dispatch(clearInvoiceDetail());
  };

  const collectable = useMemo(
    () => list.filter((i) => (i.status === "sent" || i.status === "partially_paid") && i.balance > 0),
    [list],
  );
  const selectedRows = collectable.filter((i) => selected.includes(i.publicId));

  const columns: DataGridColumn<InvoiceSummary>[] = [
    {
      key: "select",
      label: "",
      shrink: true,
      render: (i) =>
        collectable.some((c) => c.publicId === i.publicId) ? (
          <span onClick={(e) => e.stopPropagation()}>
            <Checkbox
              checked={selected.includes(i.publicId)}
              aria-label={t("admin.ops.invoicing.select")}
              onCheckedChange={(c) =>
                setSelected((prev) => (c ? [...prev, i.publicId] : prev.filter((x) => x !== i.publicId)))
              }
            />
          </span>
        ) : null,
    },
    {
      key: "number",
      label: t("admin.ops.invoicing.number"),
      render: (i) => (
        <div>
          <p className="font-mono text-sm font-semibold">{i.docNumber || t("admin.ops.invoicing.draftNumber")}</p>
          <span className="mt-0.5 inline-block rounded-md bg-secondary px-1.5 text-[10px] font-semibold uppercase">
            {t(`admin.ops.invoicing.docTypes.${i.docType}`)}
          </span>
        </div>
      ),
    },
    {
      key: "client",
      label: t("admin.ops.common.client"),
      render: (i) => (
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{i.client.fullName}</p>
          <p className="truncate text-xs text-muted-foreground">{i.boatName || i.client.email}</p>
        </div>
      ),
    },
    {
      key: "date",
      label: t("admin.ops.invoicing.issueDate"),
      render: (i) => (
        <div className="text-sm">
          <p>{i.issueDate ? formatAdminDate(i.issueDate) : i.scheduledSendOn ? `⏱ ${formatAdminDate(i.scheduledSendOn)}` : "—"}</p>
          {i.dueDate ? (
            <p className={i.overdue ? "text-xs font-semibold text-destructive" : "text-xs text-muted-foreground"}>
              {t("admin.ops.invoicing.dueShort")} {formatAdminDate(i.dueDate)}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: "total",
      label: t("admin.ops.common.total"),
      render: (i) => (
        <div className="flex flex-col items-start gap-1">
          <span className="font-semibold">{money(i.total, i.currencyCode)}</span>
          <OpsStatusBadge
            status={i.overdue ? "overdue" : i.status}
            label={i.overdue ? t("admin.ops.invoicing.status.overdue") : t(`admin.ops.invoicing.status.${i.status}`)}
          />
        </div>
      ),
    },
  ];

  return (
    <AdminLayout>
      <MetaHelmet title={t("admin.ops.invoicing.title")} />
      <div className="space-y-6">
        <AdminPageHeader
          icon={Receipt}
          title={t("admin.ops.invoicing.title")}
          description={t("admin.ops.invoicing.subtitle")}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => setStatus("scheduled")}>
                <CalendarClock className="mr-1.5 h-4 w-4" />
                {t("admin.ops.invoicing.scheduled")}
              </Button>
              <Button variant="outline" onClick={() => setBatchOpen(true)} disabled={!collectable.length}>
                <Wallet className="mr-1.5 h-4 w-4" />
                {t("admin.ops.invoicing.batch.title")}
              </Button>
              <Button onClick={() => setWizardOpen(true)} disabled={!marinaId}>
                <Plus className="mr-1.5 h-4 w-4" />
                {t("admin.ops.invoicing.create")}
              </Button>
            </div>
          }
        />

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <OpsKpiCard icon={Banknote} label={t("admin.ops.invoicing.kpi.revenue")} value={money(summary?.revenuePaid)} hint={t("admin.ops.invoicing.kpi.revenueHint")} tone="primary" index={0} />
          <OpsKpiCard icon={Wallet} label={t("admin.ops.invoicing.kpi.outstanding")} value={money(summary?.outstanding)} hint={t("admin.ops.invoicing.kpi.outstandingHint")} index={1} onClick={() => setStatus("sent")} active={status === "sent"} />
          <OpsKpiCard
            icon={AlertTriangle}
            label={t("admin.ops.invoicing.kpi.overdue")}
            value={summary?.overdueCount ?? 0}
            hint={t("admin.ops.invoicing.kpi.overdueHint")}
            tone={summary?.overdueCount ? "danger" : "default"}
            index={2}
            onClick={() => setStatus("overdue")}
            active={status === "overdue"}
          />
          <OpsKpiCard icon={FilePen} label={t("admin.ops.invoicing.kpi.drafts")} value={summary?.draftCount ?? 0} hint={t("admin.ops.invoicing.kpi.draftsHint", { count: summary?.scheduledCount ?? 0 })} index={3} onClick={() => setStatus("draft")} active={status === "draft"} />
        </div>

        <AdminSectionCard
          toolbar={
            <div className="flex w-full flex-col gap-3 lg:flex-row lg:items-center">
              <div className="relative w-full lg:max-w-xs">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input className="pl-9" placeholder={t("admin.ops.invoicing.search")} value={q} onChange={(e) => setQ(e.target.value)} />
              </div>
              <Select value={status || "all"} onValueChange={(v) => setStatus(v === "all" ? "" : v)}>
                <SelectTrigger className="lg:w-44">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_FILTERS.map((s) => (
                    <SelectItem key={s || "all"} value={s || "all"}>
                      {s ? t(`admin.ops.invoicing.status.${s}`) : t("admin.ops.invoicing.allStatuses")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={docType || "all"} onValueChange={(v) => setDocType(v === "all" ? "" : v)}>
                <SelectTrigger className="lg:w-44">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("admin.ops.invoicing.allTypes")}</SelectItem>
                  {INVOICE_DOC_TYPES.map((d) => (
                    <SelectItem key={d} value={d}>
                      {t(`admin.ops.invoicing.docTypes.${d}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectedRows.length ? (
                <Button className="lg:ml-auto" onClick={() => setBatchOpen(true)}>
                  <Wallet className="mr-1.5 h-4 w-4" />
                  {t("admin.ops.invoicing.batch.collectSelected", { count: selectedRows.length })}
                </Button>
              ) : null}
            </div>
          }
        >
          <AdminErrorMessage error={error} />
          <DataGrid
            data={list}
            columns={columns}
            rowKey={(i) => i.publicId}
            isLoading={listLoading && !list.length}
            emptyMessage={t("admin.ops.invoicing.empty")}
            onRowClick={(i) => setOpen(i.publicId)}
            mobileCard={(i) => (
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-mono text-sm font-semibold">{i.docNumber || t("admin.ops.invoicing.draftNumber")}</p>
                  <p className="truncate text-xs text-muted-foreground">{i.client.fullName}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">{money(i.total, i.currencyCode)}</p>
                  <OpsStatusBadge status={i.overdue ? "overdue" : i.status} label={t(`admin.ops.invoicing.status.${i.overdue ? "overdue" : i.status}`)} />
                </div>
              </div>
            )}
          />
        </AdminSectionCard>
      </div>

      {marinaId && wizardOpen ? (
        <InvoiceWizardDialog
          marinaId={marinaId}
          currency={currency}
          money={money}
          initialSource={
            newSource && newId && ["booking", "request", "contract"].includes(newSource)
              ? { source: newSource as "booking", id: newId }
              : null
          }
          onClose={() => {
            setWizardOpen(false);
            setOpen(openId);
          }}
          onCreated={(publicId) => {
            setWizardOpen(false);
            reload();
            setOpen(publicId);
          }}
        />
      ) : null}

      {marinaId ? (
        <BatchDialog
          open={batchOpen}
          marinaId={marinaId}
          rows={selectedRows.length ? selectedRows : collectable}
          money={money}
          onClose={() => setBatchOpen(false)}
          onDone={() => {
            setBatchOpen(false);
            setSelected([]);
            reload();
          }}
        />
      ) : null}

      {marinaId ? (
        <InvoicePanel marinaId={marinaId} open={Boolean(openId)} onClose={() => setOpen(null)} money={money} onChanged={reload} onOpen={setOpen} />
      ) : null}
    </AdminLayout>
  );
}

function BatchDialog({
  open,
  marinaId,
  rows,
  money,
  onClose,
  onDone,
}: {
  open: boolean;
  marinaId: number;
  rows: InvoiceSummary[];
  money: (n: number, c?: string) => string;
  onClose: () => void;
  onDone: () => void;
}) {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const saving = useAppSelector((s) => s.invoicing.saving);
  const total = rows.reduce((a, r) => a + r.balance, 0);
  const formik = useFormik({
    initialValues: { method: "transfer" as InvoicePaymentMethod, paidOn: new Date().toISOString().slice(0, 10), reference: "" },
    validationSchema: Yup.object({ paidOn: Yup.string().required(t("admin.ops.errors.dateRequired")) }),
    onSubmit: async (v) => {
      const res = await dispatch(batchCollectInvoices({ marinaId, publicIds: rows.map((r) => r.publicId), ...v }));
      if (batchCollectInvoices.fulfilled.match(res)) {
        toast.success(t("admin.ops.invoicing.batch.done", { count: res.payload.paidCount, amount: money(res.payload.totalCollected) }));
        onDone();
      }
    },
  });
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <form onSubmit={formik.handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wallet className="h-5 w-5 text-primary" />
              {t("admin.ops.invoicing.batch.title")}
            </DialogTitle>
            <DialogDescription>{t("admin.ops.invoicing.batch.hint")}</DialogDescription>
          </DialogHeader>
          <div className="max-h-56 space-y-1 overflow-y-auto rounded-xl border border-border p-2">
            {rows.map((r) => (
              <div key={r.publicId} className="flex justify-between rounded-lg px-2 py-1.5 text-sm hover:bg-muted/50">
                <span>
                  <span className="font-mono font-semibold">{r.docNumber}</span>
                  <span className="ml-2 text-muted-foreground">{r.client.fullName}</span>
                </span>
                <span className="font-medium">{money(r.balance, r.currencyCode)}</span>
              </div>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <Label>{t("admin.ops.invoicing.payment.method")}</Label>
              <Select value={formik.values.method} onValueChange={(v) => formik.setFieldValue("method", v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {INVOICE_PAYMENT_METHODS.map((m) => (
                    <SelectItem key={m} value={m}>
                      {t(`admin.ops.invoicing.payment.methods.${m}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>{t("admin.ops.invoicing.payment.date")}</Label>
              <Input type="date" {...formik.getFieldProps("paidOn")} />
            </div>
            <div>
              <Label>{t("admin.ops.invoicing.payment.reference")}</Label>
              <Input {...formik.getFieldProps("reference")} />
            </div>
          </div>
          <DialogFooter className="items-center sm:justify-between">
            <span className="text-sm font-semibold">{t("admin.ops.invoicing.batch.total", { amount: money(total) })}</span>
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={onClose}>
                {t("admin.ops.common.cancel")}
              </Button>
              <Button type="submit" disabled={saving || !rows.length}>
                {t("admin.ops.invoicing.batch.confirm", { count: rows.length })}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function InvoicePanel({
  marinaId,
  open,
  onClose,
  money,
  onChanged,
  onOpen,
}: {
  marinaId: number;
  open: boolean;
  onClose: () => void;
  money: (n: number, c?: string) => string;
  onChanged: () => void;
  onOpen: (publicId: string) => void;
}) {
  const { t, formatAdminDate } = useAppLocale();
  const dispatch = useAppDispatch();
  const { detail: inv, saving, error } = useAppSelector((s) => s.invoicing);
  const [lines, setLines] = useState<EditableLine[]>([]);
  useEffect(() => {
    if (inv) setLines(linesFromItems(inv.items));
  }, [inv]);
  const editable = inv ? inv.status === "draft" || inv.status === "scheduled" : false;
  const cur = inv?.currencyCode;
  const m = (n: number) => money(n, cur);

  const act = async (action: "issue" | "send" | "accept" | "void" | "unschedule") => {
    if (!inv) return;
    const res = await dispatch(updateInvoice({ marinaId, publicId: inv.publicId, action }));
    if (updateInvoice.fulfilled.match(res)) {
      toast.success(t(`admin.ops.invoicing.done.${action}`));
      onChanged();
    }
  };

  const convertQuote = async (target: "invoice" | "proforma") => {
    if (!inv) return;
    const res = await dispatch(
      createInvoice({
        marinaId,
        docType: target,
        source: inv.contractPublicId ? "contract" : inv.requestPublicId ? "request" : inv.bookingId ? "booking" : "manual",
        userId: inv.client.userId,
        boatId: inv.boatId,
        bookingId: inv.bookingId,
        requestPublicId: inv.requestPublicId,
        contractPublicId: inv.contractPublicId,
        currencyCode: inv.currencyCode,
        items: inv.items,
        notes: inv.notes || undefined,
        action: "draft",
      }),
    );
    if (createInvoice.fulfilled.match(res)) {
      toast.success(t("admin.ops.invoicing.converted"));
      onChanged();
      onOpen(res.payload.invoice.publicId);
    }
  };

  return (
    <AdminSidePanel
      open={open}
      onOpenChange={(o) => !o && onClose()}
      width="wide"
      title={inv ? `${t(`admin.ops.invoicing.docTypes.${inv.docType}`)} ${inv.docNumber || t("admin.ops.invoicing.draftNumber")}` : t("admin.ops.common.loading")}
      description={inv ? `${inv.client.fullName}${inv.boatName ? ` · ${inv.boatName}` : ""}` : undefined}
      badges={
        inv ? (
          <OpsStatusBadge
            status={inv.overdue ? "overdue" : inv.status}
            label={t(`admin.ops.invoicing.status.${inv.overdue ? "overdue" : inv.status}`)}
          />
        ) : null
      }
      footer={
        inv ? (
          <div className="flex flex-wrap justify-end gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to={`/admin/invoicing/${inv.publicId}/print`} target="_blank">
                <Printer className="mr-1 h-3.5 w-3.5" />
                {t("admin.ops.invoicing.print")}
              </Link>
            </Button>
            {editable ? (
              <Button
                variant="outline"
                size="sm"
                className="text-destructive"
                onClick={() =>
                  void dispatch(deleteInvoice({ marinaId, publicId: inv.publicId })).then((r) => {
                    if (deleteInvoice.fulfilled.match(r)) {
                      onChanged();
                      onClose();
                    }
                  })
                }
              >
                <Trash2 className="mr-1 h-3.5 w-3.5" />
                {t("admin.ops.common.delete")}
              </Button>
            ) : null}
            {inv.status === "scheduled" ? (
              <Button variant="outline" size="sm" onClick={() => void act("unschedule")}>
                {t("admin.ops.invoicing.unschedule")}
              </Button>
            ) : null}
            {!editable && inv.status !== "void" && inv.status !== "paid" ? (
              <Button variant="outline" size="sm" className="text-destructive" onClick={() => void act("void")} disabled={saving}>
                <XCircle className="mr-1 h-3.5 w-3.5" />
                {t("admin.ops.invoicing.void")}
              </Button>
            ) : null}
            {inv.docType === "quote" && inv.status === "sent" ? (
              <Button variant="outline" size="sm" onClick={() => void act("accept")} disabled={saving}>
                <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                {t("admin.ops.invoicing.accept")}
              </Button>
            ) : null}
            {inv.docType === "quote" && inv.status !== "void" ? (
              <Button variant="outline" size="sm" onClick={() => void convertQuote("invoice")} disabled={saving}>
                <FileText className="mr-1 h-3.5 w-3.5" />
                {t("admin.ops.invoicing.toInvoice")}
              </Button>
            ) : null}
            {editable ? (
              <Button variant="outline" size="sm" onClick={() => void act("issue")} disabled={saving}>
                {t("admin.ops.invoicing.issue")}
              </Button>
            ) : null}
            {inv.status !== "void" ? (
              <Button size="sm" onClick={() => void act("send")} disabled={saving}>
                <Mail className="mr-1 h-3.5 w-3.5" />
                {inv.sentAt ? t("admin.ops.invoicing.resend") : t("admin.ops.invoicing.send")}
              </Button>
            ) : null}
          </div>
        ) : null
      }
    >
      <AdminErrorMessage error={error} />
      {inv ? (
        <div className="space-y-5">
          <div className="grid grid-cols-3 gap-3">
            <Stat label={t("admin.ops.common.total")} value={m(inv.total)} />
            <Stat label={t("admin.ops.invoicing.paid")} value={m(inv.amountPaid)} />
            <Stat label={t("admin.ops.invoicing.balance")} value={m(inv.balance)} danger={inv.overdue} />
          </div>
          <div className="grid gap-2 text-sm sm:grid-cols-3">
            <Meta label={t("admin.ops.invoicing.issueDate")} value={inv.issueDate ? formatAdminDate(inv.issueDate) : "—"} />
            <Meta label={t("admin.ops.invoicing.dueDate")} value={inv.dueDate ? formatAdminDate(inv.dueDate) : "—"} />
            <Meta
              label={t("admin.ops.invoicing.source")}
              value={t(`admin.ops.invoicing.sources.${inv.source}.title`) + (inv.bookingId ? ` #${inv.bookingId}` : "")}
            />
          </div>
          {inv.status === "scheduled" && inv.scheduledSendOn ? (
            <p className="flex items-center gap-2 rounded-xl bg-primary/5 p-3 text-sm">
              <CalendarClock className="h-4 w-4 text-primary" />
              {t("admin.ops.invoicing.scheduledFor", { date: formatAdminDate(inv.scheduledSendOn) })}
            </p>
          ) : null}
          <AdminPanelSection title={t("admin.ops.invoicing.items")}>
            <InvoiceLineEditor lines={lines} onChange={setLines} money={m} readOnly={!editable} />
            {editable ? (
              <div className="mt-3 flex justify-end">
                <Button
                  size="sm"
                  disabled={saving || JSON.stringify(lines) === JSON.stringify(linesFromItems(inv.items))}
                  onClick={() =>
                    void dispatch(updateInvoice({ marinaId, publicId: inv.publicId, action: "save", patch: { items: itemsFromLines(lines) } })).then((r) => {
                      if (updateInvoice.fulfilled.match(r)) {
                        toast.success(t("admin.ops.common.saved"));
                        onChanged();
                      }
                    })
                  }
                >
                  {t("admin.ops.common.save")}
                </Button>
              </div>
            ) : null}
          </AdminPanelSection>
          {inv.docType !== "quote" && inv.docType !== "credit_note" ? (
            <PaymentsSection inv={inv} marinaId={marinaId} money={m} onChanged={onChanged} />
          ) : null}
          {inv.notes ? (
            <AdminPanelSection title={t("admin.ops.invoicing.notesPrinted")}>
              <p className="whitespace-pre-line text-sm">{inv.notes}</p>
            </AdminPanelSection>
          ) : null}
        </div>
      ) : null}
    </AdminSidePanel>
  );
}

function Stat({ label, value, danger }: { label: string; value: string; danger?: boolean }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={danger ? "mt-1 text-lg font-bold text-destructive" : "mt-1 text-lg font-bold text-foreground"}>{value}</p>
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-muted/40 px-3 py-2">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="font-medium">{value}</p>
    </div>
  );
}

function PaymentsSection({
  inv,
  marinaId,
  money,
  onChanged,
}: {
  inv: InvoiceDetail;
  marinaId: number;
  money: (n: number) => string;
  onChanged: () => void;
}) {
  const { t, formatAdminDate } = useAppLocale();
  const dispatch = useAppDispatch();
  const saving = useAppSelector((s) => s.invoicing.saving);
  const canPay = ["sent", "partially_paid", "accepted"].includes(inv.status) && inv.balance > 0;
  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      amount: String(inv.balance),
      method: "transfer" as InvoicePaymentMethod,
      paidOn: new Date().toISOString().slice(0, 10),
      reference: "",
    },
    validationSchema: Yup.object({
      amount: Yup.number()
        .typeError(t("admin.ops.errors.amountInvalid"))
        .positive(t("admin.ops.errors.amountInvalid"))
        .max(inv.balance + 0.009, t("admin.ops.errors.amountTooHigh"))
        .required(t("admin.ops.errors.amountInvalid")),
    }),
    onSubmit: async (v) => {
      const res = await dispatch(addInvoicePayment({ marinaId, publicId: inv.publicId, ...v, amount: Number(v.amount) }));
      if (addInvoicePayment.fulfilled.match(res)) {
        toast.success(t("admin.ops.invoicing.payment.recorded"));
        onChanged();
      }
    },
  });
  return (
    <AdminPanelSection title={t("admin.ops.invoicing.payment.title")}>
      {inv.payments.length ? (
        <div className="mb-3 space-y-1">
          {inv.payments.map((p) => (
            <div key={p.id} className="flex justify-between rounded-lg bg-muted/40 px-3 py-2 text-sm">
              <span>
                {formatAdminDate(p.paidOn)} · {t(`admin.ops.invoicing.payment.methods.${p.method}`)}
                {p.reference ? <span className="text-muted-foreground"> · {p.reference}</span> : null}
                {p.batchRef ? <span className="ml-1 rounded bg-primary/10 px-1 text-[10px] text-primary">{p.batchRef}</span> : null}
              </span>
              <span className="font-semibold">{money(p.amount)}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="mb-3 text-sm text-muted-foreground">{t("admin.ops.invoicing.payment.none")}</p>
      )}
      {canPay ? (
        <form onSubmit={formik.handleSubmit} className="grid gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
          <div>
            <Label className="text-xs">{t("admin.ops.invoicing.payment.amount")}</Label>
            <Input type="number" step="0.01" {...formik.getFieldProps("amount")} />
            {formik.errors.amount ? <p className="mt-1 text-xs text-destructive">{formik.errors.amount}</p> : null}
          </div>
          <div>
            <Label className="text-xs">{t("admin.ops.invoicing.payment.method")}</Label>
            <Select value={formik.values.method} onValueChange={(v) => formik.setFieldValue("method", v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {INVOICE_PAYMENT_METHODS.map((pm) => (
                  <SelectItem key={pm} value={pm}>
                    {t(`admin.ops.invoicing.payment.methods.${pm}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">{t("admin.ops.invoicing.payment.date")}</Label>
            <Input type="date" {...formik.getFieldProps("paidOn")} />
          </div>
          <Button type="submit" className="self-end" disabled={saving}>
            {t("admin.ops.invoicing.payment.record")}
          </Button>
        </form>
      ) : null}
    </AdminPanelSection>
  );
}
