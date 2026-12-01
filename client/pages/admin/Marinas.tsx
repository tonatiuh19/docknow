import { useEffect, useMemo, useState } from "react";
import { useAppLocale } from "@/i18n/useAppLocale";
import type { TFunction } from "i18next";
import { motion } from "framer-motion";
import {
  Building2,
  DollarSign,
  Droplets,
  Layers,
  Search,
  Ship,
  Sparkles,
  Wrench,
  Zap,
} from "lucide-react";
import { MARINA_CURRENCY_CODES } from "@shared/marinaCurrency";
import { InlineSpinnerSkeleton } from "@/components/ui/page-skeletons";
import { useFormik } from "formik";
import * as Yup from "yup";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import { AdminMarinaListSkeleton } from "@/components/admin/AdminSkeletons";
import MetaHelmet from "@/components/MetaHelmet";
import AdminSectionCard from "@/components/admin/AdminSectionCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataGrid } from "@/components/ui/data-grid";
import {
  buildMarinaAnchorageColumns,
  buildMarinaMooringColumns,
  buildMarinaPointColumns,
  buildMarinaSeabedColumns,
  buildMarinaSlipColumns,
} from "@/lib/adminMarinaGridColumns";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { toPublicCdnUrl } from "@/lib/cdnUpload";
import {
  feetInputToMeters,
  formatFeetFromMeters,
  metersToFeetInput,
} from "@shared/units";
import {
  deleteMarinaImage,
  fetchHostMarinaManagement,
  fetchMarinaServicePricing,
  fetchMarinaPricingConfig,
  updateMarinaPricingConfig,
  manageMarinaAnchorages,
  manageMarinaImages,
  manageMarinaMoorings,
  manageMarinaPoints,
  manageMarinaSeabeds,
  manageMarinaSlips,
  saveMarinaAmenities,
  saveMarinaFeatures,
  updateMarinaServicePricing,
  uploadMarinaImage,
  setMarinaActivation,
  type MarinaManagementItem,
} from "@/store/slices/adminMarinasSlice";
import type { BookingServiceType, MarinaServiceTypePricing } from "@shared/api";

const formatPrice = (value: number | null, t: TFunction) => {
  if (value === null) return t("admin.marinas.notAvailable");
  return `$${value.toFixed(2)}`;
};

const formatRange = (
  min: number | null,
  max: number | null,
  t: TFunction,
) => {
  if (min === null && max === null) return t("admin.marinas.notAvailable");
  if (min !== null && max !== null)
    return t("admin.marinas.priceRange", {
      min: formatPrice(min, t),
      max: formatPrice(max, t),
    });
  if (min !== null)
    return t("admin.marinas.fromPrice", { price: formatPrice(min, t) });
  return t("admin.marinas.upToPrice", { price: formatPrice(max, t) });
};

const formatYesNo = (value: boolean, t: TFunction) =>
  value ? t("admin.marinas.yes") : t("admin.marinas.no");

const formatDimension = (value: number | null, t: TFunction) =>
  value === null ? t("admin.marinas.notAvailable") : `${value.toFixed(2)}m`;

const formatSlipDimension = (value: number | null) =>
  formatFeetFromMeters(value, 1);

const formatTons = (value: number | null, t: TFunction) =>
  value === null ? t("admin.marinas.notAvailable") : `${value.toFixed(2)}t`;

const getSlipStatus = (
  slip: MarinaManagementItem["slips"][number],
  t: TFunction,
) => {
  if (slip.is_reserved) return t("status.slip.reserved");
  if (slip.is_available) return t("status.slip.available");
  return t("status.slip.unavailable");
};

const EmptyState = ({ text }: { text: string }) => (
  <p className="text-xs text-muted-foreground">{text}</p>
);

// Grid columns are built inside AdminMarinas with locale-aware labels

type ModalSection =
  | "marina-features"
  | "amenities"
  | "images"
  | "slips"
  | "anchorages"
  | "seabeds"
  | "moorings"
  | "points"
  | "service-pricing"
  | "pricing-config";

export type MarinaModalSection = ModalSection;

const getBoatTypeOptions = (t: TFunction) => [
  { id: 1, label: t("admin.marinas.boatTypes.sailboat") },
  { id: 3, label: t("admin.marinas.boatTypes.catamaran") },
  { id: 4, label: t("admin.marinas.boatTypes.yacht") },
  { id: 2, label: t("admin.marinas.boatTypes.motorboat") },
  { id: 5, label: t("admin.marinas.boatTypes.fishingBoat") },
  { id: 6, label: t("admin.marinas.boatTypes.speedboat") },
];

const getServiceTypeLabels = (
  t: TFunction,
): Record<BookingServiceType, { label: string; description: string }> => ({
  slip: {
    label: t("admin.marinas.dockingModes.slip.label"),
    description: t("admin.marinas.dockingModes.slip.description"),
  },
  dry_stack: {
    label: t("admin.marinas.dockingModes.dryStack.label"),
    description: t("admin.marinas.dockingModes.dryStack.description"),
  },
  shipyard_maintenance: {
    label: t("admin.marinas.dockingModes.shipyard.label"),
    description: t("admin.marinas.dockingModes.shipyard.description"),
  },
});

const SERVICE_TYPE_ORDER: BookingServiceType[] = [
  "slip",
  "dry_stack",
  "shipyard_maintenance",
];

export const PricingConfigModalContent = ({
  marinaId,
  onClose,
  onRefresh,
  embedded = false,
}: {
  marinaId: number;
  onClose: () => void;
  onRefresh: () => void;
  embedded?: boolean;
}) => {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [config, setConfig] = useState<Record<string, unknown>>({});

  useEffect(() => {
    setLoading(true);
    dispatch(fetchMarinaPricingConfig(marinaId))
      .unwrap()
      .then((data) => setConfig(data || {}))
      .finally(() => setLoading(false));
  }, [dispatch, marinaId]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await dispatch(
        updateMarinaPricingConfig({ marinaId, config }),
      ).unwrap();
      onRefresh();
      if (!embedded) onClose();
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <InlineSpinnerSkeleton lines={4} />;

  const allowedIds = (config.allowed_boat_type_ids as number[]) || [];
  const tiers = (config.tiers as Array<Record<string, unknown>>) || [];
  const seasons = (config.seasons as Array<Record<string, unknown>>) || [];
  const isTiered = String(config.pricing_model) === "per_foot_tiered";

  const updateTier = (index: number, field: string, value: string) => {
    setConfig((c) => {
      const next = [...((c.tiers as Array<Record<string, unknown>>) || [])];
      const row = { ...next[index] };
      if (value === "") {
        row[field] = null;
      } else {
        row[field] = Number(value);
      }
      next[index] = row;
      return { ...c, tiers: next };
    });
  };

  const addTierRow = () => {
    setConfig((c) => ({
      ...c,
      tiers: [
        ...((c.tiers as Array<Record<string, unknown>>) || []),
        {
          length_min_ft: 0,
          length_max_ft: null,
          duration_min_days: 1,
          duration_max_days: null,
          rate_per_foot_usd: 1,
        },
      ],
    }));
  };

  const removeTierRow = (index: number) => {
    setConfig((c) => ({
      ...c,
      tiers: ((c.tiers as Array<Record<string, unknown>>) || []).filter(
        (_, i) => i !== index,
      ),
    }));
  };

  const formatMonthDay = (month: unknown, day: unknown) => {
    const m = Number(month);
    const d = Number(day);
    if (!Number.isFinite(m) || !Number.isFinite(d)) return "";
    return `${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  };

  const parseMonthDay = (raw: string): { month: number; day: number } | null => {
    const m = /^(\d{1,2})-(\d{1,2})$/.exec(raw.trim());
    if (!m) return null;
    const month = Number(m[1]);
    const day = Number(m[2]);
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    return { month, day };
  };

  const updateSeason = (index: number, field: string, value: string) => {
    setConfig((c) => {
      const next = [...((c.seasons as Array<Record<string, unknown>>) || [])];
      const row = { ...next[index] };
      if (field === "name") {
        row.name = value;
      } else if (value === "") {
        row[field] = null;
      } else {
        row[field] = Number(value);
      }
      next[index] = row;
      return { ...c, seasons: next };
    });
  };

  const updateSeasonMonthDay = (
    index: number,
    which: "start" | "end",
    raw: string,
  ) => {
    const parsed = parseMonthDay(raw);
    if (!parsed) return;
    setConfig((c) => {
      const next = [...((c.seasons as Array<Record<string, unknown>>) || [])];
      const row = { ...next[index] };
      if (which === "start") {
        row.start_month = parsed.month;
        row.start_day = parsed.day;
      } else {
        row.end_month = parsed.month;
        row.end_day = parsed.day;
      }
      next[index] = row;
      return { ...c, seasons: next };
    });
  };

  const addSeasonRow = () => {
    setConfig((c) => ({
      ...c,
      seasons: [
        ...((c.seasons as Array<Record<string, unknown>>) || []),
        {
          name: "High season",
          start_month: 12,
          start_day: 1,
          end_month: 3,
          end_day: 31,
          percent_adjustment: 20,
          sort_order: ((c.seasons as unknown[]) || []).length,
        },
      ],
    }));
  };

  const removeSeasonRow = (index: number) => {
    setConfig((c) => ({
      ...c,
      seasons: ((c.seasons as Array<Record<string, unknown>>) || []).filter(
        (_, i) => i !== index,
      ),
    }));
  };

  return (
    <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="text-xs text-muted-foreground">{t("admin.marinas.pricing.currency")}</label>
          <select
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
            value={String(config.currency_code || "USD")}
            onChange={(e) =>
              setConfig((c) => ({ ...c, currency_code: e.target.value }))
            }
          >
            {MARINA_CURRENCY_CODES.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {t("admin.marinas.pricing.currencyHint")}
          </p>
        </div>
        <div>
          <label className="text-xs text-muted-foreground">{t("admin.marinas.pricing.model")}</label>
          <select
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
            value={String(config.pricing_model || "flat_slip")}
            onChange={(e) =>
              setConfig((c) => ({ ...c, pricing_model: e.target.value }))
            }
          >
            <option value="flat_slip">{t("admin.marinas.pricing.flatSlip")}</option>
            <option value="per_foot_tiered">{t("admin.marinas.pricing.perFootTiered")}</option>
          </select>
        </div>
        <div>
          <label className="text-xs text-muted-foreground">{t("admin.marinas.pricing.dimensionUnit")}</label>
          <select
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
            value={String(config.dimension_unit || "feet")}
            onChange={(e) =>
              setConfig((c) => ({ ...c, dimension_unit: e.target.value }))
            }
          >
            <option value="feet">{t("admin.marinas.pricing.feet")}</option>
            <option value="meters">{t("admin.marinas.pricing.meters")}</option>
          </select>
        </div>
        <div>
          <label className="text-xs text-muted-foreground">{t("admin.marinas.pricing.slipSelection")}</label>
          <select
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
            value={String(config.slip_selection || "guest_required")}
            onChange={(e) =>
              setConfig((c) => ({ ...c, slip_selection: e.target.value }))
            }
          >
            <option value="guest_required">{t("admin.marinas.pricing.guestPicksSlip")}</option>
            <option value="host_assigns">{t("admin.marinas.pricing.hostAssignsMuelle")}</option>
          </select>
        </div>
        <div>
          <label className="text-xs text-muted-foreground">{t("admin.marinas.pricing.electricityBilling")}</label>
          <select
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
            value={String(config.electricity_billing_mode || "none")}
            onChange={(e) =>
              setConfig((c) => ({
                ...c,
                electricity_billing_mode: e.target.value,
              }))
            }
          >
            <option value="none">{t("admin.marinas.pricing.notConfigured")}</option>
            <option value="post_stay_manual">{t("admin.marinas.pricing.postStayManual")}</option>
            <option value="post_stay_metered">{t("admin.marinas.pricing.postStayMetered")}</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="text-xs text-muted-foreground">{t("admin.marinas.pricing.taxRate")}</label>
          <input
            type="number"
            step="0.0001"
            className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm"
            value={config.tax_rate != null ? String(config.tax_rate) : ""}
            onChange={(e) =>
              setConfig((c) => ({
                ...c,
                tax_rate: e.target.value === "" ? null : Number(e.target.value),
              }))
            }
          />
        </div>
        <div>
          <label className="text-xs text-muted-foreground">{t("admin.marinas.pricing.taxLabel")}</label>
          <input
            className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm"
            value={String(config.tax_label || "")}
            onChange={(e) =>
              setConfig((c) => ({ ...c, tax_label: e.target.value || null }))
            }
          />
        </div>
        <div>
          <label className="text-xs text-muted-foreground">{t("admin.marinas.pricing.electricityRate")}</label>
          <input
            type="number"
            step="0.0001"
            className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm"
            value={
              config.electricity_rate_per_kwh != null
                ? String(config.electricity_rate_per_kwh)
                : ""
            }
            onChange={(e) =>
              setConfig((c) => ({
                ...c,
                electricity_rate_per_kwh:
                  e.target.value === "" ? null : Number(e.target.value),
              }))
            }
          />
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={Boolean(config.waive_platform_fee)}
          onChange={(e) =>
            setConfig((c) => ({ ...c, waive_platform_fee: e.target.checked }))
          }
        />
        {t("admin.marinas.waivePlatformFee")}
      </label>

      <div>
        <p className="text-xs font-semibold text-muted-foreground mb-2">
          {t("admin.marinas.allowedBoatTypesEmpty")}
        </p>
        <div className="grid grid-cols-2 gap-2">
          {getBoatTypeOptions(t).map((bt) => (
            <label key={bt.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={allowedIds.includes(bt.id)}
                onChange={(e) => {
                  setConfig((c) => {
                    const current = (c.allowed_boat_type_ids as number[]) || [];
                    const next = e.target.checked
                      ? [...current, bt.id]
                      : current.filter((id) => id !== bt.id);
                    return { ...c, allowed_boat_type_ids: next };
                  });
                }}
              />
              {bt.label}
            </label>
          ))}
        </div>
      </div>

      {isTiered && (
        <div>
          <p className="text-xs font-semibold text-muted-foreground mb-2">
            {t("pricing.tierEditorTitle")}
          </p>
          <div className="space-y-2">
            {tiers.map((tier, index) => (
              <div
                key={tier.id != null ? String(tier.id) : `new-${index}`}
                className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-end rounded-lg border border-border p-2"
              >
                <div>
                  <label className="text-[10px] text-muted-foreground">
                    {t("pricing.tierLengthMin")}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    className="mt-0.5 w-full rounded border border-border px-2 py-1 text-sm"
                    value={tier.length_min_ft != null ? String(tier.length_min_ft) : ""}
                    onChange={(e) =>
                      updateTier(index, "length_min_ft", e.target.value)
                    }
                  />
                </div>
                <div>
                  <label className="text-[10px] text-muted-foreground">
                    {t("pricing.tierLengthMax")}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    className="mt-0.5 w-full rounded border border-border px-2 py-1 text-sm"
                    value={
                      tier.length_max_ft != null ? String(tier.length_max_ft) : ""
                    }
                    onChange={(e) =>
                      updateTier(index, "length_max_ft", e.target.value)
                    }
                    placeholder="∞"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-muted-foreground">
                    {t("pricing.tierDurationMin")}
                  </label>
                  <input
                    type="number"
                    className="mt-0.5 w-full rounded border border-border px-2 py-1 text-sm"
                    value={
                      tier.duration_min_days != null
                        ? String(tier.duration_min_days)
                        : ""
                    }
                    onChange={(e) =>
                      updateTier(index, "duration_min_days", e.target.value)
                    }
                  />
                </div>
                <div>
                  <label className="text-[10px] text-muted-foreground">
                    {t("pricing.tierDurationMax")}
                  </label>
                  <input
                    type="number"
                    className="mt-0.5 w-full rounded border border-border px-2 py-1 text-sm"
                    value={
                      tier.duration_max_days != null
                        ? String(tier.duration_max_days)
                        : ""
                    }
                    onChange={(e) =>
                      updateTier(index, "duration_max_days", e.target.value)
                    }
                    placeholder="∞"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-muted-foreground">
                    {t("pricing.tierRate")}
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    className="mt-0.5 w-full rounded border border-border px-2 py-1 text-sm"
                    value={
                      tier.rate_per_foot_usd != null
                        ? String(tier.rate_per_foot_usd)
                        : ""
                    }
                    onChange={(e) =>
                      updateTier(index, "rate_per_foot_usd", e.target.value)
                    }
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => removeTierRow(index)}
                >
                  {t("pricing.removeTier")}
                </Button>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={addTierRow}>
              {t("pricing.addTier")}
            </Button>
          </div>
        </div>
      )}

      <div>
        <p className="text-xs font-semibold text-muted-foreground mb-1">
          {t("admin.marinas.pricing.seasonsTitle")}
        </p>
        <p className="text-[11px] text-muted-foreground mb-2">
          {t("admin.marinas.pricing.seasonsHint")}
        </p>
        <div className="space-y-2">
          {seasons.map((season, index) => (
            <div
              key={`season-${index}`}
              className="grid grid-cols-2 sm:grid-cols-7 gap-2 items-end rounded-lg border border-border p-2"
            >
              <div className="sm:col-span-2">
                <label className="text-[10px] text-muted-foreground">
                  {t("admin.marinas.pricing.seasonName")}
                </label>
                <input
                  className="mt-0.5 w-full rounded border border-border px-2 py-1 text-sm"
                  value={String(season.name || "")}
                  onChange={(e) => updateSeason(index, "name", e.target.value)}
                />
              </div>
              <div>
                <label className="text-[10px] text-muted-foreground">
                  {t("admin.marinas.pricing.seasonStart")}
                </label>
                <input
                  type="text"
                  placeholder="MM-DD"
                  className="mt-0.5 w-full rounded border border-border px-2 py-1 text-sm"
                  value={formatMonthDay(season.start_month, season.start_day)}
                  onChange={(e) =>
                    updateSeasonMonthDay(index, "start", e.target.value)
                  }
                />
              </div>
              <div>
                <label className="text-[10px] text-muted-foreground">
                  {t("admin.marinas.pricing.seasonEnd")}
                </label>
                <input
                  type="text"
                  placeholder="MM-DD"
                  className="mt-0.5 w-full rounded border border-border px-2 py-1 text-sm"
                  value={formatMonthDay(season.end_month, season.end_day)}
                  onChange={(e) =>
                    updateSeasonMonthDay(index, "end", e.target.value)
                  }
                />
              </div>
              <div>
                <label className="text-[10px] text-muted-foreground">
                  {t("admin.marinas.pricing.seasonPercent")}
                </label>
                <input
                  type="number"
                  step="0.1"
                  className="mt-0.5 w-full rounded border border-border px-2 py-1 text-sm"
                  value={
                    season.percent_adjustment != null
                      ? String(season.percent_adjustment)
                      : ""
                  }
                  onChange={(e) =>
                    updateSeason(index, "percent_adjustment", e.target.value)
                  }
                />
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => removeSeasonRow(index)}
              >
                {t("common.delete")}
              </Button>
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={addSeasonRow}>
            {t("admin.marinas.pricing.addSeason")}
          </Button>
        </div>
      </div>

      <DialogFooter>
        {!embedded && (
          <Button variant="outline" onClick={onClose}>
            {t("common.cancel")}
          </Button>
        )}
        <Button onClick={handleSave} disabled={saving}>
          {saving ? t("admin.marinas.actions.saving") : t("admin.marinas.savePricingRules")}
        </Button>
      </DialogFooter>
    </div>
  );
};

export const ServicePricingModalContent = ({
  marinaId,
  saving,
  onClose,
  onRefresh,
  embedded = false,
}: {
  marinaId: number;
  saving: boolean;
  onClose: () => void;
  onRefresh: () => void;
  embedded?: boolean;
}) => {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const [pricing, setPricing] = useState<MarinaServiceTypePricing[]>([]);
  const [loadingPricing, setLoadingPricing] = useState(true);
  const [savingPricing, setSavingPricing] = useState(false);

  useEffect(() => {
    setLoadingPricing(true);
    dispatch(fetchMarinaServicePricing(marinaId))
      .unwrap()
      .then((data) => {
        // Ensure all 3 service types are present
        const filled = SERVICE_TYPE_ORDER.map((st) => {
          const existing = data.find((p) => p.service_type === st);
          return (
            existing || {
              service_type: st,
              price_per_day: 0,
              is_available: false,
              description: "",
            }
          );
        });
        setPricing(filled);
      })
      .finally(() => setLoadingPricing(false));
  }, [dispatch, marinaId]);

  const handleChange = (
    serviceType: BookingServiceType,
    field: keyof MarinaServiceTypePricing,
    value: string | boolean | number,
  ) => {
    setPricing((prev) =>
      prev.map((p) =>
        p.service_type === serviceType ? { ...p, [field]: value } : p,
      ),
    );
  };

  const handleSave = async () => {
    setSavingPricing(true);
    try {
      await dispatch(
        updateMarinaServicePricing({ marinaId, pricing }),
      ).unwrap();
      onRefresh();
      if (!embedded) onClose();
    } finally {
      setSavingPricing(false);
    }
  };

  if (loadingPricing) {
    return <InlineSpinnerSkeleton lines={4} />;
  }

  return (
    <div className="space-y-4">
      {SERVICE_TYPE_ORDER.map((serviceType) => {
        const row = pricing.find((p) => p.service_type === serviceType)!;
        const { label, description } = getServiceTypeLabels(t)[serviceType];
        return (
          <div
            key={serviceType}
            className="border border-border rounded-xl p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-foreground text-sm">{label}</p>
                <p className="text-xs text-muted-foreground">{description}</p>
              </div>
              <label className="flex items-center gap-2 text-sm cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={row?.is_available ?? false}
                  onChange={(e) =>
                    handleChange(serviceType, "is_available", e.target.checked)
                  }
                  className="w-4 h-4 rounded"
                />
                <span className="text-foreground">{t("admin.marinas.available")}</span>
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  {t("admin.marinas.servicePricing.pricePerDay")}
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={row?.price_per_day ?? ""}
                  onChange={(e) =>
                    handleChange(
                      serviceType,
                      "price_per_day",
                      parseFloat(e.target.value) || 0,
                    )
                  }
                  className="w-full h-9 px-3 rounded-md border border-input text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  {t("common.description")} ({t("common.optional")})
                </label>
                <input
                  type="text"
                  value={row?.description ?? ""}
                  onChange={(e) =>
                    handleChange(serviceType, "description", e.target.value)
                  }
                  className="w-full h-9 px-3 rounded-md border border-input text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  placeholder={t("admin.marinas.form.serviceDescriptionPlaceholder")}
                />
              </div>
            </div>
          </div>
        );
      })}
      <DialogFooter>
        {!embedded && (
        <Button variant="outline" type="button" onClick={onClose}>
            {t("common.cancel")}
        </Button>
        )}
        <Button
          type="button"
          onClick={handleSave}
          disabled={savingPricing || saving}
          className=""
        >
          {savingPricing ? t("common.saving") : t("admin.marinas.savePricing")}
        </Button>
      </DialogFooter>
    </div>
  );
};

const parseIds = (value: string) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .map(Number)
    .filter((item) => !Number.isNaN(item));

const toNumberOrUndefined = (value: string) => {
  if (!value.trim()) return undefined;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? undefined : parsed;
};

export const SectionModalContent = ({
  section,
  marina,
  saving,
  onClose,
  onRefresh,
  embedded = false,
}: {
  section: ModalSection;
  marina: MarinaManagementItem;
  saving: boolean;
  onClose: () => void;
  onRefresh: () => void;
  embedded?: boolean;
}) => {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const { error } = useAppSelector((state) => state.adminMarinas);
  const [imageEdits, setImageEdits] = useState<
    Record<number, { title: string; display_order: string }>
  >({});
  const [draggedImageId, setDraggedImageId] = useState<number | null>(null);
  const [slipSearch, setSlipSearch] = useState("");

  const getImageDraft = (image: MarinaManagementItem["images"][number]) => {
    return (
      imageEdits[image.id] || {
        title: image.title || "",
        display_order: String(image.display_order),
      }
    );
  };

  const sortedMarinaImages = [...marina.images].sort((a, b) => {
    // Cover image (is_primary) always first
    if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
    return a.id - b.id;
  });

  const handleDropReorder = async (targetImageId: number) => {
    if (!draggedImageId || draggedImageId === targetImageId || saving) {
      setDraggedImageId(null);
      return;
    }

    const orderedIds = sortedMarinaImages.map((image) => image.id);
    const fromIndex = orderedIds.indexOf(draggedImageId);
    const toIndex = orderedIds.indexOf(targetImageId);

    if (fromIndex < 0 || toIndex < 0) {
      setDraggedImageId(null);
      return;
    }

    orderedIds.splice(fromIndex, 1);
    orderedIds.splice(toIndex, 0, draggedImageId);

    // Note: image ordering is not persisted (gallery_image_urls array order
    // reflects upload order). Drag-and-drop is visual only.
    setDraggedImageId(null);
    onRefresh();
  };

  const featuresFormik = useFormik({
    enableReinitialize: true,
    initialValues: {
      has_fuel_dock: marina.marina_features?.has_fuel_dock ?? false,
      has_pump_out: marina.marina_features?.has_pump_out ?? false,
      has_haul_out: marina.marina_features?.has_haul_out ?? false,
      has_boat_ramp: marina.marina_features?.has_boat_ramp ?? false,
      has_dry_storage: marina.marina_features?.has_dry_storage ?? false,
      has_live_aboard: marina.marina_features?.has_live_aboard ?? false,
      accepts_transients: marina.marina_features?.accepts_transients ?? true,
      accepts_megayachts: marina.marina_features?.accepts_megayachts ?? false,
      max_haul_out_weight_tons:
        marina.marina_features?.max_haul_out_weight_tons?.toString() || "",
    },
    validationSchema: Yup.object({
      max_haul_out_weight_tons: Yup.number().min(0).nullable(),
    }),
    onSubmit: async (values) => {
      await dispatch(
        saveMarinaFeatures({
          marinaId: marina.id,
          features: {
            ...values,
            max_haul_out_weight_tons: toNumberOrUndefined(
              values.max_haul_out_weight_tons,
            ),
          },
        }),
      );
      onRefresh();
      if (!embedded) onClose();
    },
  });

  const amenitiesFormik = useFormik({
    enableReinitialize: true,
    initialValues: {
      amenity_ids: marina.amenities.map((item) => item.amenity_id).join(", "),
    },
    validationSchema: Yup.object({
      amenity_ids: Yup.string().required(t("admin.marinas.validation.amenityIdsRequired")),
    }),
    onSubmit: async (values) => {
      await dispatch(
        saveMarinaAmenities({
          marinaId: marina.id,
          amenityIds: parseIds(values.amenity_ids),
        }),
      );
      onRefresh();
      if (!embedded) onClose();
    },
  });

  const emptySlipValues = {
    action: "create",
    slipId: "",
    slip_number: "",
    length_ft: "",
    width_ft: "",
    depth_ft: "",
    price_per_day: "",
    power_capacity_amps: "",
    notes: "",
    is_available: true,
    is_reserved: false,
    has_power: true,
    has_water: true,
  };

  const slipsFormik = useFormik({
    enableReinitialize: true,
    initialValues: emptySlipValues,
    validationSchema: Yup.object({
      action: Yup.string().required(),
      slipId: Yup.string().when("action", {
        is: (value: string) => value !== "create",
        then: (schema) => schema.required(t("validation.slipIdRequired")),
      }),
      slip_number: Yup.string().when("action", {
        is: (value: string) => value !== "delete",
        then: (schema) => schema.required(t("validation.slipNumberRequired")),
      }),
      length_ft: Yup.number().when("action", {
        is: (value: string) => value !== "delete",
        then: (schema) => schema.min(1).required(t("validation.lengthRequired")),
      }),
      width_ft: Yup.number().when("action", {
        is: (value: string) => value !== "delete",
        then: (schema) => schema.min(1).required(t("validation.widthRequired")),
      }),
      price_per_day: Yup.number().when("action", {
        is: (value: string) => value !== "delete",
        then: (schema) => schema.min(0).required(t("validation.priceRequired")),
      }),
    }),
    onSubmit: async (values) => {
      if (values.action !== "create" && !values.slipId) {
        return;
      }

      const payload: any = { action: values.action };
      if (values.action === "create") {
        payload.marinaId = marina.id;
      }
      if (values.action !== "create") {
        payload.slipId = Number(values.slipId);
      }
      if (values.action !== "delete") {
        payload.slip = {
          slip_number: values.slip_number || undefined,
          length_meters: feetInputToMeters(values.length_ft),
          width_meters: feetInputToMeters(values.width_ft),
          depth_meters: feetInputToMeters(values.depth_ft),
          price_per_day: toNumberOrUndefined(values.price_per_day),
          power_capacity_amps: toNumberOrUndefined(values.power_capacity_amps),
          notes: values.notes || undefined,
          is_available: values.is_available,
          is_reserved: values.is_reserved,
          has_power: values.has_power,
          has_water: values.has_water,
        };
      }
      const result = await dispatch(manageMarinaSlips(payload));
      if (manageMarinaSlips.fulfilled.match(result)) {
        onRefresh();
      }
    },
  });

  const anchoragesFormik = useFormik({
    initialValues: {
      action: "create",
      anchorageId: "",
      anchorage_type_id: "",
      name: "",
      description: "",
      latitude: "",
      longitude: "",
      max_depth_meters: "",
      min_depth_meters: "",
      capacity: "",
      price_per_day: "",
      protection_level: "good",
      is_available: true,
    },
    validationSchema: Yup.object({
      action: Yup.string().required(),
      anchorageId: Yup.string().when("action", {
        is: (value: string) => value !== "create",
        then: (schema) => schema.required(t("admin.marinas.validation.anchorageIdRequired")),
      }),
    }),
    onSubmit: async (values) => {
      const payload: any = { action: values.action };
      if (values.action === "create") payload.marinaId = marina.id;
      if (values.action !== "create")
        payload.anchorageId = Number(values.anchorageId);
      if (values.action !== "delete") {
        payload.anchorage = {
          anchorage_type_id: toNumberOrUndefined(values.anchorage_type_id),
          name: values.name || undefined,
          description: values.description || undefined,
          latitude: toNumberOrUndefined(values.latitude),
          longitude: toNumberOrUndefined(values.longitude),
          max_depth_meters: toNumberOrUndefined(values.max_depth_meters),
          min_depth_meters: toNumberOrUndefined(values.min_depth_meters),
          capacity: toNumberOrUndefined(values.capacity),
          price_per_day: toNumberOrUndefined(values.price_per_day),
          protection_level: values.protection_level || undefined,
          is_available: values.is_available,
        };
      }
      await dispatch(manageMarinaAnchorages(payload));
      onRefresh();
      if (!embedded) onClose();
    },
  });

  const seabedsFormik = useFormik({
    initialValues: {
      action: "create",
      seabedId: "",
      seabed_type_id: "",
      anchorage_id: "",
      depth_meters: "",
      description: "",
      notes: "",
    },
    validationSchema: Yup.object({
      action: Yup.string().required(),
      seabedId: Yup.string().when("action", {
        is: (value: string) => value !== "create",
        then: (schema) => schema.required(t("admin.marinas.validation.seabedIdRequired")),
      }),
    }),
    onSubmit: async (values) => {
      const payload: any = { action: values.action };
      if (values.action === "create") payload.marinaId = marina.id;
      if (values.action !== "create")
        payload.seabedId = Number(values.seabedId);
      if (values.action !== "delete") {
        payload.seabed = {
          seabed_type_id: toNumberOrUndefined(values.seabed_type_id),
          anchorage_id: toNumberOrUndefined(values.anchorage_id),
          depth_meters: toNumberOrUndefined(values.depth_meters),
          description: values.description || undefined,
          notes: values.notes || undefined,
        };
      }
      await dispatch(manageMarinaSeabeds(payload));
      onRefresh();
      if (!embedded) onClose();
    },
  });

  const mooringsFormik = useFormik({
    initialValues: {
      action: "create",
      mooringId: "",
      mooring_type_id: "",
      mooring_number: "",
      description: "",
      max_boat_length_meters: "",
      max_boat_weight_tons: "",
      depth_meters: "",
      price_per_day: "",
      latitude: "",
      longitude: "",
      is_available: true,
    },
    validationSchema: Yup.object({
      action: Yup.string().required(),
      mooringId: Yup.string().when("action", {
        is: (value: string) => value !== "create",
        then: (schema) => schema.required(t("admin.marinas.validation.mooringIdRequired")),
      }),
    }),
    onSubmit: async (values) => {
      const payload: any = { action: values.action };
      if (values.action === "create") payload.marinaId = marina.id;
      if (values.action !== "create")
        payload.mooringId = Number(values.mooringId);
      if (values.action !== "delete") {
        payload.mooring = {
          mooring_type_id: toNumberOrUndefined(values.mooring_type_id),
          mooring_number: values.mooring_number || undefined,
          description: values.description || undefined,
          max_boat_length_meters: toNumberOrUndefined(
            values.max_boat_length_meters,
          ),
          max_boat_weight_tons: toNumberOrUndefined(
            values.max_boat_weight_tons,
          ),
          depth_meters: toNumberOrUndefined(values.depth_meters),
          price_per_day: toNumberOrUndefined(values.price_per_day),
          latitude: toNumberOrUndefined(values.latitude),
          longitude: toNumberOrUndefined(values.longitude),
          is_available: values.is_available,
        };
      }
      await dispatch(manageMarinaMoorings(payload));
      onRefresh();
      if (!embedded) onClose();
    },
  });

  const pointsFormik = useFormik({
    initialValues: {
      action: "create",
      pointId: "",
      point_type_id: "",
      name: "",
      description: "",
      latitude: "",
      longitude: "",
      is_public: true,
      is_active: true,
      contact_info: "",
      operating_hours: "",
    },
    validationSchema: Yup.object({
      action: Yup.string().required(),
      pointId: Yup.string().when("action", {
        is: (value: string) => value !== "create",
        then: (schema) => schema.required(t("admin.marinas.validation.pointIdRequired")),
      }),
    }),
    onSubmit: async (values) => {
      const payload: any = { action: values.action };
      if (values.action === "create") payload.marinaId = marina.id;
      if (values.action !== "create") payload.pointId = Number(values.pointId);
      if (values.action !== "delete") {
        payload.point = {
          point_type_id: toNumberOrUndefined(values.point_type_id),
          name: values.name || undefined,
          description: values.description || undefined,
          latitude: toNumberOrUndefined(values.latitude),
          longitude: toNumberOrUndefined(values.longitude),
          is_public: values.is_public,
          is_active: values.is_active,
          contact_info: values.contact_info || undefined,
          operating_hours: values.operating_hours || undefined,
        };
      }
      await dispatch(manageMarinaPoints(payload));
      onRefresh();
      if (!embedded) onClose();
    },
  });

  const imagesFormik = useFormik({
    initialValues: {
      title: "",
      display_order: "0",
      image_type: "extra",
      file: null as File | null,
    },
    validationSchema: Yup.object({
      title: Yup.string().max(255),
      display_order: Yup.number().min(0).required(t("admin.marinas.validation.displayOrderRequired")),
      image_type: Yup.string().oneOf(["main", "extra"]).required(),
      file: Yup.mixed().required(t("admin.marinas.validation.imageFileRequired")),
    }),
    onSubmit: async (values, { resetForm }) => {
      if (!values.file) return;

      try {
      await dispatch(
        uploadMarinaImage({
          marinaId: marina.id,
          file: values.file,
          imageType: values.image_type as "main" | "extra",
          title: values.title || undefined,
          displayOrder: Number(values.display_order),
        }),
        ).unwrap();
      resetForm();
      onRefresh();
      } catch {
        // Error is shown from adminMarinas.error
      }
    },
  });

  if (section === "marina-features") {
    return (
      <form onSubmit={featuresFormik.handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2 text-sm">
          {[
            ["has_fuel_dock", t("admin.marinas.features.fuelDock")],
            ["has_pump_out", t("admin.marinas.features.pumpOut")],
            ["has_haul_out", t("admin.marinas.features.haulOut")],
            ["has_boat_ramp", t("admin.marinas.features.boatRamp")],
            ["has_dry_storage", t("admin.marinas.features.dryStorage")],
            ["has_live_aboard", t("admin.marinas.features.liveAboard")],
            ["accepts_transients", t("admin.marinas.features.transients")],
            ["accepts_megayachts", t("admin.marinas.features.megayachts")],
          ].map(([name, label]) => (
            <label key={name} className="flex items-center gap-2">
              <input
                type="checkbox"
                name={name}
                checked={(featuresFormik.values as any)[name]}
                onChange={featuresFormik.handleChange}
              />
              {label}
            </label>
          ))}
        </div>
        <Input
          name="max_haul_out_weight_tons"
          placeholder={t("admin.marinas.form.maxHaulPlaceholder")}
          value={featuresFormik.values.max_haul_out_weight_tons}
          onChange={featuresFormik.handleChange}
        />
        <DialogFooter>
          {!embedded && (
          <Button variant="outline" type="button" onClick={onClose}>
            {t("common.close")}
          </Button>
        )}
          <Button type="submit" disabled={saving}>
            {t("common.save")} {t("admin.marinas.sections.features")}
          </Button>
        </DialogFooter>
      </form>
    );
  }

  if (section === "amenities") {
    return (
      <form onSubmit={amenitiesFormik.handleSubmit} className="space-y-4">
        <Textarea
          name="amenity_ids"
          placeholder={t("admin.marinas.form.amenityIdsPlaceholder")}
          value={amenitiesFormik.values.amenity_ids}
          onChange={amenitiesFormik.handleChange}
          rows={5}
        />
        <DialogFooter>
          {!embedded && (
          <Button variant="outline" type="button" onClick={onClose}>
            {t("common.close")}
          </Button>
        )}
          <Button type="submit" disabled={saving}>
            {t("admin.marinas.saveAmenities")}
          </Button>
        </DialogFooter>
      </form>
    );
  }

  if (section === "images") {
    return (
      <div className="space-y-4">
        <form onSubmit={imagesFormik.handleSubmit} className="space-y-3">
          <Input
            name="title"
            placeholder={t("admin.marinas.form.imageTitleOptional")}
            value={imagesFormik.values.title}
            onChange={imagesFormik.handleChange}
          />
          <Input
            name="display_order"
            type="number"
            min={0}
            placeholder={t("admin.marinas.form.displayOrder")}
            value={imagesFormik.values.display_order}
            onChange={imagesFormik.handleChange}
          />
          <select
            name="image_type"
            className="w-full h-10 px-3 rounded-md border border-input"
            value={imagesFormik.values.image_type}
            onChange={imagesFormik.handleChange}
          >
            <option value="extra">{t("admin.marinas.imageTypes.extra")}</option>
            <option value="main">{t("admin.marinas.imageTypes.main")}</option>
          </select>
          <Input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={(event) => {
              imagesFormik.setFieldValue(
                "file",
                event.currentTarget.files?.[0] || null,
              );
            }}
          />
          <AdminErrorMessage error={error} />
          <DialogFooter>
            <Button type="submit" disabled={saving}>
              {saving ? t("admin.marinas.uploading") : t("admin.marinas.uploadImage")}
            </Button>
          </DialogFooter>
        </form>

        {marina.images.length > 0 ? (
          <div className="space-y-2 max-h-[320px] overflow-auto pr-1">
            {sortedMarinaImages.map((image) => (
              <div
                key={`marina-image-${image.id}`}
                draggable={!saving}
                onDragStart={() => setDraggedImageId(image.id)}
                onDragOver={(event) => event.preventDefault()}
                onDrop={async (event) => {
                  event.preventDefault();
                  await handleDropReorder(image.id);
                }}
                onDragEnd={() => setDraggedImageId(null)}
                className={`rounded-lg border p-2 flex items-center gap-3 cursor-grab active:cursor-grabbing ${
                  draggedImageId === image.id
                    ? "border-primary/40 bg-primary/5"
                    : "border-border"
                }`}
              >
                <img
                  src={toPublicCdnUrl(image.image_url)}
                  alt={image.title || t("admin.marinas.imageAlt")}
                  className="w-20 h-14 object-cover rounded-md border border-input"
                />
                <div className="flex-1 min-w-0 space-y-1">
                  <Input
                    value={getImageDraft(image).title}
                    onChange={(event) => {
                      const draft = getImageDraft(image);
                      setImageEdits((prev) => ({
                        ...prev,
                        [image.id]: {
                          ...draft,
                          title: event.target.value,
                        },
                      }));
                    }}
                    placeholder={t("admin.marinas.form.imageTitle")}
                    className="h-8 text-xs"
                  />
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min={0}
                      value={getImageDraft(image).display_order}
                      onChange={(event) => {
                        const draft = getImageDraft(image);
                        setImageEdits((prev) => ({
                          ...prev,
                          [image.id]: {
                            ...draft,
                            display_order: event.target.value,
                          },
                        }));
                      }}
                      className="h-8 text-xs w-24"
                    />
                    <p className="text-[11px] text-muted-foreground truncate">
                      {image.is_primary ? t("admin.marinas.primary") : t("admin.marinas.extra")}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={saving}
                      onClick={async () => {
                        // Reordering not persisted; display only.
                        onRefresh();
                      }}
                    >
                      {t("admin.marinas.reorder.up")}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={saving}
                      onClick={async () => {
                        // Reordering not persisted; display only.
                        onRefresh();
                      }}
                    >
                      {t("admin.marinas.reorder.down")}
                    </Button>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={saving}
                      onClick={async () => {
                        // Title editing not persisted (images stored as URLs only).
                        onRefresh();
                      }}
                    >
                      {t("common.save")}
                    </Button>
                  </div>

                  {!image.is_primary && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={saving}
                      onClick={async () => {
                        await dispatch(
                          manageMarinaImages({
                            action: "create",
                            marinaId: marina.id,
                            image: {
                              image_url: image.image_url,
                              is_primary: true,
                            },
                          }),
                        );
                        onRefresh();
                      }}
                    >
                      {t("admin.marinas.setPrimary")}
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={saving}
                    onClick={async () => {
                      await dispatch(
                        deleteMarinaImage({
                          marinaId: marina.id,
                          imageUrl: image.image_url,
                        }),
                      );
                      onRefresh();
                    }}
                  >
                    {t("common.delete")}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState text={t("admin.marinas.empty.noImages")} />
        )}

        <DialogFooter>
          {!embedded && (
          <Button variant="outline" type="button" onClick={onClose}>
            {t("common.close")}
          </Button>
        )}
        </DialogFooter>
      </div>
    );
  }

  if (section === "slips") {
    const filteredSlips = marina.slips.filter((slip) => {
      const query = slipSearch.trim().toLowerCase();
      if (!query) return true;
      return (
        slip.slip_number.toLowerCase().includes(query) ||
        String(slip.id).includes(query) ||
        (slip.notes || "").toLowerCase().includes(query)
      );
    });

    const applySlipToForm = (
      slip: MarinaManagementItem["slips"][number],
      action: "update" | "delete" = "update",
    ) => {
      slipsFormik.setValues({
        action,
        slipId: String(slip.id),
        slip_number: slip.slip_number,
        length_ft: metersToFeetInput(slip.length_meters),
        width_ft: metersToFeetInput(slip.width_meters),
        depth_ft: metersToFeetInput(slip.depth_meters),
        price_per_day: String(slip.price_per_day),
        power_capacity_amps:
          slip.power_capacity_amps !== null ? String(slip.power_capacity_amps) : "",
        notes: slip.notes || "",
        is_available: slip.is_available,
        is_reserved: slip.is_reserved,
        has_power: slip.has_power,
        has_water: slip.has_water,
      });
    };

    const resetToCreate = () => {
      slipsFormik.resetForm({
        values: {
          ...emptySlipValues,
          action: "create",
        },
      });
    };

    const totalSlips = marina.slips.length;
    const availableSlips = marina.slips.filter(
      (slip) => slip.is_available && !slip.is_reserved,
    ).length;
    const reservedSlips = marina.slips.filter((slip) => slip.is_reserved).length;
    const utilitiesReady = marina.slips.filter(
      (slip) => slip.has_power && slip.has_water,
    ).length;

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="rounded-xl border border-border p-3 bg-muted/50">
            <p className="text-xs text-muted-foreground">{t("admin.marinas.totalSlips")}</p>
            <p className="text-xl font-bold text-foreground">{totalSlips}</p>
          </div>
          <div className="rounded-xl border border-emerald-200 p-3 bg-emerald-50">
            <p className="text-xs text-emerald-700">{t("admin.marinas.available")}</p>
            <p className="text-xl font-bold text-emerald-800">{availableSlips}</p>
          </div>
          <div className="rounded-xl border border-border p-3 bg-secondary/50">
            <p className="text-xs text-secondary-foreground">{t("status.slip.reserved")}</p>
            <p className="text-xl font-bold text-secondary-foreground">{reservedSlips}</p>
          </div>
          <div className="rounded-xl border border-primary/30 p-3 bg-primary/5">
            <p className="text-xs text-primary">{t("admin.marinas.powerWater")}</p>
            <p className="text-xl font-bold text-primary">{utilitiesReady}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          <div className="lg:col-span-2 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-3" />
              <Input
                value={slipSearch}
                onChange={(event) => setSlipSearch(event.target.value)}
                placeholder={t("admin.marinas.form.slipSearchPlaceholder")}
                className="pl-9"
              />
            </div>

            <div className="rounded-xl border border-border max-h-[420px] overflow-auto">
              {filteredSlips.length === 0 ? (
                <p className="text-sm text-muted-foreground p-4">{t("admin.marinas.noSlipsMatch")}</p>
              ) : (
                filteredSlips.map((slip) => (
                  <button
                    type="button"
                    key={slip.id}
                    className="w-full text-left p-3 border-b last:border-b-0 hover:bg-muted/50 transition-colors"
                    onClick={() => applySlipToForm(slip, "update")}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-foreground flex items-center gap-1.5">
                        <Ship className="w-3.5 h-3.5 text-primary" />
                        {t("admin.marinas.slipModal.slipLabel", { number: slip.slip_number })}
                      </p>
                      <Badge
                        className={
                          getSlipStatus(slip, t) === t("status.slip.available")
                            ? "bg-emerald-100 text-emerald-700 border-emerald-200"
                            : getSlipStatus(slip, t) === t("status.slip.reserved")
                              ? "bg-amber-100 text-secondary-foreground border-border"
                              : "bg-muted text-muted-foreground border-border"
                        }
                      >
                        {getSlipStatus(slip, t)}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {formatSlipDimension(slip.length_meters)} ×{" "}
                      {formatSlipDimension(slip.width_meters)} ·{" "}
                      {formatPrice(slip.price_per_day, t)}
                    </p>
                    <div className="mt-2 flex items-center gap-2 text-[11px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Zap className="w-3 h-3" />
                        {slip.has_power ? t("admin.marinas.power") : t("admin.marinas.noPower")}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Droplets className="w-3 h-3" />
                        {slip.has_water ? t("admin.marinas.water") : t("admin.marinas.noWater")}
                      </span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="lg:col-span-3 rounded-xl border border-border p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-primary" />
                {t("admin.marinas.slipModal.editor")}
              </p>
              <div className="flex gap-2">
                <Button type="button" size="sm" variant="outline" onClick={resetToCreate}>
                  {t("admin.marinas.slipModal.newSlip")}
                </Button>
                {slipsFormik.values.slipId && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const match = marina.slips.find(
                        (s) => s.id === Number(slipsFormik.values.slipId),
                      );
                      if (match) applySlipToForm(match, "delete");
                    }}
                    className="text-destructive border-destructive/30 hover:bg-destructive/5"
                  >
                    {t("admin.marinas.slipModal.deleteMode")}
                  </Button>
                )}
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              {t("admin.marinas.slipModal.dimensionsInFeet")}
            </p>

            <form onSubmit={slipsFormik.handleSubmit} className="space-y-3">
              <select
                name="action"
                className="w-full h-10 px-3 rounded-md border border-input"
                value={slipsFormik.values.action}
                onChange={slipsFormik.handleChange}
              >
                <option value="create">{t("common.create")}</option>
                <option value="update">{t("common.update")}</option>
                <option value="delete">{t("common.delete")}</option>
              </select>

              {slipsFormik.values.action !== "create" && (
                <Input
                  name="slipId"
                  placeholder={t("admin.marinas.form.slipId")}
                  value={slipsFormik.values.slipId}
                  onChange={slipsFormik.handleChange}
                />
              )}

              {slipsFormik.values.action !== "delete" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <Input
                    name="slip_number"
                    placeholder={t("admin.marinas.form.slipNumberPlaceholder")}
                    value={slipsFormik.values.slip_number}
                    onChange={slipsFormik.handleChange}
                  />
                  <Input
                    name="price_per_day"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder={t("admin.marinas.form.pricePerDay")}
                    value={slipsFormik.values.price_per_day}
                    onChange={slipsFormik.handleChange}
                  />
                  <Input
                    name="length_ft"
                    type="number"
                    min="1"
                    step="0.1"
                    placeholder={t("admin.marinas.form.lengthFt")}
                    value={slipsFormik.values.length_ft}
                    onChange={slipsFormik.handleChange}
                  />
                  <Input
                    name="width_ft"
                    type="number"
                    min="1"
                    step="0.1"
                    placeholder={t("admin.marinas.form.widthFt")}
                    value={slipsFormik.values.width_ft}
                    onChange={slipsFormik.handleChange}
                  />
                  <Input
                    name="depth_ft"
                    type="number"
                    min="0"
                    step="0.1"
                    placeholder={t("admin.marinas.form.depthFt")}
                    value={slipsFormik.values.depth_ft}
                    onChange={slipsFormik.handleChange}
                  />
                  <Input
                    name="power_capacity_amps"
                    type="number"
                    min="0"
                    step="1"
                    placeholder={t("admin.marinas.form.powerCapacity")}
                    value={slipsFormik.values.power_capacity_amps}
                    onChange={slipsFormik.handleChange}
                  />
                </div>
              )}

              {slipsFormik.values.action !== "delete" && (
                <>
                  <Textarea
                    name="notes"
                    placeholder={t("admin.marinas.form.slipNotesPlaceholder")}
                    value={slipsFormik.values.notes}
                    onChange={slipsFormik.handleChange}
                  />
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                    {[
                      ["is_available", t("status.slip.available")],
                      ["is_reserved", t("status.slip.reserved")],
                      ["has_power", t("admin.marinas.form.hasPower")],
                      ["has_water", t("admin.marinas.form.hasWater")],
                    ].map(([field, label]) => (
                      <label key={field} className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          name={field}
                          checked={(slipsFormik.values as any)[field]}
                          onChange={slipsFormik.handleChange}
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                </>
              )}

              <DialogFooter>
                {!embedded && (
                <Button variant="outline" type="button" onClick={onClose}>
                  {t("common.close")}
                </Button>
        )}
                <Button type="submit" disabled={saving}>
                  {slipsFormik.values.action === "delete"
                    ? t("admin.marinas.deleteSlip")
                    : slipsFormik.values.action === "update"
                      ? t("admin.marinas.updateSlip")
                      : t("admin.marinas.createSlip")}
                </Button>
              </DialogFooter>
            </form>
          </div>
        </div>
      </div>
    );
  }

  const sectionMap: Record<
    Exclude<
      ModalSection,
      "marina-features" | "amenities" | "images" | "service-pricing" | "pricing-config"
    >,
    { formik: any; idLabel: string; idField: string }
  > = {
    slips: { formik: slipsFormik, idLabel: t("admin.marinas.form.slipId"), idField: "slipId" },
    anchorages: {
      formik: anchoragesFormik,
      idLabel: t("admin.marinas.form.anchorageId"),
      idField: "anchorageId",
    },
    seabeds: {
      formik: seabedsFormik,
      idLabel: t("admin.marinas.form.seabedId"),
      idField: "seabedId",
    },
    moorings: {
      formik: mooringsFormik,
      idLabel: t("admin.marinas.form.mooringId"),
      idField: "mooringId",
    },
    points: { formik: pointsFormik, idLabel: t("admin.marinas.form.pointId"), idField: "pointId" },
  };

  const config = sectionMap[section as keyof typeof sectionMap];
  const formik = config.formik;

  return (
    <form onSubmit={formik.handleSubmit} className="space-y-3">
      <select
        name="action"
        className="w-full h-10 px-3 rounded-md border border-input"
        value={formik.values.action}
        onChange={formik.handleChange}
      >
        <option value="create">{t("common.create")}</option>
        <option value="update">{t("common.update")}</option>
        <option value="delete">{t("common.delete")}</option>
      </select>

      {formik.values.action !== "create" && (
        <Input
          name={config.idField}
          placeholder={config.idLabel}
          value={formik.values[config.idField]}
          onChange={formik.handleChange}
        />
      )}

      {formik.values.action !== "delete" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {Object.keys(formik.values)
            .filter(
              (field) =>
                !["action", config.idField].includes(field) &&
                typeof formik.values[field] !== "boolean",
            )
            .map((field) => (
              <Input
                key={field}
                name={field}
                placeholder={field}
                value={formik.values[field]}
                onChange={formik.handleChange}
              />
            ))}
        </div>
      )}

      {formik.values.action !== "delete" && (
        <div className="grid grid-cols-2 gap-2 text-sm">
          {Object.keys(formik.values)
            .filter((field) => typeof formik.values[field] === "boolean")
            .map((field) => (
              <label key={field} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name={field}
                  checked={formik.values[field]}
                  onChange={formik.handleChange}
                />
                {field}
              </label>
            ))}
        </div>
      )}

      <DialogFooter>
        {!embedded && (
        <Button variant="outline" type="button" onClick={onClose}>
          {t("common.close")}
        </Button>
        )}
        <Button type="submit" disabled={saving}>
          {t("common.save")}
        </Button>
      </DialogFooter>
    </form>
  );
};

const AdminMarinas = () => {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const { marinas, isLoading, saving, error } = useAppSelector(
    (state) => state.adminMarinas,
  );
  const [activeModal, setActiveModal] = useState<{
    marinaId: number;
    marinaName: string;
    section: ModalSection;
  } | null>(null);

  const selectedMarina = useMemo(
    () => marinas.find((item) => item.id === activeModal?.marinaId) || null,
    [activeModal?.marinaId, marinas],
  );

  const slipColumns = useMemo(
    () =>
      buildMarinaSlipColumns(
        t,
        formatSlipDimension,
        (value) => formatPrice(value, t),
        (value) => formatYesNo(value, t),
        (slip) => getSlipStatus(slip, t),
      ),
    [t],
  );
  const anchorageColumns = useMemo(
    () =>
      buildMarinaAnchorageColumns(
        t,
        (value) => formatPrice(value, t),
        (available) =>
          available
            ? t("status.slip.available")
            : t("status.slip.unavailable"),
        t("admin.marinas.notAvailable"),
      ),
    [t],
  );
  const seabedColumns = useMemo(
    () =>
      buildMarinaSeabedColumns(
        t,
        (value) => formatDimension(value, t),
        t("admin.marinas.notAvailable"),
      ),
    [t],
  );
  const mooringColumns = useMemo(
    () =>
      buildMarinaMooringColumns(
        t,
        (value) => formatDimension(value, t),
        (value) => formatPrice(value, t),
        (available) =>
          available
            ? t("status.slip.available")
            : t("status.slip.unavailable"),
      ),
    [t],
  );
  const pointColumns = useMemo(
    () =>
      buildMarinaPointColumns(
        t,
        (value) => formatYesNo(value, t),
        t("admin.marinas.notAvailable"),
      ),
    [t],
  );

  useEffect(() => {
    dispatch(fetchHostMarinaManagement());
  }, [dispatch]);

  return (
    <AdminLayout>
      <MetaHelmet
        title={t("admin.marinas.metaTitle")}
        description={t("admin.marinas.metaDescription")}
        noindex
      />
      <div className="space-y-6">
        <AdminPageHeader
          icon={Building2}
          title={t("admin.marinas.pageTitle")}
          description={t("admin.marinas.pageDescription")}
        />

        <AdminErrorMessage
          error={error}
          className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3"
        />

        {isLoading ? (
          <AdminMarinaListSkeleton count={2} />
        ) : marinas.length === 0 ? (
          <AdminSectionCard
            title={t("admin.marinas.noManagedMarinas")}
            description={error || t("admin.marinas.noManagedMarinasDescription")}
            icon={Building2}
          >
            <p className="py-4 text-sm text-muted-foreground">
              {t("admin.marinas.contactSupport")}
            </p>
          </AdminSectionCard>
        ) : (
          <div className="space-y-6">
            {marinas.map((marina, index) => (
              <motion.div
                key={marina.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <AdminSectionCard
                  className="transition-shadow h-full"
                  title={marina.name}
                  icon={Building2}
                  description={[marina.city, marina.state, marina.country]
                            .filter(Boolean)
                            .join(", ")}
                  toolbar={
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        className={
                          marina.is_active
                            ? "bg-primary/10 text-primary border-primary/30"
                            : "bg-muted text-muted-foreground border-input"
                        }
                      >
                        {marina.is_active
                          ? t("admin.marinas.active")
                          : t("admin.marinas.pendingReview")}
                      </Badge>
                      <Button
                        type="button"
                        size="sm"
                        variant={marina.is_active ? "outline" : "default"}
                        disabled={saving}
                        onClick={() =>
                          void dispatch(
                            setMarinaActivation({
                              marinaId: marina.id,
                              is_active: !marina.is_active,
                            }),
                          )
                        }
                      >
                        {marina.is_active
                          ? t("admin.marinas.deactivate")
                          : t("admin.marinas.activate")}
                      </Button>
                    </div>
                  }
                >
                    <div className="mb-6 grid grid-cols-3 gap-3 text-center">
                      <div className="rounded-xl bg-muted/50 p-3">
                        <p className="text-xs text-muted-foreground">{t("admin.marinas.totalSlips")}</p>
                        <p className="text-lg font-bold text-foreground">
                          {marina.slips.length}
                        </p>
                      </div>
                      <div className="rounded-xl bg-muted/50 p-3">
                        <p className="text-xs text-muted-foreground">{t("admin.marinas.available")}</p>
                        <p className="text-lg font-bold text-foreground">
                          {
                            marina.slips.filter(
                              (slip) => slip.is_available && !slip.is_reserved,
                            ).length
                          }
                        </p>
                      </div>
                      <div className="rounded-xl bg-muted/50 p-3">
                        <p className="text-xs text-muted-foreground">{t("admin.marinas.marinaPrice")}</p>
                        <p className="text-lg font-bold text-foreground">
                          {formatPrice(marina.marina_price_per_day, t)}
                        </p>
                      </div>
                    </div>

                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="rounded-lg border border-border p-4">
                        <p className="text-xs text-muted-foreground">{t("admin.marinas.slipPricing")}</p>
                        <p className="text-sm font-semibold text-foreground">
                          {formatRange(
                            marina.pricing.slips.min,
                            marina.pricing.slips.max,
                            t,
                          )}
                        </p>
                      </div>
                      <div className="rounded-lg border border-border p-4">
                        <p className="text-xs text-muted-foreground">{t("admin.marinas.mooringPricing")}</p>
                        <p className="text-sm font-semibold text-foreground">
                          {formatRange(
                            marina.pricing.moorings.min,
                            marina.pricing.moorings.max,
                            t,
                          )}
                        </p>
                      </div>
                      <div className="rounded-lg border border-border p-4">
                        <p className="text-xs text-muted-foreground">
                          {t("admin.marinas.anchoragePricing")}
                        </p>
                        <p className="text-sm font-semibold text-foreground">
                          {formatRange(
                            marina.pricing.anchorages.min,
                            marina.pricing.anchorages.max,
                            t,
                          )}
                        </p>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-sm font-semibold text-foreground">
                          {t("admin.marinas.sections.features")}
                        </p>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setActiveModal({
                              marinaId: marina.id,
                              marinaName: marina.name,
                              section: "marina-features",
                            })
                          }
                        >
                          {t("admin.marinas.manage")}
                        </Button>
                      </div>
                      {marina.marina_features ? (
                        <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-xs">
                          <Badge variant="outline">
                            {t("admin.marinas.features.fuelDock")}:{" "}
                            {formatYesNo(marina.marina_features.has_fuel_dock, t)}
                          </Badge>
                          <Badge variant="outline">
                            {t("admin.marinas.features.pumpOut")}:{" "}
                            {formatYesNo(marina.marina_features.has_pump_out, t)}
                          </Badge>
                          <Badge variant="outline">
                            {t("admin.marinas.features.haulOut")}:{" "}
                            {formatYesNo(marina.marina_features.has_haul_out, t)}
                          </Badge>
                          <Badge variant="outline">
                            {t("admin.marinas.features.boatRamp")}:{" "}
                            {formatYesNo(marina.marina_features.has_boat_ramp, t)}
                          </Badge>
                          <Badge variant="outline">
                            {t("admin.marinas.features.dryStorage")}:{" "}
                            {formatYesNo(
                              marina.marina_features.has_dry_storage,
                              t,
                            )}
                          </Badge>
                          <Badge variant="outline">
                            {t("admin.marinas.features.liveAboard")}:{" "}
                            {formatYesNo(
                              marina.marina_features.has_live_aboard,
                              t,
                            )}
                          </Badge>
                          <Badge variant="outline">
                            {t("admin.marinas.features.transients")}:{" "}
                            {formatYesNo(
                              marina.marina_features.accepts_transients,
                              t,
                            )}
                          </Badge>
                          <Badge variant="outline">
                            {t("admin.marinas.features.megayachts")}:{" "}
                            {formatYesNo(
                              marina.marina_features.accepts_megayachts,
                              t,
                            )}
                          </Badge>
                          <Badge variant="outline">
                            {t("admin.marinas.features.maxHaul")}:{" "}
                            {formatTons(
                              marina.marina_features.max_haul_out_weight_tons,
                              t,
                            )}
                          </Badge>
                        </div>
                      ) : (
                        <EmptyState text={t("admin.marinas.empty.noFeatures")} />
                      )}
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-sm font-semibold text-foreground">
                          {t("admin.marinas.sections.amenities")} ({marina.amenities.length})
                        </p>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setActiveModal({
                              marinaId: marina.id,
                              marinaName: marina.name,
                              section: "amenities",
                            })
                          }
                        >
                          {t("admin.marinas.manage")}
                        </Button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {marina.amenities.length > 0 ? (
                          marina.amenities.map((amenity) => (
                            <Badge
                              key={`${marina.id}-amenity-${amenity.id}`}
                              variant="outline"
                              className="text-xs"
                            >
                              {amenity.name}
                            </Badge>
                          ))
                        ) : (
                          <EmptyState text={t("admin.marinas.empty.noAmenities")} />
                        )}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-sm font-semibold text-foreground">
                          {t("admin.marinas.sections.images")} ({marina.images.length})
                        </p>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setActiveModal({
                              marinaId: marina.id,
                              marinaName: marina.name,
                              section: "images",
                            })
                          }
                        >
                          {t("admin.marinas.manage")}
                        </Button>
                      </div>

                      {marina.images.length > 0 ? (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                          {marina.images.slice(0, 8).map((image) => (
                            <div
                              key={`${marina.id}-image-${image.id}`}
                              className="rounded-lg border border-border p-1.5"
                            >
                              <img
                                src={toPublicCdnUrl(image.image_url)}
                                alt={image.title || `Marina image ${image.id}`}
                                className="w-full h-20 object-cover rounded-md"
                              />
                              <p className="text-[10px] text-muted-foreground mt-1 truncate">
                                {image.title ||
                                  (image.is_primary ? t("admin.marinas.primary") : t("admin.marinas.extra"))}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <EmptyState text={t("admin.marinas.empty.noImages")} />
                      )}
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-sm font-semibold text-foreground">
                          {t("admin.marinas.sections.slips")} ({marina.slips.length})
                        </p>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setActiveModal({
                              marinaId: marina.id,
                              marinaName: marina.name,
                              section: "slips",
                            })
                          }
                        >
                          {t("admin.marinas.manage")}
                        </Button>
                      </div>
                      {marina.slips.length > 0 ? (
                        <DataGrid
                          data={marina.slips}
                          columns={slipColumns}
                          rowKey={(slip) => slip.id}
                          emptyMessage={t("admin.marinas.empty.noSlips")}
                          noBleeding
                        />
                      ) : (
                        <EmptyState text={t("admin.marinas.empty.noSlips")} />
                      )}
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-sm font-semibold text-foreground">
                          {t("admin.marinas.sections.anchorages")} ({marina.anchorages.length})
                        </p>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setActiveModal({
                              marinaId: marina.id,
                              marinaName: marina.name,
                              section: "anchorages",
                            })
                          }
                        >
                          {t("admin.marinas.manage")}
                        </Button>
                      </div>
                      {marina.anchorages.length > 0 ? (
                        <DataGrid
                          data={marina.anchorages}
                          columns={anchorageColumns}
                          rowKey={(row) => row.id}
                          emptyMessage={t("admin.marinas.empty.noAnchorages")}
                          noBleeding
                        />
                      ) : (
                        <EmptyState text={t("admin.marinas.empty.noAnchorages")} />
                      )}
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-sm font-semibold text-foreground">
                          {t("admin.marinas.sections.seabeds")} ({marina.seabeds.length})
                        </p>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setActiveModal({
                              marinaId: marina.id,
                              marinaName: marina.name,
                              section: "seabeds",
                            })
                          }
                        >
                          {t("admin.marinas.manage")}
                        </Button>
                      </div>
                      {marina.seabeds.length > 0 ? (
                        <DataGrid
                          data={marina.seabeds}
                          columns={seabedColumns}
                          rowKey={(row) => row.id}
                          emptyMessage={t("admin.marinas.empty.noSeabeds")}
                          noBleeding
                        />
                      ) : (
                        <EmptyState text={t("admin.marinas.empty.noSeabeds")} />
                      )}
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-sm font-semibold text-foreground">
                          {t("admin.marinas.sections.moorings")} ({marina.moorings.length})
                        </p>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setActiveModal({
                              marinaId: marina.id,
                              marinaName: marina.name,
                              section: "moorings",
                            })
                          }
                        >
                          {t("admin.marinas.manage")}
                        </Button>
                      </div>
                      {marina.moorings.length > 0 ? (
                        <DataGrid
                          data={marina.moorings}
                          columns={mooringColumns}
                          rowKey={(row) => row.id}
                          emptyMessage={t("admin.marinas.empty.noMoorings")}
                          noBleeding
                        />
                      ) : (
                        <EmptyState text={t("admin.marinas.empty.noMoorings")} />
                      )}
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                          <DollarSign className="w-3.5 h-3.5 text-primary" />
                          {t("admin.marinas.serviceTypePricing")}
                        </p>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setActiveModal({
                              marinaId: marina.id,
                              marinaName: marina.name,
                              section: "pricing-config",
                            })
                          }
                        >
                          {t("admin.marinas.pricingRules")}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setActiveModal({
                              marinaId: marina.id,
                              marinaName: marina.name,
                              section: "service-pricing",
                            })
                          }
                        >
                          {t("admin.marinas.manage")}
                        </Button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {SERVICE_TYPE_ORDER.map((st) => {
                          const { label } = getServiceTypeLabels(t)[st];
                          const icon =
                            st === "slip" ? (
                              <Layers className="w-3.5 h-3.5" />
                            ) : (
                              <Wrench className="w-3.5 h-3.5" />
                            );
                          return (
                            <div
                              key={st}
                              className="rounded-lg border border-border p-3 flex items-center gap-2"
                            >
                              <span className="text-primary">{icon}</span>
                              <div className="min-w-0">
                                <p className="text-xs font-medium text-foreground truncate">
                                  {label}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {t("admin.marinas.configureInCrm")}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-sm font-semibold text-foreground">
                          {t("admin.marinas.sections.points")} ({marina.points.length})
                        </p>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setActiveModal({
                              marinaId: marina.id,
                              marinaName: marina.name,
                              section: "points",
                            })
                          }
                        >
                          {t("admin.marinas.manage")}
                        </Button>
                      </div>
                      {marina.points.length > 0 ? (
                        <DataGrid
                          data={marina.points}
                          columns={pointColumns}
                          rowKey={(row) => row.id}
                          emptyMessage={t("admin.marinas.empty.noPoints")}
                          noBleeding
                        />
                      ) : (
                        <EmptyState text={t("admin.marinas.empty.noPoints")} />
                      )}
                    </div>
                  </div>
                </AdminSectionCard>
              </motion.div>
            ))}
          </div>
        )}

        <Dialog
          open={Boolean(activeModal)}
          onOpenChange={() => setActiveModal(null)}
        >
          <DialogContent
            className={`max-h-[90vh] overflow-y-auto ${
              activeModal?.section === "slips" ? "max-w-6xl" : ""
            }`}
          >
            <DialogHeader>
              <DialogTitle>
                {t("admin.marinas.modalTitle", {
                  section: activeModal?.section.replace("-", " ") ?? "",
                })}
              </DialogTitle>
              <DialogDescription>
                {t("admin.marinas.modalDescription", {
                  marina: activeModal?.marinaName ?? "",
                })}
              </DialogDescription>
            </DialogHeader>

            {activeModal && selectedMarina ? (
              activeModal.section === "service-pricing" ? (
                <ServicePricingModalContent
                  marinaId={activeModal.marinaId}
                  saving={saving}
                  onClose={() => setActiveModal(null)}
                  onRefresh={() => dispatch(fetchHostMarinaManagement())}
                />
              ) : activeModal.section === "pricing-config" ? (
                <PricingConfigModalContent
                  marinaId={activeModal.marinaId}
                  onClose={() => setActiveModal(null)}
                  onRefresh={() => dispatch(fetchHostMarinaManagement())}
                />
              ) : (
                <SectionModalContent
                  section={activeModal.section}
                  marina={selectedMarina}
                  saving={saving}
                  onClose={() => setActiveModal(null)}
                  onRefresh={() => {
                    dispatch(fetchHostMarinaManagement());
                  }}
                />
              )
            ) : null}
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default AdminMarinas;
