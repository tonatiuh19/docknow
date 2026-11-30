import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Anchor, Plus, Sailboat, Search, ShieldAlert, Ship } from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminSectionCard from "@/components/admin/AdminSectionCard";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import MetaHelmet from "@/components/MetaHelmet";
import OpsKpiCard from "@/components/admin/ops/OpsKpiCard";
import OpsStatusBadge from "@/components/admin/ops/OpsStatusBadge";
import ClientVesselFields, {
  clientVesselErrors,
  emptyClientVessel,
  type ClientVesselValue,
} from "@/components/admin/ops/ClientVesselFields";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { createVessel, fetchVessels } from "@/store/slices/vesselsSlice";
import type { VesselListItem, VesselStatus } from "@shared/marinaOps";
import { toast } from "sonner";

const STATUS_FILTERS: Array<VesselStatus | "all"> = [
  "all",
  "in_marina",
  "away",
  "temporary_exit",
  "departed",
];

export default function AdminVessels() {
  const { t, formatAdminDate } = useAppLocale();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { marinaId } = useOpsMarina();
  const { list, listLoading, saving, error } = useAppSelector((s) => s.vessels);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<VesselStatus | "all">("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [draft, setDraft] = useState<ClientVesselValue>({ ...emptyClientVessel, useNewBoat: true });
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!marinaId) return;
    const handle = window.setTimeout(() => {
      void dispatch(fetchVessels({ marinaId, q: q.trim() || undefined }));
    }, 250);
    return () => window.clearTimeout(handle);
  }, [dispatch, marinaId, q]);

  const filtered = useMemo(
    () => (status === "all" ? list : list.filter((v) => v.status === status)),
    [list, status],
  );
  const today = new Date().toISOString().slice(0, 10);
  const counts = useMemo(
    () => ({
      inMarina: list.filter((v) => v.status === "in_marina").length,
      arriving: list.filter((v) => v.nextArrival && v.nextArrival <= addDays(today, 7)).length,
      insurance: list.filter((v) => v.insuranceExpiresOn && v.insuranceExpiresOn < addDays(today, 30)).length,
    }),
    [list, today],
  );

  const errors = submitted ? clientVesselErrors({ ...draft, useNewBoat: true }) : {};

  const submit = async () => {
    setSubmitted(true);
    if (!marinaId || Object.keys(clientVesselErrors({ ...draft, useNewBoat: true })).length) return;
    const result = await dispatch(
      createVessel({
        marinaId,
        userId: Number(draft.userId),
        boat: {
          name: draft.newBoatName.trim(),
          lengthMeters: Number(draft.newBoatLength),
          widthMeters: draft.newBoatWidth ? Number(draft.newBoatWidth) : null,
          draftMeters: draft.newBoatDraft ? Number(draft.newBoatDraft) : null,
          boatTypeId: draft.newBoatTypeId ? Number(draft.newBoatTypeId) : null,
          registrationNumber: draft.newBoatRegistration.trim() || null,
        },
      }),
    );
    if (createVessel.fulfilled.match(result)) {
      toast.success(t("admin.ops.vessels.created"));
      setCreateOpen(false);
      setDraft({ ...emptyClientVessel, useNewBoat: true });
      setSubmitted(false);
      navigate(`/admin/vessels/${result.payload.boatId}`);
    }
  };

  const columns: DataGridColumn<VesselListItem>[] = [
    {
      key: "name",
      label: t("admin.ops.common.vessel"),
      render: (v) => (
        <div className="flex items-center gap-3">
          <VesselAvatar vessel={v} />
          <div className="min-w-0">
            <p className="truncate font-semibold text-foreground">{v.name}</p>
            <p className="truncate text-xs text-muted-foreground">
              {[v.boatTypeName, v.registrationNumber].filter(Boolean).join(" · ") || "—"}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "owner",
      label: t("admin.ops.vessels.owner"),
      render: (v) => (
        <div className="min-w-0">
          <p className="truncate text-sm text-foreground">{v.owner.fullName || "—"}</p>
          <p className="truncate text-xs text-muted-foreground">{v.owner.email}</p>
        </div>
      ),
    },
    {
      key: "size",
      label: t("admin.ops.vessels.size"),
      render: (v) => (
        <span className="text-sm text-muted-foreground">
          {v.lengthMeters ?? "—"} × {v.widthMeters ?? "—"} m
        </span>
      ),
    },
    {
      key: "status",
      label: t("admin.ops.common.status"),
      render: (v) => (
        <div className="flex flex-col items-start gap-1">
          <OpsStatusBadge
            status={v.status}
            label={t(`admin.ops.vessels.status.${v.status}`)}
            pulse={v.status === "in_marina"}
          />
          {v.currentSlip ? (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Anchor className="h-3 w-3" />
              {v.currentSlip}
            </span>
          ) : null}
        </div>
      ),
    },
    {
      key: "next",
      label: t("admin.ops.vessels.nextArrival"),
      render: (v) => (
        <span className="text-sm text-muted-foreground">
          {v.nextArrival ? formatAdminDate(v.nextArrival) : v.lastStayEnd ? `${t("admin.ops.vessels.lastStay")} ${formatAdminDate(v.lastStayEnd)}` : "—"}
        </span>
      ),
    },
  ];

  return (
    <AdminLayout>
      <MetaHelmet title={t("admin.ops.vessels.title")} />
      <div className="space-y-6">
        <AdminPageHeader
          icon={Ship}
          title={t("admin.ops.vessels.title")}
          description={t("admin.ops.vessels.subtitle")}
          actions={
            <Button onClick={() => setCreateOpen(true)} disabled={!marinaId}>
              <Plus className="mr-1.5 h-4 w-4" />
              {t("admin.ops.vessels.add")}
            </Button>
          }
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <OpsKpiCard icon={Anchor} label={t("admin.ops.vessels.kpi.inMarina")} value={counts.inMarina} tone="primary" index={0} />
          <OpsKpiCard icon={Sailboat} label={t("admin.ops.vessels.kpi.arriving")} value={counts.arriving} index={1} />
          <OpsKpiCard
            icon={ShieldAlert}
            label={t("admin.ops.vessels.kpi.insurance")}
            value={counts.insurance}
            tone={counts.insurance ? "danger" : "default"}
            index={2}
          />
        </div>

        <AdminSectionCard
          toolbar={
            <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-sm">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="pl-9"
                  placeholder={t("admin.ops.vessels.search")}
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
              </div>
              <div className="flex gap-1 overflow-x-auto">
                {STATUS_FILTERS.map((s) => (
                  <Button
                    key={s}
                    size="sm"
                    variant={status === s ? "default" : "ghost"}
                    onClick={() => setStatus(s)}
                    className="shrink-0"
                  >
                    {s === "all" ? t("admin.ops.common.all") : t(`admin.ops.vessels.status.${s}`)}
                  </Button>
                ))}
              </div>
            </div>
          }
        >
          {error ? <AdminErrorMessage error={error} /> : null}
          <DataGrid
            data={filtered}
            columns={columns}
            rowKey={(v) => v.boatId}
            isLoading={listLoading && !list.length}
            emptyMessage={t("admin.ops.vessels.empty")}
            onRowClick={(v) => navigate(`/admin/vessels/${v.boatId}`)}
            mobileCard={(v) => (
              <motion.div layout className="flex items-center gap-3">
                <VesselAvatar vessel={v} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{v.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{v.owner.fullName}</p>
                </div>
                <OpsStatusBadge status={v.status} label={t(`admin.ops.vessels.status.${v.status}`)} />
              </motion.div>
            )}
          />
        </AdminSectionCard>
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("admin.ops.vessels.add")}</DialogTitle>
            <DialogDescription>{t("admin.ops.vessels.addHint")}</DialogDescription>
          </DialogHeader>
          {marinaId ? (
            <ClientVesselFields
              marinaId={marinaId}
              value={{ ...draft, useNewBoat: true }}
              onChange={(next) => setDraft({ ...next, useNewBoat: true })}
              errors={errors}
            />
          ) : null}
          {error && createOpen ? <AdminErrorMessage error={error} /> : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              {t("admin.ops.common.cancel")}
            </Button>
            <Button onClick={() => void submit()} disabled={saving}>
              {t("admin.ops.vessels.add")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}

function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function VesselAvatar({
  vessel,
  size = "md",
}: {
  vessel: { name: string; photoUrl?: string | null; status?: string };
  size?: "md" | "lg";
}) {
  const box = size === "lg" ? "h-16 w-16 rounded-2xl" : "h-10 w-10 rounded-xl";
  return vessel.photoUrl ? (
    <img src={vessel.photoUrl} alt="" className={cn(box, "shrink-0 object-cover")} />
  ) : (
    <span
      className={cn(
        box,
        "flex shrink-0 items-center justify-center bg-gradient-to-br from-primary/20 to-primary/5 text-primary",
      )}
    >
      <Sailboat className={size === "lg" ? "h-7 w-7" : "h-5 w-5"} />
    </span>
  );
}
