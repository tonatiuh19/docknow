import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  BatteryCharging,
  CalendarRange,
  FileWarning,
  Package,
  Plus,
  Ship,
  Sparkles,
  Zap,
} from "lucide-react";
import AdminSidePanel, {
  AdminPanelSection,
} from "@/components/admin/AdminSidePanel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useAppLocale } from "@/i18n/useAppLocale";
import {
  addSlipMeterReading,
  chargeMeterToBooking,
  createSlipAddon,
  createSlipDevice,
  fetchSlipStudioOps,
  patchBookingBoatInsurance,
} from "@/store/slices/adminSlipsSlice";
import type {
  SlipAddonCategory,
  SlipStudioOpsItem,
} from "@shared/slipStudio";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";

interface SlipStudioOpsPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  slip: SlipStudioOpsItem | null;
  marinaId: number | null;
  date: string;
}

const ADDON_CATEGORIES: SlipAddonCategory[] = [
  "energy_meter",
  "hardware",
  "service",
];

export default function SlipStudioOpsPanel({
  open,
  onOpenChange,
  slip,
  marinaId,
  date,
}: SlipStudioOpsPanelProps) {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const {
    deviceMutating,
    deviceError,
    lastReading,
    lastCharge,
    electricityRatePerKwh,
    catalog,
    insuranceMutating,
    insuranceError,
    addonMutating,
    addonError,
  } = useAppSelector((state) => state.adminSlips);
  const [manualKwh, setManualKwh] = useState("");
  const [insuranceDate, setInsuranceDate] = useState("");
  const [selectedCatalogId, setSelectedCatalogId] = useState<string>("");
  const [newAddonName, setNewAddonName] = useState("");
  const [newAddonKey, setNewAddonKey] = useState("");
  const [newAddonCategory, setNewAddonCategory] =
    useState<SlipAddonCategory>("service");
  const [newAddonPrice, setNewAddonPrice] = useState("");

  useEffect(() => {
    setInsuranceDate(slip?.booking?.boat?.insuranceExpiresOn || "");
    setSelectedCatalogId("");
  }, [slip?.slipId, slip?.booking?.id, slip?.booking?.boat?.insuranceExpiresOn]);

  const activeCatalog = useMemo(
    () => catalog.filter((c) => c.isActive),
    [catalog],
  );

  const energyCatalog = catalog.find((c) => c.addonKey === "energy_meter");

  if (!slip) return null;

  const refresh = () => {
    if (marinaId) {
      void dispatch(fetchSlipStudioOps({ marinaId, date }));
    }
  };

  const occupancyLabel = t(`admin.slips.occupancy.${slip.occupancy}`);
  const alertLabel =
    slip.alertSeverity === "none"
      ? null
      : t(`admin.slips.alert.${slip.alertSeverity}`);

  const panelError = deviceError || insuranceError || addonError;

  return (
    <AdminSidePanel
      open={open}
      onOpenChange={onOpenChange}
      width="wide"
      title={t("admin.slips.opsPanel.title", { number: slip.slipNumber })}
      description={t("admin.slips.opsPanel.description", { date })}
      badges={
        <>
          <Badge variant="secondary">{occupancyLabel}</Badge>
          {alertLabel ? (
            <Badge
              variant={
                slip.alertSeverity === "danger" ? "destructive" : "default"
              }
            >
              {alertLabel}
            </Badge>
          ) : null}
          {slip.openTaskCount > 0 ? (
            <Badge variant="outline">
              {t("admin.slips.opsPanel.openTasks", {
                count: slip.openTaskCount,
              })}
            </Badge>
          ) : null}
        </>
      }
    >
      {panelError ? <AdminErrorMessage error={panelError} /> : null}

      {slip.booking ? (
        <AdminPanelSection
          title={t("admin.slips.opsPanel.stay")}
          icon={<CalendarRange className="h-4 w-4" />}
        >
          <div className="space-y-2 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-muted-foreground">
                {t("admin.slips.opsPanel.guest")}
              </span>
              <span className="font-medium text-foreground text-right">
                {slip.booking.guest?.fullName ||
                  slip.booking.guest?.email ||
                  "—"}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-muted-foreground">
                {t("admin.slips.opsPanel.dates")}
              </span>
              <span className="font-medium text-foreground">
                {slip.booking.checkInDate} → {slip.booking.checkOutDate}
              </span>
            </div>
            {slip.booking.boat ? (
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">
                  {t("admin.slips.opsPanel.boat")}
                </span>
                <span className="font-medium text-foreground text-right inline-flex items-center gap-1">
                  <Ship className="h-3.5 w-3.5" />
                  {slip.booking.boat.name}
                </span>
              </div>
            ) : null}
            {slip.booking.boat ? (
              <div className="mt-2 space-y-2 rounded-lg border border-border bg-muted/30 p-3">
                <p className="text-xs font-medium text-foreground">
                  {t("admin.slips.opsPanel.insuranceExpiry")}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Input
                    type="date"
                    value={insuranceDate}
                    onChange={(e) => setInsuranceDate(e.target.value)}
                    className="h-8 max-w-[11rem]"
                    aria-label={t("admin.slips.opsPanel.insuranceExpiry")}
                  />
                  <Button
                    type="button"
                    size="sm"
                    disabled={insuranceMutating}
                    onClick={async () => {
                      const result = await dispatch(
                        patchBookingBoatInsurance({
                          bookingId: slip.booking!.id,
                          insuranceExpiresOn: insuranceDate.trim()
                            ? insuranceDate.trim()
                            : null,
                        }),
                      );
                      if (patchBookingBoatInsurance.fulfilled.match(result)) {
                        refresh();
                      }
                    }}
                  >
                    {t("admin.slips.opsPanel.saveInsuranceExpiry")}
                  </Button>
                </div>
                {slip.booking.boat.insuranceExpiresOn ? (
                  <p
                    className={
                      slip.booking.boat.insuranceExpired
                        ? "text-xs text-destructive"
                        : slip.booking.boat.insuranceExpiringSoon
                          ? "text-xs text-primary"
                          : "text-xs text-muted-foreground"
                    }
                  >
                    {t("admin.slips.opsPanel.insuranceExpirySaved")}{" "}
                    {slip.booking.boat.insuranceExpiresOn}
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    {t("admin.slips.opsPanel.setInsuranceExpiry")}
                  </p>
                )}
              </div>
            ) : null}
            <Button asChild variant="outline" size="sm" className="mt-2 w-full">
              <Link to={`/admin/bookings?bookingId=${slip.booking.id}`}>
                {t("admin.slips.opsPanel.openBooking")}
              </Link>
            </Button>
          </div>
        </AdminPanelSection>
      ) : (
        <AdminPanelSection title={t("admin.slips.opsPanel.stay")}>
          <p className="text-sm text-muted-foreground">
            {slip.isBlocked
              ? slip.blockReason || t("admin.slips.opsPanel.blockedEmpty")
              : t("admin.slips.opsPanel.vacant")}
          </p>
        </AdminPanelSection>
      )}

      {(slip.alertSeverity !== "none" || slip.booking) && (
        <AdminPanelSection
          title={t("admin.slips.opsPanel.documents")}
          icon={<FileWarning className="h-4 w-4" />}
        >
          {slip.booking ? (
            <ul className="space-y-1.5 text-sm">
              <li className="flex justify-between">
                <span className="text-muted-foreground">
                  {t("admin.slips.opsPanel.docsPending")}
                </span>
                <span className="font-medium">
                  {slip.booking.docsPendingReview}
                </span>
              </li>
              <li className="flex justify-between">
                <span className="text-muted-foreground">
                  {t("admin.slips.opsPanel.docsRejected")}
                </span>
                <span className="font-medium">{slip.booking.docsRejected}</span>
              </li>
              <li className="flex justify-between">
                <span className="text-muted-foreground">
                  {t("admin.slips.opsPanel.docsExpired")}
                </span>
                <span className="font-medium">{slip.booking.docsExpired}</span>
              </li>
              {slip.alertReasons.length > 0 ? (
                <li className="pt-2 flex items-start gap-2 text-muted-foreground">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-destructive" />
                  <span>
                    {slip.alertReasons
                      .map((r) => t(`admin.slips.alertReasons.${r}`))
                      .join(" · ")}
                  </span>
                </li>
              ) : null}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              {t("admin.slips.opsPanel.noDocs")}
            </p>
          )}
        </AdminPanelSection>
      )}

      <AdminPanelSection
        title={t("admin.slips.opsPanel.energy")}
        icon={<Zap className="h-4 w-4" />}
        action={
          electricityRatePerKwh != null ? (
            <Badge variant="outline" className="text-[10px]">
              ${electricityRatePerKwh.toFixed(3)}/kWh
            </Badge>
          ) : null
        }
      >
        <div className="space-y-3">
          {slip.devices.length === 0 ? (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">
                {t("admin.slips.opsPanel.noMeter")}
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={deviceMutating || !marinaId}
                onClick={async () => {
                  if (!marinaId) return;
                  const result = await dispatch(
                    createSlipDevice({
                      marinaId,
                      slipId: slip.slipId,
                      label: t("admin.slips.opsPanel.defaultMeterLabel", {
                        number: slip.slipNumber,
                      }),
                      deviceType: "energy_meter",
                      adapterType: "simulated",
                      catalogId: energyCatalog?.id,
                    }),
                  );
                  if (createSlipDevice.fulfilled.match(result)) refresh();
                }}
              >
                <Plus className="h-4 w-4 mr-1" />
                {t("admin.slips.opsPanel.attachMeter")}
              </Button>
            </div>
          ) : (
            slip.devices.map((device) => (
              <div
                key={device.id}
                className="rounded-lg border border-border bg-card p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-sm truncate">
                      {device.label}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {device.adapterType} · {device.status}
                    </p>
                  </div>
                  <BatteryCharging className="h-4 w-4 text-primary shrink-0" />
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-md bg-muted/50 px-2 py-1.5">
                    <div className="text-muted-foreground">
                      {t("admin.slips.opsPanel.latestReading")}
                    </div>
                    <div className="font-semibold">
                      {device.latestReadingKwh != null
                        ? `${device.latestReadingKwh.toFixed(2)} kWh`
                        : "—"}
                    </div>
                  </div>
                  <div className="rounded-md bg-muted/50 px-2 py-1.5">
                    <div className="text-muted-foreground">
                      {t("admin.slips.opsPanel.sessionKwh")}
                    </div>
                    <div className="font-semibold">
                      {device.sessionKwh != null
                        ? `${device.sessionKwh.toFixed(2)} kWh`
                        : "—"}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    disabled={deviceMutating}
                    onClick={async () => {
                      const result = await dispatch(
                        addSlipMeterReading({
                          deviceId: device.id,
                          simulate: true,
                          bookingId: slip.booking?.id,
                        }),
                      );
                      if (addSlipMeterReading.fulfilled.match(result)) {
                        refresh();
                      }
                    }}
                  >
                    <Sparkles className="h-3.5 w-3.5 mr-1" />
                    {t("admin.slips.opsPanel.simulate")}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={deviceMutating || !slip.booking}
                    onClick={async () => {
                      const result = await dispatch(
                        chargeMeterToBooking({
                          deviceId: device.id,
                          bookingId: slip.booking?.id,
                        }),
                      );
                      if (chargeMeterToBooking.fulfilled.match(result)) {
                        refresh();
                      }
                    }}
                  >
                    {t("admin.slips.opsPanel.chargeCheckout")}
                  </Button>
                </div>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    min={0}
                    step="0.1"
                    placeholder={t("admin.slips.opsPanel.manualKwh")}
                    value={manualKwh}
                    onChange={(e) => setManualKwh(e.target.value)}
                    className="h-8"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={deviceMutating || !manualKwh}
                    onClick={async () => {
                      const value = Number(manualKwh);
                      if (!Number.isFinite(value)) return;
                      const result = await dispatch(
                        addSlipMeterReading({
                          deviceId: device.id,
                          readingKwh: value,
                          bookingId: slip.booking?.id,
                        }),
                      );
                      if (addSlipMeterReading.fulfilled.match(result)) {
                        setManualKwh("");
                        refresh();
                      }
                    }}
                  >
                    {t("admin.slips.opsPanel.addReading")}
                  </Button>
                </div>
              </div>
            ))
          )}

          {lastReading ? (
            <p className="text-xs text-muted-foreground">
              {t("admin.slips.opsPanel.lastReadingNote", {
                kwh: lastReading.readingKwh.toFixed(2),
                delta: (lastReading.deltaKwh ?? 0).toFixed(2),
              })}
            </p>
          ) : null}
          {lastCharge ? (
            <p className="text-xs text-primary font-medium">
              {t("admin.slips.opsPanel.lastChargeNote", {
                amount: lastCharge.amount_usd.toFixed(2),
              })}
            </p>
          ) : null}
        </div>
      </AdminPanelSection>

      <AdminPanelSection
        title={t("admin.slips.opsPanel.addons")}
        icon={<Package className="h-4 w-4" />}
      >
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">
            {t("admin.slips.opsPanel.addonsHint")}
          </p>
          {activeCatalog.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t("admin.slips.opsPanel.noCatalog")}
            </p>
          ) : (
            <ul className="space-y-1.5 text-sm max-h-40 overflow-y-auto">
              {activeCatalog.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-2 rounded-md border border-border/60 px-2 py-1.5"
                >
                  <div className="min-w-0">
                    <p className="font-medium truncate">{item.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {t(`admin.slips.opsPanel.categories.${item.category}`)}
                      {item.defaultUnitPriceUsd != null
                        ? ` · $${item.defaultUnitPriceUsd.toFixed(2)}`
                        : ""}
                    </p>
                  </div>
                  <Badge variant="outline" className="shrink-0 text-[10px]">
                    {item.addonKey}
                  </Badge>
                </li>
              ))}
            </ul>
          )}

          <div className="space-y-2 rounded-lg border border-border bg-muted/20 p-3">
            <p className="text-xs font-medium text-foreground">
              {t("admin.slips.opsPanel.attachAddon")}
            </p>
            <Select
              value={selectedCatalogId}
              onValueChange={setSelectedCatalogId}
            >
              <SelectTrigger className="h-8">
                <SelectValue
                  placeholder={t("admin.slips.opsPanel.selectAddon")}
                />
              </SelectTrigger>
              <SelectContent>
                {activeCatalog.map((item) => (
                  <SelectItem key={item.id} value={String(item.id)}>
                    {item.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="w-full"
              disabled={
                deviceMutating || !marinaId || !selectedCatalogId
              }
              onClick={async () => {
                if (!marinaId || !selectedCatalogId) return;
                const catalogItem = activeCatalog.find(
                  (c) => c.id === Number(selectedCatalogId),
                );
                if (!catalogItem) return;
                const result = await dispatch(
                  createSlipDevice({
                    marinaId,
                    slipId: slip.slipId,
                    label: catalogItem.name,
                    deviceType: catalogItem.category,
                    adapterType:
                      catalogItem.category === "energy_meter"
                        ? "simulated"
                        : "manual",
                    catalogId: catalogItem.id,
                  }),
                );
                if (createSlipDevice.fulfilled.match(result)) {
                  setSelectedCatalogId("");
                  refresh();
                }
              }}
            >
              <Plus className="h-4 w-4 mr-1" />
              {t("admin.slips.opsPanel.attachSelected")}
            </Button>
          </div>

          <div className="space-y-2 rounded-lg border border-dashed border-border p-3">
            <p className="text-xs font-medium text-foreground">
              {t("admin.slips.opsPanel.newAddon")}
            </p>
            <Input
              value={newAddonName}
              onChange={(e) => setNewAddonName(e.target.value)}
              placeholder={t("admin.slips.opsPanel.addonName")}
              className="h-8"
            />
            <Input
              value={newAddonKey}
              onChange={(e) => setNewAddonKey(e.target.value)}
              placeholder={t("admin.slips.opsPanel.addonKey")}
              className="h-8"
            />
            <Select
              value={newAddonCategory}
              onValueChange={(v) =>
                setNewAddonCategory(v as SlipAddonCategory)
              }
            >
              <SelectTrigger className="h-8">
                <SelectValue
                  placeholder={t("admin.slips.opsPanel.addonCategory")}
                />
              </SelectTrigger>
              <SelectContent>
                {ADDON_CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {t(`admin.slips.opsPanel.categories.${cat}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              type="number"
              min={0}
              step="0.01"
              value={newAddonPrice}
              onChange={(e) => setNewAddonPrice(e.target.value)}
              placeholder={t("admin.slips.opsPanel.addonPrice")}
              className="h-8"
            />
            <Button
              type="button"
              size="sm"
              className="w-full"
              disabled={
                addonMutating ||
                !marinaId ||
                !newAddonName.trim() ||
                !newAddonKey.trim()
              }
              onClick={async () => {
                if (!marinaId) return;
                const priceRaw = newAddonPrice.trim();
                const price =
                  priceRaw === ""
                    ? undefined
                    : Number(priceRaw);
                const result = await dispatch(
                  createSlipAddon({
                    marinaId,
                    name: newAddonName.trim(),
                    addonKey: newAddonKey.trim(),
                    category: newAddonCategory,
                    defaultUnitPriceUsd:
                      price != null && Number.isFinite(price) ? price : null,
                  }),
                );
                if (createSlipAddon.fulfilled.match(result)) {
                  setNewAddonName("");
                  setNewAddonKey("");
                  setNewAddonPrice("");
                  setNewAddonCategory("service");
                  refresh();
                }
              }}
            >
              {t("admin.slips.opsPanel.createAddon")}
            </Button>
          </div>
        </div>
      </AdminPanelSection>

      {slip.openTaskCount > 0 ? (
        <AdminPanelSection title={t("admin.slips.opsPanel.tasks")}>
          <Button asChild variant="outline" size="sm" className="w-full">
            <Link to="/admin/tasks">{t("admin.slips.opsPanel.viewTasks")}</Link>
          </Button>
        </AdminPanelSection>
      ) : null}
    </AdminSidePanel>
  );
}
