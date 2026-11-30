import { useMemo, type ComponentType } from "react";
import {
  Wind,
  Waves,
  Thermometer,
  Eye,
  Cloud,
  Gauge,
  Droplets,
  Navigation,
  AlertTriangle,
  CheckCircle2,
  Compass,
} from "lucide-react";
import { AdminShimmer } from "@/components/admin/AdminSkeletons";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  deriveOperationalStatus,
  formatCelsius,
  formatKn,
  formatMeters,
  formatVisibilityKm,
  windDirectionLabel,
} from "@shared/marinaConditions";
import type { MarinaConditionsPayload } from "@shared/marinaConditions";
import { useAppLocale } from "@/i18n/useAppLocale";
import {
  buildLocalizedConditionsSummary,
  translateOperationalNote,
  translateWeatherCode,
} from "@/lib/marinaConditionsI18n";

function MetricTile({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-border/70 bg-background/60 p-3">
      <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </div>
      <p className="text-lg font-bold text-foreground">{value}</p>
      {hint && (
        <p className="mt-0.5 text-[11px] text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}

function statusStyles(status: "good" | "caution" | "alert") {
  switch (status) {
    case "good":
      return {
        badge: "bg-primary/10 text-primary border-primary/20",
        glow: "from-primary/10 via-transparent to-transparent",
        icon: CheckCircle2,
      };
    case "caution":
      return {
        badge: "bg-secondary text-secondary-foreground border-border",
        glow: "from-muted via-transparent to-transparent",
        icon: Compass,
      };
    default:
      return {
        badge: "bg-destructive/10 text-destructive border-destructive/20",
        glow: "from-destructive/10 via-transparent to-transparent",
        icon: AlertTriangle,
      };
  }
}

export default function MarinaConditionsPanel({
  data,
  loading,
  error,
}: {
  data: MarinaConditionsPayload | null;
  loading: boolean;
  error: string | null;
}) {
  const { t, formatAdminDateTime } = useAppLocale();

  const view = useMemo(() => {
    if (!data) return null;
    const { status, noteKeys } = deriveOperationalStatus(data.conditions);
    return {
      ...data,
      summary: buildLocalizedConditionsSummary(data.conditions, t),
      operationalStatus: status,
      operationalNoteKeys: noteKeys,
    };
  }, [data, t]);

  if (loading && !view) {
    return (
      <div
        className="overflow-hidden rounded-2xl border border-border bg-card p-5"
        role="status"
        aria-busy="true"
        aria-label={t("admin.conditions.loadingAria")}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <AdminShimmer className="h-4 w-32" />
            <AdminShimmer className="h-10 w-48" />
            <AdminShimmer className="h-4 w-64" />
          </div>
          <AdminShimmer className="h-8 w-28 rounded-full" />
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
          {Array.from({ length: 8 }).map((_, i) => (
            <AdminShimmer key={i} className="h-20 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (error && !view) {
    return (
      <div className="rounded-2xl border border-border bg-card p-5">
        <AdminErrorMessage error={error} />
      </div>
    );
  }

  if (!view) return null;

  const styles = statusStyles(view.operationalStatus);
  const StatusIcon = styles.icon;
  const locationLabel = [
    view.marina.city,
    view.marina.state,
    view.marina.country,
  ]
    .filter(Boolean)
    .join(", ");
  const unavailable = t("admin.conditions.unavailable");

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div
        className={cn(
          "pointer-events-none absolute inset-0 bg-gradient-to-br",
          styles.glow,
        )}
      />

      <div className="relative p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              {t("admin.conditions.title")}
            </p>
            <div className="mt-2 flex flex-wrap items-end gap-3">
              <p className="text-4xl font-bold tracking-tight text-foreground">
                {formatCelsius(view.conditions.temperatureC)}
              </p>
              <div className="pb-1">
                <p className="font-semibold text-foreground">
                  {translateWeatherCode(view.conditions.weatherCode, t)}
                </p>
                <p className="text-sm text-muted-foreground">{view.summary}</p>
              </div>
            </div>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
              <Navigation className="h-3.5 w-3.5" />
              {view.marina.name} · {locationLabel}
            </p>
          </div>

          <Badge
            variant="outline"
            className={cn("gap-1.5 px-3 py-1", styles.badge)}
          >
            <StatusIcon className="h-3.5 w-3.5" />
            {t(`status.operational.${view.operationalStatus}`)}
          </Badge>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
          <MetricTile
            icon={Wind}
            label={t("admin.conditions.metrics.wind")}
            value={formatKn(view.conditions.windSpeedKn)}
            hint={windDirectionLabel(view.conditions.windDirectionDeg)}
          />
          <MetricTile
            icon={Wind}
            label={t("admin.conditions.metrics.gusts")}
            value={formatKn(view.conditions.windGustsKn)}
          />
          <MetricTile
            icon={Waves}
            label={t("admin.conditions.metrics.waves")}
            value={formatMeters(view.conditions.waveHeightM)}
            hint={
              view.conditions.wavePeriodS != null
                ? t("admin.conditions.metrics.wavePeriod", {
                    seconds: view.conditions.wavePeriodS.toFixed(0),
                  })
                : undefined
            }
          />
          <MetricTile
            icon={Waves}
            label={t("admin.conditions.metrics.swell")}
            value={formatMeters(view.conditions.swellHeightM)}
          />
          <MetricTile
            icon={Thermometer}
            label={t("admin.conditions.metrics.seaTemp")}
            value={formatCelsius(view.conditions.seaSurfaceTempC)}
          />
          <MetricTile
            icon={Droplets}
            label={t("admin.conditions.metrics.humidity")}
            value={
              view.conditions.humidityPct != null
                ? t("admin.conditions.humidityUnit", {
                    value: Math.round(view.conditions.humidityPct),
                  })
                : unavailable
            }
          />
          <MetricTile
            icon={Eye}
            label={t("admin.conditions.metrics.visibility")}
            value={formatVisibilityKm(view.conditions.visibilityKm)}
          />
          <MetricTile
            icon={Gauge}
            label={t("admin.conditions.metrics.pressure")}
            value={
              view.conditions.pressureHpa != null
                ? t("admin.conditions.pressureUnit", {
                    value: Math.round(view.conditions.pressureHpa),
                  })
                : unavailable
            }
          />
        </div>

        <div className="mt-4 rounded-xl border border-border/70 bg-background/50 p-4">
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
            <Cloud className="h-4 w-4 text-primary" />
            {t("admin.conditions.operationsBrief")}
          </div>
          <ul className="space-y-1.5 text-sm text-muted-foreground">
            {view.operationalNoteKeys.map((noteKey) => (
              <li key={noteKey} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                {translateOperationalNote(noteKey, t)}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[11px] text-muted-foreground">
            {t("admin.conditions.updatedAt", {
              time: formatAdminDateTime(view.observedAt),
            })}
          </p>
        </div>
      </div>
    </div>
  );
}
