import { Badge } from "@/components/ui/badge";
import { useAppLocale } from "@/i18n/useAppLocale";
import type { SlipStudioOpsResponse } from "@shared/slipStudio";
import { cn } from "@/lib/utils";

interface SlipStudioLegendProps {
  summary: SlipStudioOpsResponse["summary"] | null;
  className?: string;
}

const swatch = (bg: string) => (
  <span
    className={cn("inline-block h-2.5 w-2.5 rounded-full ring-1 ring-border", bg)}
  />
);

export default function SlipStudioLegend({
  summary,
  className,
}: SlipStudioLegendProps) {
  const { t } = useAppLocale();

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-border/80 bg-card/80 px-3 py-2 text-xs text-muted-foreground backdrop-blur",
        className,
      )}
    >
      <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
        {swatch("bg-primary")}
        {t("admin.slips.legend.available")}
        {summary ? (
          <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
            {summary.available}
          </Badge>
        ) : null}
      </span>
      <span className="inline-flex items-center gap-1.5">
        {swatch("bg-secondary-foreground/80")}
        {t("admin.slips.legend.booked")}
        {summary ? (
          <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
            {summary.booked}
          </Badge>
        ) : null}
      </span>
      <span className="inline-flex items-center gap-1.5">
        {swatch("bg-muted-foreground")}
        {t("admin.slips.legend.blocked")}
        {summary ? (
          <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
            {summary.blocked}
          </Badge>
        ) : null}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="inline-block h-2.5 w-2.5 rounded-full ring-2 ring-destructive bg-transparent" />
        {t("admin.slips.legend.alertDanger")}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="inline-block h-2.5 w-2.5 rounded-full ring-2 ring-primary bg-transparent" />
        {t("admin.slips.legend.alertWarning")}
      </span>
      {summary && summary.alerts > 0 ? (
        <Badge variant="destructive" className="h-5 px-1.5 text-[10px]">
          {t("admin.slips.legend.alertsCount", { count: summary.alerts })}
        </Badge>
      ) : null}
    </div>
  );
}

/** Live-ops fill colors using brand-safe hex aligned to design tokens */
export const SLIP_OPS_FILL = {
  available: "#0284c7", // primary
  booked: "#0f172a", // near foreground
  blocked: "#64748b", // muted-foreground
  inactive: "#94a3b8",
} as const;

export const SLIP_ALERT_RING = {
  none: null,
  warning: "#0284c7",
  danger: "#dc2626", // destructive
} as const;

/**
 * Geo-map berth + hull styling per map status (Leaflet needs raw colors;
 * values mirror design tokens: primary, foreground, muted-foreground, card).
 */
export const BERTH_MAP_STYLE = {
  available: { fill: "#0284c7", opacity: 0.32, stroke: "#0284c7", dash: null },
  booked: { fill: "#0f172a", opacity: 0.18, stroke: "#0f172a", dash: null },
  arriving: { fill: "#0284c7", opacity: 0.22, stroke: "#0284c7", dash: null },
  departing: { fill: "#64748b", opacity: 0.18, stroke: "#64748b", dash: "4 3" },
  sublettable: { fill: "#0284c7", opacity: 0.12, stroke: "#0284c7", dash: "2 3" },
  blocked: { fill: "#64748b", opacity: 0.45, stroke: "#64748b", dash: "6 4" },
  inactive: { fill: "#94a3b8", opacity: 0.4, stroke: "#94a3b8", dash: "2 4" },
} as const;

export const BOAT_HULL_STYLE = {
  hullFill: "#ffffff",
  deckFill: "#e2e8f0",
  accentFill: "#0f172a",
  stroke: {
    booked: "#0f172a",
    arriving: "#0284c7",
    departing: "#64748b",
  },
} as const;

export const INFRA_STYLE = {
  pontoonFill: "#e2e8f0",
  pontoonStroke: "#94a3b8",
} as const;
