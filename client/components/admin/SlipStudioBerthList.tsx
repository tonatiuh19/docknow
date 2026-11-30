import { useMemo } from "react";
import { List, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { MarinaDockItem, MarinaManagementItem } from "@/store/slices/adminMarinasSlice";
import type { SlipStudioOpsItem } from "@shared/slipStudio";
import { resolveMarinaCurrencyCode } from "@shared/marinaCurrency";
import {
  effectiveDailyRate,
  type MarinaSeasonRate,
} from "@shared/marinaPricing";
import { formatFeetFromMeters } from "@shared/units";
import { cn } from "@/lib/utils";
import { useAppLocale } from "@/i18n/useAppLocale";
import { formatDashboardCurrencyPrecise } from "@/i18n/format";

type SlipRow = MarinaManagementItem["slips"][number];

interface SlipStudioBerthListProps {
  slips: SlipRow[];
  docks: MarinaDockItem[];
  opsBySlipId: Map<number, SlipStudioOpsItem>;
  currencyCode: string;
  seasonRates?: MarinaManagementItem["season_rates"];
  search: string;
  onSearchChange: (value: string) => void;
  selectedSlipId: number | null;
  onSelectSlip: (slipId: number) => void;
  onAddBerth: () => void;
  canEdit: boolean;
}

function occupancyLabel(
  slip: SlipRow,
  ops: SlipStudioOpsItem | undefined,
  t: (key: string) => string,
) {
  if (ops?.occupancy) return t(`admin.slips.occupancy.${ops.occupancy}`);
  if (!slip.is_available) return t("admin.slips.occupancy.inactive");
  if (slip.is_reserved) return t("admin.slips.occupancy.blocked");
  return t("admin.slips.occupancy.available");
}

export default function SlipStudioBerthList({
  slips,
  docks,
  opsBySlipId,
  currencyCode,
  seasonRates,
  search,
  onSearchChange,
  selectedSlipId,
  onSelectSlip,
  onAddBerth,
  canEdit,
}: SlipStudioBerthListProps) {
  const { t, appLocale } = useAppLocale();
  const resolvedCurrency = resolveMarinaCurrencyCode(currencyCode);
  const todayIso = new Date().toISOString().slice(0, 10);
  const seasons: MarinaSeasonRate[] = (seasonRates || []).map((s) => ({
    name: s.name,
    startMonth: s.start_month,
    startDay: s.start_day,
    endMonth: s.end_month,
    endDay: s.end_day,
    percentAdjustment: s.percent_adjustment,
    sortOrder: s.sort_order,
  }));
  const formatPrice = (value: number) =>
    formatDashboardCurrencyPrecise(value, appLocale, resolvedCurrency);
  const dockName = useMemo(() => {
    const map = new Map(docks.map((d) => [d.id, d.name]));
    return (id: number | null | undefined) =>
      (id != null ? map.get(id) : null) || t("admin.slips.docks.unassigned");
  }, [docks, t]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return slips;
    return slips.filter((s) => {
      const dock = dockName(s.dock_id);
      return (
        s.slip_number.toLowerCase().includes(q) ||
        dock.toLowerCase().includes(q) ||
        String(s.id).includes(q)
      );
    });
  }, [slips, search, dockName]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t("admin.slips.searchBerths")}
          />
        </div>
        <Button type="button" onClick={onAddBerth} disabled={!canEdit}>
          <Plus className="mr-1.5 h-4 w-4" />
          {t("admin.slips.addBerth.title")}
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        {t("admin.slips.list.found", { count: filtered.length })}
      </p>
      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-4 py-3">{t("admin.slips.list.code")}</th>
              <th className="px-4 py-3">{t("admin.slips.list.dock")}</th>
              <th className="px-4 py-3">{t("admin.slips.list.type")}</th>
              <th className="px-4 py-3">{t("admin.slips.list.size")}</th>
              <th className="px-4 py-3">{t("admin.slips.list.status")}</th>
              <th className="px-4 py-3">{t("admin.slips.list.pricing")}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                  <List className="mx-auto mb-2 h-5 w-5 opacity-50" />
                  {t("admin.slips.noSlipsFound")}
                </td>
              </tr>
            ) : (
              filtered.map((slip) => {
                const ops = opsBySlipId.get(slip.id);
                const selected = selectedSlipId === slip.id;
                const type = slip.berth_type || "fixed";
                const priced = effectiveDailyRate(
                  slip.price_per_day,
                  seasons,
                  todayIso,
                );
                return (
                  <tr
                    key={slip.id}
                    className={cn(
                      "cursor-pointer border-b border-border/70 transition-colors hover:bg-muted/40",
                      selected && "bg-primary/5",
                    )}
                    onClick={() => onSelectSlip(slip.id)}
                  >
                    <td className="px-4 py-3 font-medium">{slip.slip_number}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {dockName(slip.dock_id)}
                    </td>
                    <td className="px-4 py-3 capitalize">
                      {t(`admin.slips.berthTypes.${type}`)}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {formatFeetFromMeters(slip.length_meters || 0)} ×{" "}
                      {formatFeetFromMeters(slip.width_meters || 0)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="outline">
                        {occupancyLabel(slip, ops, t)}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div>{formatPrice(priced.amount)}
                        <span className="text-muted-foreground">
                          {t("admin.slips.list.perDay")}
                        </span>
                      </div>
                      {priced.seasonPercentAdjustment != null ? (
                        <p className="text-[11px] text-muted-foreground">
                          {t("admin.slips.list.seasonAdj", {
                            name: priced.seasonName || "",
                            percent: priced.seasonPercentAdjustment,
                          })}
                        </p>
                      ) : null}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
