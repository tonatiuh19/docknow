import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import { Anchor, BellRing, FileSignature, Plus, Search } from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminSectionCard from "@/components/admin/AdminSectionCard";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import MetaHelmet from "@/components/MetaHelmet";
import OpsStatusBadge from "@/components/admin/ops/OpsStatusBadge";
import ClientVesselFields, {
  clientVesselErrors,
  clientVesselPayload,
  emptyClientVessel,
  type ClientVesselValue,
} from "@/components/admin/ops/ClientVesselFields";
import BerthPickerDialog from "@/components/admin/ops/BerthPickerDialog";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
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
import { createContract, fetchContracts } from "@/store/slices/contractsSlice";
import {
  CONTRACT_BILLING_CYCLES,
  CONTRACT_STATUSES,
  CONTRACT_TYPES,
  addDaysIso,
  type ContractBillingCycle,
  type ContractSummary,
  type ContractType,
} from "@shared/marinaOps";
import { toast } from "sonner";

export default function AdminContracts() {
  const { t, formatAdminDate } = useAppLocale();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { marinaId, money } = useOpsMarina();
  const { list, listLoading, error } = useAppSelector((s) => s.contracts);
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    if (!marinaId) return;
    const h = window.setTimeout(() => {
      void dispatch(fetchContracts({ marinaId, status: status || undefined, q: q.trim() || undefined }));
    }, 250);
    return () => window.clearTimeout(h);
  }, [dispatch, marinaId, status, q]);

  const columns: DataGridColumn<ContractSummary>[] = [
    {
      key: "number",
      label: t("admin.ops.contracts.number"),
      render: (c) => (
        <div>
          <p className="font-mono text-sm font-semibold">{c.contractNumber}</p>
          <p className="text-xs text-muted-foreground">{t(`admin.ops.contracts.types.${c.contractType}`)}</p>
        </div>
      ),
    },
    {
      key: "client",
      label: t("admin.ops.common.client"),
      render: (c) => (
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{c.client.fullName}</p>
          <p className="truncate text-xs text-muted-foreground">{c.boat.name}</p>
        </div>
      ),
    },
    {
      key: "berth",
      label: t("admin.ops.common.berth"),
      render: (c) =>
        c.slipNumber ? (
          <span className="inline-flex items-center gap-1 rounded-lg bg-primary/10 px-2 py-0.5 text-sm font-semibold text-primary">
            <Anchor className="h-3 w-3" />
            {c.slipNumber}
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">{t("admin.ops.contracts.noBerth")}</span>
        ),
    },
    {
      key: "period",
      label: t("admin.ops.contracts.period"),
      render: (c) => (
        <span className="text-sm text-muted-foreground">
          {formatAdminDate(c.startDate)} → {formatAdminDate(c.endDate)}
        </span>
      ),
    },
    {
      key: "status",
      label: t("admin.ops.common.status"),
      render: (c) => (
        <div className="flex flex-col items-start gap-1">
          <OpsStatusBadge status={c.status} label={t(`admin.ops.contracts.status.${c.status}`)} pulse={c.status === "active"} />
          <span className="flex items-center gap-1 text-xs font-medium">
            {money(c.priceTotal)}
            {c.dueReminders ? (
              <span className="ml-1 inline-flex items-center gap-0.5 rounded-full bg-destructive/10 px-1.5 text-[10px] text-destructive">
                <BellRing className="h-2.5 w-2.5" />
                {c.dueReminders}
              </span>
            ) : null}
          </span>
        </div>
      ),
    },
  ];

  return (
    <AdminLayout>
      <MetaHelmet title={t("admin.ops.contracts.title")} />
      <div className="space-y-6">
        <AdminPageHeader
          icon={FileSignature}
          title={t("admin.ops.contracts.title")}
          description={t("admin.ops.contracts.subtitle")}
          actions={
            <Button onClick={() => setCreateOpen(true)} disabled={!marinaId}>
              <Plus className="mr-1.5 h-4 w-4" />
              {t("admin.ops.contracts.new")}
            </Button>
          }
        />
        <AdminSectionCard
          toolbar={
            <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-sm">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input className="pl-9" placeholder={t("admin.ops.contracts.search")} value={q} onChange={(e) => setQ(e.target.value)} />
              </div>
              <div className="flex gap-1 overflow-x-auto">
                {["", ...CONTRACT_STATUSES].map((s) => (
                  <Button key={s || "all"} size="sm" variant={status === s ? "default" : "ghost"} className="shrink-0" onClick={() => setStatus(s)}>
                    {s ? t(`admin.ops.contracts.status.${s}`) : t("admin.ops.common.all")}
                  </Button>
                ))}
              </div>
            </div>
          }
        >
          <AdminErrorMessage error={error} />
          <DataGrid
            data={list}
            columns={columns}
            rowKey={(c) => c.publicId}
            isLoading={listLoading && !list.length}
            emptyMessage={t("admin.ops.contracts.empty")}
            onRowClick={(c) => navigate(`/admin/contracts/${c.publicId}`)}
            mobileCard={(c) => (
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-semibold">{c.contractNumber}</span>
                  <OpsStatusBadge status={c.status} label={t(`admin.ops.contracts.status.${c.status}`)} />
                </div>
                <p className="text-sm">
                  {c.client.fullName} · {c.boat.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {c.slipNumber || "—"} · {formatAdminDate(c.startDate)} → {formatAdminDate(c.endDate)}
                </p>
              </div>
            )}
          />
        </AdminSectionCard>
      </div>
      {marinaId && createOpen ? (
        <NewContractDialog
          marinaId={marinaId}
          onClose={() => setCreateOpen(false)}
          onCreated={(publicId) => navigate(`/admin/contracts/${publicId}`)}
        />
      ) : null}
    </AdminLayout>
  );
}

function NewContractDialog({ marinaId, onClose, onCreated }: { marinaId: number; onClose: () => void; onCreated: (publicId: string) => void }) {
  const { t, appLocale } = useAppLocale();
  const dispatch = useAppDispatch();
  const { saving, error } = useAppSelector((s) => s.contracts);
  const boats = useAppSelector((s) => s.adminClients.picker.boats);
  const [cv, setCv] = useState<ClientVesselValue>(emptyClientVessel);
  const [step, setStep] = useState<1 | 2>(1);
  const [tried, setTried] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const today = new Date().toISOString().slice(0, 10);

  const formik = useFormik({
    initialValues: {
      contractType: "annual" as ContractType,
      startDate: today,
      endDate: addDaysIso(today, 365),
      slipId: null as number | null,
      slipNumber: "",
      priceTotal: "",
      billingCycle: "monthly" as ContractBillingCycle,
      language: appLocale,
      bookNow: true,
    },
    validationSchema: Yup.object({
      endDate: Yup.string().test("after", t("admin.ops.errors.endAfterStart"), function (v) {
        return !!v && v > (this.parent as { startDate: string }).startDate;
      }),
      priceTotal: Yup.number().typeError(t("admin.ops.errors.amountInvalid")).min(0).required(t("admin.ops.errors.amountInvalid")),
    }),
    onSubmit: async (v) => {
      const res = await dispatch(
        createContract({
          marinaId,
          ...clientVesselPayload(cv),
          contractType: v.contractType,
          startDate: v.startDate,
          endDate: v.endDate,
          slipId: v.slipId,
          priceTotal: Number(v.priceTotal),
          billingCycle: v.billingCycle,
          language: v.language,
          status: v.bookNow && v.slipId ? "booked" : "draft",
        }),
      );
      if (createContract.fulfilled.match(res)) {
        if (res.payload.bookingError) toast.warning(t("admin.ops.contracts.bookingWarning", { error: res.payload.bookingError }));
        else toast.success(t("admin.ops.contracts.created", { number: res.payload.contract.contractNumber }));
        onCreated(res.payload.contract.publicId);
      }
    },
  });
  const v = formik.values;
  const boat = boats.find((b) => b.id === cv.boatId);
  const presets: Array<[ContractType, number]> = [
    ["annual", 365],
    ["seasonal", 182],
    ["monthly", 30],
  ];

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto">
        <form onSubmit={formik.handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{t("admin.ops.contracts.new")}</DialogTitle>
            <DialogDescription>{step === 1 ? t("admin.ops.contracts.step1") : t("admin.ops.contracts.step2")}</DialogDescription>
          </DialogHeader>
          {step === 1 ? (
            <ClientVesselFields marinaId={marinaId} value={cv} onChange={setCv} errors={tried ? clientVesselErrors(cv) : {}} />
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {presets.map(([type, days]) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => void formik.setValues({ ...v, contractType: type, endDate: addDaysIso(v.startDate, days) })}
                    className={cn(
                      "rounded-full border px-3 py-1 text-sm transition-colors",
                      v.contractType === type ? "border-primary bg-primary/10 font-semibold text-primary" : "border-border hover:border-primary/40",
                    )}
                  >
                    {t(`admin.ops.contracts.types.${type}`)}
                  </button>
                ))}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label>{t("admin.ops.contracts.start")}</Label>
                  <Input type="date" {...formik.getFieldProps("startDate")} />
                </div>
                <div>
                  <Label>{t("admin.ops.contracts.end")}</Label>
                  <Input type="date" {...formik.getFieldProps("endDate")} />
                  {formik.errors.endDate ? <p className="mt-1 text-xs text-destructive">{formik.errors.endDate}</p> : null}
                </div>
                <div className="sm:col-span-2">
                  <Label>{t("admin.ops.common.berth")}</Label>
                  <Button type="button" variant="outline" className="w-full justify-start" onClick={() => setPickerOpen(true)}>
                    <Anchor className="mr-2 h-4 w-4 text-primary" />
                    {v.slipNumber || t("admin.ops.contracts.pickBerth")}
                  </Button>
                </div>
                <div>
                  <Label>{t("admin.ops.contracts.price")}</Label>
                  <Input type="number" min="0" step="0.01" {...formik.getFieldProps("priceTotal")} />
                  {formik.touched.priceTotal && formik.errors.priceTotal ? <p className="mt-1 text-xs text-destructive">{formik.errors.priceTotal}</p> : null}
                </div>
                <div>
                  <Label>{t("admin.ops.contracts.billingCycle")}</Label>
                  <Select value={v.billingCycle} onValueChange={(x) => formik.setFieldValue("billingCycle", x)}>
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
                <div>
                  <Label>{t("admin.ops.contracts.type")}</Label>
                  <Select value={v.contractType} onValueChange={(x) => formik.setFieldValue("contractType", x)}>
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
                  <Select value={v.language} onValueChange={(x) => formik.setFieldValue("language", x)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="en">English</SelectItem>
                      <SelectItem value="es">Español</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <label className="flex items-center gap-2 rounded-xl border border-border p-3 text-sm">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-primary"
                  checked={v.bookNow}
                  disabled={!v.slipId}
                  onChange={(e) => formik.setFieldValue("bookNow", e.target.checked)}
                />
                {t("admin.ops.contracts.bookNow")}
              </label>
            </div>
          )}
          <AdminErrorMessage error={error} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => (step === 1 ? onClose() : setStep(1))}>
              {step === 1 ? t("admin.ops.common.cancel") : t("admin.ops.common.back")}
            </Button>
            {step === 1 ? (
              <Button
                type="button"
                onClick={() => {
                  setTried(true);
                  if (!Object.keys(clientVesselErrors(cv)).length) setStep(2);
                }}
              >
                {t("admin.ops.common.continue")}
              </Button>
            ) : (
              <Button type="submit" disabled={saving}>
                {t("admin.ops.contracts.create")}
              </Button>
            )}
          </DialogFooter>
        </form>
        {pickerOpen ? (
          <BerthPickerDialog
            open
            onOpenChange={setPickerOpen}
            marinaId={marinaId}
            from={v.startDate}
            to={v.endDate}
            boat={{
              lengthMeters: cv.useNewBoat ? Number(cv.newBoatLength) || null : boat?.length_meters ?? null,
              widthMeters: cv.useNewBoat ? Number(cv.newBoatWidth) || null : null,
            }}
            selectedSlipId={v.slipId}
            onPick={(b) => void formik.setValues({ ...v, slipId: b.slipId, slipNumber: b.slipNumber })}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
