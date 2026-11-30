import { useEffect, useMemo, useState } from "react";
import { CalendarRange, Search, Ship } from "lucide-react";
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
import { Shimmer } from "@/components/ui/shimmer";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchSlipPlanner } from "@/store/slices/adminSlipsSlice";
import type { MarinaDockItem } from "@/store/slices/adminMarinasSlice";
import type { SlipPlannerBerth, SlipPlannerStatus } from "@shared/slipStudio";
import { plannerBarPercent } from "@shared/slipPlanner";
import { formatFeetFromMeters } from "@shared/units";
import { resolveMarinaCurrencyCode } from "@shared/marinaCurrency";
import { formatDashboardCurrencyPrecise } from "@/i18n/format";
import { useAppLocale } from "@/i18n/useAppLocale";
import { cn } from "@/lib/utils";

const addDaysIso = (iso: string, days: number) => {
  const d = new Date(`${iso.slice(0, 10)}T12:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

const statusTone: Record<SlipPlannerStatus, string> = {
  open_fit: "bg-accent/40 border-accent text-foreground",
  open_tight: "bg-primary/15 border-primary/40 text-foreground",
  open_nofit: "bg-muted border-border text-muted-foreground",
  booked: "bg-secondary border-border text-muted-foreground",
  blocked: "bg-destructive/10 border-destructive/40 text-destructive",
  inactive: "bg-muted/50 border-dashed border-border text-muted-foreground",
};

interface SlipStudioPlannerProps {
  marinaId: number;
  docks: MarinaDockItem[];
  currencyCode?: string;
  selectedSlipId: number | null;
  onSelectSlip: (slipId: number) => void;
  onPlaceOnMap?: (slipId: number) => void;
}

export default function SlipStudioPlanner({
  marinaId,
  docks,
  currencyCode = "USD",
  selectedSlipId,
  onSelectSlip,
  onPlaceOnMap,
}: SlipStudioPlannerProps) {
  const { t, appLocale } = useAppLocale();
  const dispatch = useAppDispatch();
  const { planner, plannerLoading, plannerError } = useAppSelector(
    (s) => s.adminSlips,
  );

  const today = new Date().toISOString().slice(0, 10);
  const [checkIn, setCheckIn] = useState(today);
  const [checkOut, setCheckOut] = useState(addDaysIso(today, 3));
  const [lengthFt, setLengthFt] = useState("");
  const [beamFt, setBeamFt] = useState("");
  const [dockId, setDockId] = useState<string>("all");
  const [berthType, setBerthType] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("open");

  const currency = resolveMarinaCurrencyCode(currencyCode);
  const formatPrice = (value: number) =>
    formatDashboardCurrencyPrecise(value, appLocale, currency);

  const runSearch = () => {
    if (!marinaId || !checkIn || !checkOut) return;
    void dispatch(
      fetchSlipPlanner({
        marinaId,
        checkIn,
        checkOut,
        lengthFt: lengthFt.trim() ? Number(lengthFt) : null,
        beamFt: beamFt.trim() ? Number(beamFt) : null,
        dockId: dockId === "all" ? null : Number(dockId),
        berthType: berthType === "all" ? null : berthType,
      }),
    );
  };

  useEffect(() => {
    runSearch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [marinaId]);

  const maxLen = useMemo(() => {
    const rows = planner?.berths || [];
    return Math.max(...rows.map((b) => Number(b.lengthMeters) || 0), 1);
  }, [planner?.berths]);

  const filtered = useMemo(() => {
    const rows = planner?.berths || [];
    if (statusFilter === "all") return rows;
    if (statusFilter === "open") {
      return rows.filter((b) =>
        b.status === "open_fit" ||
        b.status === "open_tight" ||
        b.status === "open_nofit",
      );
    }
    return rows.filter((b) => b.status === statusFilter);
  }, [planner?.berths, statusFilter]);

  const grouped = useMemo(() => {
    const map = new Map<string, SlipPlannerBerth[]>();
    for (const berth of filtered) {
      const key = berth.dockName || t("admin.slips.docks.unassigned");
      const list = map.get(key) || [];
      list.push(berth);
      map.set(key, list);
    }
    return [...map.entries()];
  }, [filtered, t]);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-card p-3 space-y-3">
        <div className="flex flex-wrap items-end gap-2">
          <div>
            <label className="text-[11px] text-muted-foreground">
              {t("admin.slips.planner.checkIn")}
            </label>
            <Input
              type="date"
              className="h-9 w-[150px]"
              value={checkIn}
              onChange={(e) => setCheckIn(e.target.value)}
            />
          </div>
          <div>
            <label className="text-[11px] text-muted-foreground">
              {t("admin.slips.planner.checkOut")}
            </label>
            <Input
              type="date"
              className="h-9 w-[150px]"
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
            />
          </div>
          <div>
            <label className="text-[11px] text-muted-foreground">
              {t("admin.slips.planner.lengthFt")}
            </label>
            <Input
              type="number"
              min="0"
              step="0.1"
              className="h-9 w-[100px]"
              placeholder="40"
              value={lengthFt}
              onChange={(e) => setLengthFt(e.target.value)}
            />
          </div>
          <div>
            <label className="text-[11px] text-muted-foreground">
              {t("admin.slips.planner.beamFt")}
            </label>
            <Input
              type="number"
              min="0"
              step="0.1"
              className="h-9 w-[100px]"
              placeholder="12"
              value={beamFt}
              onChange={(e) => setBeamFt(e.target.value)}
            />
          </div>
          <div>
            <label className="text-[11px] text-muted-foreground">
              {t("admin.slips.planner.dock")}
            </label>
            <Select value={dockId} onValueChange={setDockId}>
              <SelectTrigger className="h-9 w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("admin.slips.planner.allDocks")}</SelectItem>
                {docks.map((d) => (
                  <SelectItem key={d.id} value={String(d.id)}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-[11px] text-muted-foreground">
              {t("admin.slips.planner.type")}
            </label>
            <Select value={berthType} onValueChange={setBerthType}>
              <SelectTrigger className="h-9 w-[130px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("admin.slips.planner.allTypes")}</SelectItem>
                <SelectItem value="fixed">{t("admin.slips.berthTypes.fixed")}</SelectItem>
                <SelectItem value="floating">
                  {t("admin.slips.berthTypes.floating")}
                </SelectItem>
                <SelectItem value="mooring">
                  {t("admin.slips.berthTypes.mooring")}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button type="button" className="h-9" onClick={runSearch}>
            <Search className="mr-1.5 h-3.5 w-3.5" />
            {t("admin.slips.planner.findRoom")}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground flex items-center gap-1.5">
          <CalendarRange className="h-3.5 w-3.5" />
          {t("admin.slips.planner.hint")}
        </p>
      </div>

      {planner?.summary ? (
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["open", "openFit", planner.summary.openFit + planner.summary.openTight],
              ["open_fit", "openFit", planner.summary.openFit],
              ["open_tight", "openTight", planner.summary.openTight],
              ["booked", "booked", planner.summary.booked],
              ["blocked", "blocked", planner.summary.blocked],
            ] as const
          ).map(([key, labelKey, count]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={cn(
                "rounded-full border px-2.5 py-1 text-xs transition-colors",
                statusFilter === key
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-border bg-card text-muted-foreground hover:bg-muted/40",
              )}
            >
              {t(`admin.slips.planner.summary.${labelKey}`)} · {count}
            </button>
          ))}
        </div>
      ) : null}

      {plannerError ? (
        <p className="text-sm text-destructive">{plannerError}</p>
      ) : null}

      {plannerLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Shimmer key={i} className="h-14 w-full rounded-lg" />
          ))}
        </div>
      ) : (
        <div className="space-y-5">
          {grouped.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">
              <Ship className="mx-auto mb-2 h-6 w-6 opacity-50" />
              {t("admin.slips.planner.empty")}
            </div>
          ) : (
            grouped.map(([dock, berths]) => (
              <div key={dock} className="space-y-2">
                <h3 className="text-sm font-semibold text-foreground">{dock}</h3>
                <div className="space-y-1.5">
                  {berths.map((berth) => {
                    const selected = selectedSlipId === berth.slipId;
                    const widthPct = plannerBarPercent(
                      berth.lengthMeters,
                      maxLen,
                    );
                    return (
                      <button
                        key={berth.slipId}
                        type="button"
                        onClick={() => onSelectSlip(berth.slipId)}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left transition-colors",
                          statusTone[berth.status],
                          selected && "ring-2 ring-primary",
                        )}
                      >
                        <div
                          className="h-8 rounded-md bg-foreground/10 border border-border/60 flex items-center px-2 min-w-[4rem]"
                          style={{ width: `${widthPct}%`, maxWidth: "55%" }}
                        >
                          <span className="text-xs font-semibold truncate">
                            {berth.slipNumber}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="outline" className="text-[10px]">
                              {t(`admin.slips.planner.status.${berth.status}`)}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {formatFeetFromMeters(berth.lengthMeters || 0)} ×{" "}
                              {formatFeetFromMeters(berth.widthMeters || 0)}
                            </span>
                            <span className="text-xs font-medium">
                              {formatPrice(berth.effectivePricePerDay)}
                              {t("admin.slips.list.perDay")}
                            </span>
                          </div>
                          {berth.booking ? (
                            <p className="text-[11px] text-muted-foreground truncate">
                              {berth.booking.guestName ||
                                t("admin.slips.planner.guest")}{" "}
                              · {berth.booking.checkInDate} →{" "}
                              {berth.booking.checkOutDate}
                            </p>
                          ) : null}
                        </div>
                        {onPlaceOnMap &&
                        (berth.status === "open_fit" ||
                          berth.status === "open_tight") ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-8 shrink-0"
                            onClick={(e) => {
                              e.stopPropagation();
                              onPlaceOnMap(berth.slipId);
                            }}
                          >
                            {t("admin.slips.planner.showOnMap")}
                          </Button>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
