import { useEffect, useMemo, useState } from "react";
import { Anchor, Check, Search } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useAppLocale } from "@/i18n/useAppLocale";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchPlannerData } from "@/store/slices/berthPlannerSlice";
import { boatFitsBerth } from "@shared/slipBoatHull";
import type { PlannerSlip } from "@shared/marinaOps";

export interface PickedBerth {
  slipId: number;
  slipNumber: string;
}

type Availability = "free" | "sublet" | "taken" | "inactive";

/**
 * Berth picker grouped by dock: free / taken over the period, fit for the
 * boat and spare length — used by contracts and berth requests.
 */
export default function BerthPickerDialog({
  open,
  onOpenChange,
  marinaId,
  from,
  to,
  boat,
  selectedSlipId,
  onPick,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  marinaId: number;
  from: string;
  to: string;
  boat?: { lengthMeters?: number | null; widthMeters?: number | null };
  selectedSlipId?: number | null;
  onPick: (berth: PickedBerth) => void;
}) {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const { data, dataLoading } = useAppSelector((state) => state.berthPlanner);
  const [dock, setDock] = useState<string>("all");
  const [q, setQ] = useState("");

  useEffect(() => {
    if (open && from && to && to > from) {
      void dispatch(fetchPlannerData({ marinaId, from, to }));
    }
  }, [dispatch, open, marinaId, from, to]);

  const rows = useMemo(() => {
    if (!data) return [];
    return data.slips.map((slip: PlannerSlip) => {
      const occ = data.occupancy.filter((o) => o.slipId === slip.slipId);
      let availability: Availability = "free";
      if (!slip.isActive) availability = "inactive";
      else if (occ.some((o) => !o.sublettable)) availability = "taken";
      else if (occ.length) availability = "sublet";
      const fit = boatFitsBerth(
        { lengthMeters: boat?.lengthMeters, beamMeters: boat?.widthMeters },
        { lengthMeters: slip.lengthMeters, widthMeters: slip.widthMeters },
      );
      const spare =
        slip.lengthMeters != null && boat?.lengthMeters
          ? Math.round((slip.lengthMeters - boat.lengthMeters) * 100) / 100
          : null;
      return { slip, availability, fit, spare, dockKey: slip.dockName || t("admin.ops.berthPicker.noDock") };
    });
  }, [data, boat?.lengthMeters, boat?.widthMeters, t]);

  const docks = useMemo(() => {
    const map = new Map<string, { total: number; free: number }>();
    for (const r of rows) {
      const entry = map.get(r.dockKey) || { total: 0, free: 0 };
      entry.total += 1;
      if (r.availability !== "taken" && r.availability !== "inactive") entry.free += 1;
      map.set(r.dockKey, entry);
    }
    return [...map.entries()];
  }, [rows]);

  const visible = rows
    .filter((r) => dock === "all" || r.dockKey === dock)
    .filter((r) => !q || r.slip.slipNumber.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => {
      const rank = (x: typeof a) =>
        (x.availability === "free" || x.availability === "sublet" ? 0 : 2) +
        (x.fit === "nofit" ? 1 : 0);
      return rank(a) - rank(b) || a.slip.slipNumber.localeCompare(b.slip.slipNumber, undefined, { numeric: true });
    });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-4xl overflow-hidden p-0">
        <DialogHeader className="border-b border-border px-5 py-4">
          <DialogTitle className="flex items-center gap-2">
            <Anchor className="h-5 w-5 text-primary" />
            {t("admin.ops.berthPicker.title")}
          </DialogTitle>
          <DialogDescription>
            {t("admin.ops.berthPicker.subtitle", { from, to })}
          </DialogDescription>
          <div className="relative mt-2">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder={t("admin.ops.berthPicker.search")}
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
        </DialogHeader>
        <div className="grid max-h-[65vh] min-h-[320px] grid-cols-1 overflow-hidden md:grid-cols-[220px_1fr]">
          <aside className="flex gap-1 overflow-x-auto border-b border-border p-2 md:flex-col md:overflow-y-auto md:border-b-0 md:border-r">
            {[["all", { total: rows.length, free: rows.filter((r) => r.availability === "free" || r.availability === "sublet").length }] as const, ...docks].map(
              ([key, counts]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setDock(key)}
                  className={cn(
                    "flex shrink-0 items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors",
                    dock === key
                      ? "bg-primary/10 font-semibold text-primary"
                      : "text-foreground hover:bg-muted",
                  )}
                >
                  <span className="truncate">
                    {key === "all" ? t("admin.ops.berthPicker.allBerths") : key}
                  </span>
                  <span className="rounded-full bg-background px-2 text-xs text-muted-foreground">
                    {counts.free}/{counts.total}
                  </span>
                </button>
              ),
            )}
          </aside>
          <div className="overflow-y-auto">
            {dataLoading && !data ? (
              <p className="p-6 text-sm text-muted-foreground">{t("admin.ops.common.loading")}</p>
            ) : visible.length === 0 ? (
              <p className="p-6 text-sm text-muted-foreground">{t("admin.ops.common.noResults")}</p>
            ) : (
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-card text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2 text-left">{t("admin.ops.common.berth")}</th>
                    <th className="hidden px-4 py-2 text-left sm:table-cell">{t("admin.ops.berthPicker.dock")}</th>
                    <th className="px-4 py-2 text-left">{t("admin.ops.berthPicker.size")}</th>
                    <th className="px-4 py-2 text-left">{t("admin.ops.common.status")}</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map(({ slip, availability, fit, spare, dockKey }) => {
                    const pickable = availability === "free" || availability === "sublet";
                    const selected = selectedSlipId === slip.slipId;
                    return (
                      <tr
                        key={slip.slipId}
                        onClick={() => {
                          if (!pickable) return;
                          onPick({ slipId: slip.slipId, slipNumber: slip.slipNumber });
                          onOpenChange(false);
                        }}
                        className={cn(
                          "border-t border-border transition-colors",
                          pickable ? "cursor-pointer hover:bg-primary/5" : "opacity-50",
                          selected && "bg-primary/10",
                        )}
                      >
                        <td className="px-4 py-3 font-semibold text-foreground">
                          <span className="flex items-center gap-2">
                            {selected ? <Check className="h-4 w-4 text-primary" /> : null}
                            {slip.slipNumber}
                          </span>
                        </td>
                        <td className="hidden px-4 py-3 text-muted-foreground sm:table-cell">{dockKey}</td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {slip.lengthMeters ?? "—"} × {slip.widthMeters ?? "—"} m
                          {spare != null && pickable ? (
                            <span
                              className={cn(
                                "ml-2 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                                fit === "nofit"
                                  ? "bg-destructive/10 text-destructive"
                                  : "bg-primary/10 text-primary",
                              )}
                            >
                              {fit === "nofit"
                                ? t("admin.ops.berthPicker.tooSmall")
                                : t("admin.ops.berthPicker.spare", { meters: spare })}
                            </span>
                          ) : null}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                              availability === "free" && "bg-accent/15 text-primary",
                              availability === "sublet" && "bg-primary/10 text-primary",
                              availability === "taken" && "bg-secondary text-foreground",
                              availability === "inactive" && "bg-muted text-muted-foreground",
                            )}
                          >
                            {t(`admin.ops.berthPicker.availability.${availability}`)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
