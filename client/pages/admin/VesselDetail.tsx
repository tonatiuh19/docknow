import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import { motion } from "framer-motion";
import {
  Anchor,
  ArrowLeft,
  CalendarDays,
  ClipboardCheck,
  Info,
  Pencil,
  Plus,
  Ruler,
  ShieldCheck,
  Trash2,
  UserRound,
  Wrench,
} from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import AdminSectionCard from "@/components/admin/AdminSectionCard";
import { AdminEmptyState } from "@/components/admin/AdminSidePanel";
import MetaHelmet from "@/components/MetaHelmet";
import OpsStatusBadge from "@/components/admin/ops/OpsStatusBadge";
import { VesselAvatar } from "@/pages/admin/Vessels";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useOpsMarina } from "@/hooks/useOpsMarina";
import { useAppLocale } from "@/i18n/useAppLocale";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  clearVesselDetail,
  deleteVesselRecord,
  fetchVesselDetail,
  saveVesselRecord,
  updateVessel,
} from "@/store/slices/vesselsSlice";
import { fetchBoatTypes } from "@/store/slices/bookingSlice";
import {
  VESSEL_STATUSES,
  type VesselDetail,
  type VesselRecord,
  type VesselRecordType,
} from "@shared/marinaOps";
import { toast } from "sonner";

const numOrNull = (v: string) => (v === "" ? null : Number(v));

export default function AdminVesselDetail() {
  const { boatId } = useParams();
  const { t, formatAdminDate } = useAppLocale();
  const dispatch = useAppDispatch();
  const { marinaId, money } = useOpsMarina();
  const { detail, detailLoading, error } = useAppSelector((s) => s.vessels);
  const [tab, setTab] = useState("overview");

  useEffect(() => {
    if (marinaId && boatId) void dispatch(fetchVesselDetail({ marinaId, boatId: Number(boatId) }));
    return () => {
      dispatch(clearVesselDetail());
    };
  }, [dispatch, marinaId, boatId]);

  const v = detail;

  return (
    <AdminLayout>
      <MetaHelmet title={v?.name || t("admin.ops.vessels.title")} />
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Button asChild variant="ghost" size="icon" aria-label={t("admin.ops.common.back")}>
              <Link to="/admin/vessels">
                <ArrowLeft className="h-5 w-5" />
              </Link>
            </Button>
            {v ? <VesselAvatar vessel={v} size="lg" /> : null}
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                {v?.name || (detailLoading ? t("admin.ops.common.loading") : "—")}
              </h1>
              {v ? (
                <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  <OpsStatusBadge
                    status={v.profile.vesselStatus}
                    label={t(`admin.ops.vessels.status.${v.profile.vesselStatus}`)}
                    pulse={v.profile.vesselStatus === "in_marina"}
                  />
                  {v.currentStay?.slipNumber ? (
                    <span className="flex items-center gap-1">
                      <Anchor className="h-3.5 w-3.5" />
                      {v.currentStay.slipNumber}
                    </span>
                  ) : null}
                  <span>
                    {[v.boatTypeName, v.lengthMeters ? `${v.lengthMeters} m` : null, v.registrationNumber]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </div>
              ) : null}
            </div>
          </div>
          {v ? (
            <Link
              to={`/admin/clients/${v.owner.userId}`}
              className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-2 transition-colors hover:border-primary/50"
            >
              <UserRound className="h-4 w-4 text-primary" />
              <span className="text-sm">
                <span className="block font-medium text-foreground">{v.owner.fullName}</span>
                <span className="block text-xs text-muted-foreground">{v.owner.email}</span>
              </span>
            </Link>
          ) : null}
        </div>

        <AdminErrorMessage error={error} />

        {v && marinaId ? (
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="flex h-auto w-full justify-start gap-1 overflow-x-auto bg-muted/60 p-1">
              {[
                ["overview", Info],
                ["specs", Ruler],
                ["equipment", Wrench],
                ["contacts", UserRound],
                ["compliance", ShieldCheck],
                ["berths", Anchor],
              ].map(([key, Icon]) => {
                const I = Icon as typeof Info;
                return (
                  <TabsTrigger key={key as string} value={key as string} className="shrink-0 gap-1.5">
                    <I className="h-3.5 w-3.5" />
                    {t(`admin.ops.vessels.tabs.${key}`)}
                  </TabsTrigger>
                );
              })}
            </TabsList>

            <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
              <TabsContent value="overview" className="mt-4">
                <OverviewTab vessel={v} marinaId={marinaId} />
              </TabsContent>
              <TabsContent value="specs" className="mt-4">
                <SpecsTab vessel={v} marinaId={marinaId} />
              </TabsContent>
              <TabsContent value="equipment" className="mt-4">
                <RecordsSection vessel={v} marinaId={marinaId} types={["equipment"]} />
              </TabsContent>
              <TabsContent value="contacts" className="mt-4 space-y-4">
                <RecordsSection vessel={v} marinaId={marinaId} types={["contact"]} />
                <RecordsSection vessel={v} marinaId={marinaId} types={["authorization"]} />
                <RecordsSection vessel={v} marinaId={marinaId} types={["ownership"]} />
              </TabsContent>
              <TabsContent value="compliance" className="mt-4">
                <ComplianceTab vessel={v} />
              </TabsContent>
              <TabsContent value="berths" className="mt-4">
                <AdminSectionCard title={t("admin.ops.vessels.berthHistory")} icon={Anchor}>
                  {v.stays.length ? (
                    <ol className="relative space-y-3 border-l border-border pl-5">
                      {v.stays.map((s) => (
                        <li key={s.bookingId} className="relative">
                          <span
                            className={cn(
                              "absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-background",
                              v.currentStay?.bookingId === s.bookingId ? "bg-primary animate-pulse" : "bg-muted-foreground/40",
                            )}
                          />
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card p-3">
                            <div>
                              <p className="font-semibold text-foreground">
                                {s.slipNumber || t("admin.ops.vessels.unassigned")}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {formatAdminDate(s.checkInDate)} → {formatAdminDate(s.checkOutDate)}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium">{money(s.totalAmount)}</span>
                              <OpsStatusBadge status={s.status} label={t(`status.booking.${s.status}`, { defaultValue: s.status })} />
                            </div>
                          </div>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <AdminEmptyState
                      icon={<Anchor className="h-5 w-5" />}
                      title={t("admin.ops.vessels.noStays")}
                      description={t("admin.ops.vessels.noStaysHint")}
                    />
                  )}
                </AdminSectionCard>
              </TabsContent>
            </motion.div>
          </Tabs>
        ) : null}
      </div>
    </AdminLayout>
  );
}

function OverviewTab({ vessel, marinaId }: { vessel: VesselDetail; marinaId: number }) {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const saving = useAppSelector((s) => s.vessels.saving);
  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      vesselStatus: vessel.profile.vesselStatus,
      entryDate: vessel.profile.entryDate || "",
      expectedExitDate: vessel.profile.expectedExitDate || "",
      flagCountry: vessel.profile.flagCountry || "",
      hullColor: vessel.profile.hullColor || "",
      engineDetails: vessel.profile.engineDetails || "",
      notes: vessel.profile.notes || "",
    },
    validationSchema: Yup.object({
      expectedExitDate: Yup.string().test(
        "after-entry",
        t("admin.ops.errors.exitAfterEntry"),
        function (value) {
          const { entryDate } = this.parent as { entryDate: string };
          return !value || !entryDate || value >= entryDate;
        },
      ),
    }),
    onSubmit: async (values) => {
      const result = await dispatch(
        updateVessel({
          marinaId,
          boatId: vessel.boatId,
          profile: {
            ...values,
            entryDate: values.entryDate || null,
            expectedExitDate: values.expectedExitDate || null,
            flagCountry: values.flagCountry || null,
            hullColor: values.hullColor || null,
            engineDetails: values.engineDetails || null,
            notes: values.notes || null,
          },
        }),
      );
      if (updateVessel.fulfilled.match(result)) toast.success(t("admin.ops.common.saved"));
    },
  });
  return (
    <form onSubmit={formik.handleSubmit} className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
      <AdminSectionCard title={t("admin.ops.vessels.currentStatus")} icon={CalendarDays}>
        <div className="space-y-3">
          <div>
            <Label>{t("admin.ops.vessels.vesselStatus")}</Label>
            <Select value={formik.values.vesselStatus} onValueChange={(v) => formik.setFieldValue("vesselStatus", v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {VESSEL_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {t(`admin.ops.vessels.status.${s}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>{t("admin.ops.vessels.entryDate")}</Label>
            <Input type="date" {...formik.getFieldProps("entryDate")} />
          </div>
          <div>
            <Label>{t("admin.ops.vessels.expectedExit")}</Label>
            <Input type="date" {...formik.getFieldProps("expectedExitDate")} />
            {formik.errors.expectedExitDate ? (
              <p className="mt-1 text-xs text-destructive">{formik.errors.expectedExitDate}</p>
            ) : null}
          </div>
        </div>
      </AdminSectionCard>
      <AdminSectionCard
        title={t("admin.ops.vessels.marinaProfile")}
        icon={Info}
        toolbar={
          <Button type="submit" size="sm" disabled={saving || !formik.dirty}>
            {t("admin.ops.common.save")}
          </Button>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label>{t("admin.ops.vessels.flag")}</Label>
            <Input {...formik.getFieldProps("flagCountry")} />
          </div>
          <div>
            <Label>{t("admin.ops.vessels.hullColor")}</Label>
            <Input {...formik.getFieldProps("hullColor")} />
          </div>
          <div className="sm:col-span-2">
            <Label>{t("admin.ops.vessels.engine")}</Label>
            <Input {...formik.getFieldProps("engineDetails")} />
          </div>
          <div className="sm:col-span-2">
            <Label>{t("admin.ops.common.notes")}</Label>
            <Textarea rows={4} {...formik.getFieldProps("notes")} />
          </div>
        </div>
      </AdminSectionCard>
    </form>
  );
}

function SpecsTab({ vessel, marinaId }: { vessel: VesselDetail; marinaId: number }) {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const saving = useAppSelector((s) => s.vessels.saving);
  const boatTypes = useAppSelector((s) => s.booking.boatTypes);
  useEffect(() => {
    if (!boatTypes.length) void dispatch(fetchBoatTypes());
  }, [dispatch, boatTypes.length]);
  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      name: vessel.name,
      model: vessel.model || "",
      manufacturer: vessel.manufacturer || "",
      boatTypeId: vessel.boatTypeId ? String(vessel.boatTypeId) : "",
      year: vessel.year ? String(vessel.year) : "",
      lengthMeters: vessel.lengthMeters != null ? String(vessel.lengthMeters) : "",
      widthMeters: vessel.widthMeters != null ? String(vessel.widthMeters) : "",
      draftMeters: vessel.draftMeters != null ? String(vessel.draftMeters) : "",
      registrationNumber: vessel.registrationNumber || "",
      homeMarina: vessel.homeMarina || "",
    },
    validationSchema: Yup.object({
      name: Yup.string().trim().required(t("admin.ops.errors.vesselNameRequired")),
      lengthMeters: Yup.number()
        .typeError(t("admin.ops.errors.lengthRequired"))
        .positive(t("admin.ops.errors.lengthRequired"))
        .required(t("admin.ops.errors.lengthRequired")),
      widthMeters: Yup.number().min(0).nullable(),
      draftMeters: Yup.number().min(0).nullable(),
      year: Yup.number().min(1901).max(2155).nullable(),
    }),
    onSubmit: async (values) => {
      const result = await dispatch(
        updateVessel({
          marinaId,
          boatId: vessel.boatId,
          boat: {
            name: values.name.trim(),
            model: values.model || null,
            manufacturer: values.manufacturer || null,
            boatTypeId: values.boatTypeId ? Number(values.boatTypeId) : null,
            year: values.year ? Number(values.year) : null,
            lengthMeters: Number(values.lengthMeters),
            widthMeters: numOrNull(values.widthMeters),
            draftMeters: numOrNull(values.draftMeters),
            registrationNumber: values.registrationNumber || null,
            homeMarina: values.homeMarina || null,
          },
        }),
      );
      if (updateVessel.fulfilled.match(result)) toast.success(t("admin.ops.common.saved"));
    },
  });
  const field = (name: keyof typeof formik.values, label: string, type = "text") => (
    <div>
      <Label>{label}</Label>
      <Input type={type} step={type === "number" ? "0.01" : undefined} {...formik.getFieldProps(name)} />
      {formik.touched[name] && formik.errors[name] ? (
        <p className="mt-1 text-xs text-destructive">{formik.errors[name]}</p>
      ) : null}
    </div>
  );
  return (
    <form onSubmit={formik.handleSubmit}>
      <AdminSectionCard
        title={t("admin.ops.vessels.tabs.specs")}
        icon={Ruler}
        toolbar={
          <Button type="submit" size="sm" disabled={saving || !formik.dirty}>
            {t("admin.ops.common.save")}
          </Button>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {field("name", t("admin.ops.common.vesselName"))}
          {field("manufacturer", t("admin.ops.vessels.manufacturer"))}
          {field("model", t("admin.ops.vessels.model"))}
          <div>
            <Label>{t("admin.ops.common.boatType")}</Label>
            <Select value={formik.values.boatTypeId || undefined} onValueChange={(v) => formik.setFieldValue("boatTypeId", v)}>
              <SelectTrigger>
                <SelectValue placeholder={t("admin.ops.common.select")} />
              </SelectTrigger>
              <SelectContent>
                {boatTypes.map((bt) => (
                  <SelectItem key={bt.id} value={String(bt.id)}>
                    {bt.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {field("year", t("admin.ops.vessels.year"), "number")}
          {field("registrationNumber", t("admin.ops.common.registration"))}
          {field("lengthMeters", t("admin.ops.common.lengthM"), "number")}
          {field("widthMeters", t("admin.ops.common.beamM"), "number")}
          {field("draftMeters", t("admin.ops.common.draftM"), "number")}
          {field("homeMarina", t("admin.ops.vessels.homePort"))}
        </div>
      </AdminSectionCard>
    </form>
  );
}

function ComplianceTab({ vessel }: { vessel: VesselDetail }) {
  const { t, formatAdminDate } = useAppLocale();
  const dispatch = useAppDispatch();
  const { marinaId } = useOpsMarina();
  const saving = useAppSelector((s) => s.vessels.saving);
  const c = vessel.compliance;
  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      insuranceProvider: vessel.insuranceProvider || "",
      insurancePolicyNumber: vessel.insurancePolicyNumber || "",
      insuranceExpiresOn: vessel.insuranceExpiresOn || "",
    },
    validationSchema: Yup.object({ insuranceProvider: Yup.string().trim().max(255) }),
    onSubmit: async (values) => {
      if (!marinaId) return;
      const result = await dispatch(
        updateVessel({
          marinaId,
          boatId: vessel.boatId,
          boat: {
            insuranceProvider: values.insuranceProvider || null,
            insurancePolicyNumber: values.insurancePolicyNumber || null,
            insuranceExpiresOn: values.insuranceExpiresOn || null,
          },
        }),
      );
      if (updateVessel.fulfilled.match(result)) toast.success(t("admin.ops.common.saved"));
    },
  });
  const insuranceStatus = c.insuranceExpired ? "rejected" : c.insuranceExpiringSoon ? "pending" : vessel.insuranceExpiresOn ? "approved" : "unknown";
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <form onSubmit={formik.handleSubmit}>
        <AdminSectionCard
          title={t("admin.ops.vessels.insurance")}
          icon={ShieldCheck}
          toolbar={
            <OpsStatusBadge
              status={insuranceStatus}
              label={t(`admin.ops.vessels.insuranceState.${insuranceStatus}`)}
            />
          }
        >
          <div className="space-y-3">
            <div>
              <Label>{t("admin.ops.vessels.insurer")}</Label>
              <Input {...formik.getFieldProps("insuranceProvider")} />
            </div>
            <div>
              <Label>{t("admin.ops.vessels.policy")}</Label>
              <Input {...formik.getFieldProps("insurancePolicyNumber")} />
            </div>
            <div>
              <Label>{t("admin.ops.vessels.expiresOn")}</Label>
              <Input type="date" {...formik.getFieldProps("insuranceExpiresOn")} />
              {vessel.insuranceExpiresOn ? (
                <p className="mt-1 text-xs text-muted-foreground">{formatAdminDate(vessel.insuranceExpiresOn)}</p>
              ) : null}
            </div>
            <Button type="submit" size="sm" disabled={saving || !formik.dirty}>
              {t("admin.ops.common.save")}
            </Button>
          </div>
        </AdminSectionCard>
      </form>
      <AdminSectionCard title={t("admin.ops.vessels.guestDocs")} icon={ClipboardCheck}>
        <div className="grid grid-cols-3 gap-3">
          {[
            ["approved", c.docsApproved],
            ["pending", c.docsPending],
            ["rejected", c.docsRejected],
          ].map(([key, count]) => (
            <div key={key as string} className="rounded-xl border border-border bg-muted/30 p-4 text-center">
              <p className="text-2xl font-bold text-foreground">{count as number}</p>
              <p className="mt-1 text-xs text-muted-foreground">{t(`admin.ops.vessels.docs.${key}`)}</p>
            </div>
          ))}
        </div>
        <Button asChild variant="outline" size="sm" className="mt-4">
          <Link to="/admin/documents/guest-review">{t("admin.ops.vessels.reviewDocs")}</Link>
        </Button>
      </AdminSectionCard>
    </div>
  );
}

const RECORD_ICON: Record<VesselRecordType, typeof Info> = {
  contact: UserRound,
  authorization: ShieldCheck,
  ownership: ClipboardCheck,
  equipment: Wrench,
};

function RecordsSection({
  vessel,
  marinaId,
  types,
}: {
  vessel: VesselDetail;
  marinaId: number;
  types: VesselRecordType[];
}) {
  const { t, formatAdminDate } = useAppLocale();
  const dispatch = useAppDispatch();
  const type = types[0];
  const records = vessel.records.filter((r) => types.includes(r.recordType));
  const [editing, setEditing] = useState<VesselRecord | "new" | null>(null);
  const Icon = RECORD_ICON[type];
  return (
    <AdminSectionCard
      title={t(`admin.ops.vessels.records.${type}.title`)}
      icon={Icon}
      toolbar={
        <Button size="sm" variant="outline" onClick={() => setEditing("new")}>
          <Plus className="mr-1 h-3.5 w-3.5" />
          {t("admin.ops.common.add")}
        </Button>
      }
    >
      {records.length ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {records.map((r) => (
            <motion.div
              layout
              key={r.id}
              className="group rounded-xl border border-border bg-card p-4 transition-shadow hover:shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-foreground">{r.title}</p>
                  {r.subtitle ? <p className="text-xs text-primary">{r.subtitle}</p> : null}
                </div>
                <div className="flex gap-1 opacity-70 group-hover:opacity-100">
                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setEditing(r)} aria-label={t("admin.ops.common.edit")}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 text-destructive"
                    aria-label={t("admin.ops.common.delete")}
                    onClick={() => void dispatch(deleteVesselRecord({ marinaId, boatId: vessel.boatId, recordId: r.id }))}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
              <div className="mt-2 space-y-0.5 text-xs text-muted-foreground">
                {r.email ? <p>{r.email}</p> : null}
                {r.phone ? <p>{r.phone}</p> : null}
                {r.startDate || r.endDate ? (
                  <p>
                    {r.startDate ? formatAdminDate(r.startDate) : "…"} → {r.endDate ? formatAdminDate(r.endDate) : t("admin.ops.common.present")}
                  </p>
                ) : null}
                {r.details ? <p className="whitespace-pre-line text-foreground/80">{r.details}</p> : null}
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <AdminEmptyState
          icon={<Icon className="h-5 w-5" />}
          title={t(`admin.ops.vessels.records.${type}.empty`)}
          description={t(`admin.ops.vessels.records.${type}.hint`)}
        />
      )}
      {editing ? (
        <RecordDialog
          type={type}
          record={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSave={async (values) => {
            const result = await dispatch(
              saveVesselRecord({
                marinaId,
                boatId: vessel.boatId,
                record: {
                  recordId: editing === "new" ? undefined : editing.id,
                  recordType: type,
                  ...values,
                },
              }),
            );
            if (saveVesselRecord.fulfilled.match(result)) {
              toast.success(t("admin.ops.common.saved"));
              setEditing(null);
            }
          }}
        />
      ) : null}
    </AdminSectionCard>
  );
}

function RecordDialog({
  type,
  record,
  onClose,
  onSave,
}: {
  type: VesselRecordType;
  record: VesselRecord | null;
  onClose: () => void;
  onSave: (values: {
    title: string;
    subtitle: string | null;
    email: string | null;
    phone: string | null;
    startDate: string | null;
    endDate: string | null;
    details: string | null;
  }) => Promise<void>;
}) {
  const { t } = useAppLocale();
  const saving = useAppSelector((s) => s.vessels.saving);
  const withContact = type === "contact" || type === "authorization" || type === "ownership";
  const withDates = type !== "contact";
  const formik = useFormik({
    initialValues: {
      title: record?.title || "",
      subtitle: record?.subtitle || "",
      email: record?.email || "",
      phone: record?.phone || "",
      startDate: record?.startDate || "",
      endDate: record?.endDate || "",
      details: record?.details || "",
    },
    validationSchema: Yup.object({
      title: Yup.string().trim().required(t("admin.ops.errors.nameRequired")),
      email: Yup.string().trim().email(t("validation.validEmail")),
      endDate: Yup.string().test("after", t("admin.ops.errors.endAfterStart"), function (value) {
        const { startDate } = this.parent as { startDate: string };
        return !value || !startDate || value >= startDate;
      }),
    }),
    onSubmit: (values) =>
      onSave({
        title: values.title.trim(),
        subtitle: values.subtitle.trim() || null,
        email: values.email.trim() || null,
        phone: values.phone.trim() || null,
        startDate: values.startDate || null,
        endDate: values.endDate || null,
        details: values.details.trim() || null,
      }),
  });
  const err = (k: keyof typeof formik.values) =>
    formik.touched[k] && formik.errors[k] ? <p className="mt-1 text-xs text-destructive">{formik.errors[k]}</p> : null;
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t(`admin.ops.vessels.records.${type}.title`)}</DialogTitle>
        </DialogHeader>
        <form onSubmit={formik.handleSubmit} className="space-y-3">
          <div>
            <Label>{t(`admin.ops.vessels.records.${type}.titleLabel`)} *</Label>
            <Input {...formik.getFieldProps("title")} />
            {err("title")}
          </div>
          <div>
            <Label>{t(`admin.ops.vessels.records.${type}.subtitleLabel`)}</Label>
            <Input {...formik.getFieldProps("subtitle")} />
          </div>
          {withContact ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label>{t("admin.ops.common.email")}</Label>
                <Input type="email" {...formik.getFieldProps("email")} />
                {err("email")}
              </div>
              <div>
                <Label>{t("admin.ops.common.phone")}</Label>
                <Input {...formik.getFieldProps("phone")} />
              </div>
            </div>
          ) : null}
          {withDates ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label>{t("admin.ops.common.from")}</Label>
                <Input type="date" {...formik.getFieldProps("startDate")} />
              </div>
              <div>
                <Label>{t("admin.ops.common.to")}</Label>
                <Input type="date" {...formik.getFieldProps("endDate")} />
                {err("endDate")}
              </div>
            </div>
          ) : null}
          <div>
            <Label>{t("admin.ops.common.details")}</Label>
            <Textarea rows={3} {...formik.getFieldProps("details")} />
          </div>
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
