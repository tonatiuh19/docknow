import { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { useAppLocale } from "@/i18n/useAppLocale";
import { cn } from "@/lib/utils";

interface SlipStudioTimelineProps {
  /** Selected day, YYYY-MM-DD. */
  date: string;
  onDateChange: (date: string) => void;
  /** Days before / after today the scrubber covers. */
  daysBack?: number;
  daysForward?: number;
  loading?: boolean;
  className?: string;
}

const PLAY_INTERVAL_MS = 1400;

const todayIso = () => new Date().toISOString().slice(0, 10);

function shiftIso(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function diffDays(a: string, b: string): number {
  const ms =
    new Date(`${a}T00:00:00Z`).getTime() - new Date(`${b}T00:00:00Z`).getTime();
  return Math.round(ms / 86_400_000);
}

/**
 * Day scrubber for Slip Studio — drag to preview a day, release to load its
 * occupancy; play steps forward one day at a time so arrivals and
 * departures animate on the map.
 */
export default function SlipStudioTimeline({
  date,
  onDateChange,
  daysBack = 14,
  daysForward = 60,
  loading = false,
  className,
}: SlipStudioTimelineProps) {
  const { t, appLocale: locale } = useAppLocale();
  const today = todayIso();
  const offset = diffDays(date, today);
  const [preview, setPreview] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const dateRef = useRef(date);
  dateRef.current = date;

  const min = Math.min(-daysBack, offset);
  const max = Math.max(daysForward, offset);
  const shown = preview ?? offset;
  const shownIso = shiftIso(today, shown);

  const label = useMemo(() => {
    const d = new Date(`${shownIso}T00:00:00Z`);
    return d.toLocaleDateString(locale, {
      weekday: "short",
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
  }, [shownIso, locale]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      const next = shiftIso(dateRef.current, 1);
      if (diffDays(next, todayIso()) > max) {
        setPlaying(false);
        return;
      }
      onDateChange(next);
    }, PLAY_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [playing, max, onDateChange]);

  const relative =
    shown === 0
      ? t("admin.slips.timeline.today")
      : new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(
          shown,
          "day",
        );

  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-xl border border-border bg-card/90 px-3 py-2 backdrop-blur sm:flex-row sm:items-center sm:gap-3",
        className,
      )}
      title={t("admin.slips.timeline.hint")}
    >
      <div className="flex min-w-[9.5rem] items-center gap-2">
        <CalendarDays
          className={cn("h-4 w-4 text-primary", loading && "animate-pulse")}
        />
        <div className="leading-tight">
          <p className="text-sm font-semibold capitalize text-foreground">
            {label}
          </p>
          <p className="text-[11px] capitalize text-muted-foreground">
            {relative}
          </p>
        </div>
      </div>
      <div className="flex flex-1 items-center gap-1.5">
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="h-8 w-8 shrink-0"
          aria-label={t("admin.slips.timeline.prevDay")}
          onClick={() => onDateChange(shiftIso(date, -1))}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Slider
          className="flex-1"
          min={min}
          max={max}
          step={1}
          value={[shown]}
          aria-label={t("admin.slips.timeline.title")}
          onValueChange={([v]) => setPreview(v)}
          onValueCommit={([v]) => {
            setPreview(null);
            onDateChange(shiftIso(today, v));
          }}
        />
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="h-8 w-8 shrink-0"
          aria-label={t("admin.slips.timeline.nextDay")}
          onClick={() => onDateChange(shiftIso(date, 1))}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
      <div className="flex items-center gap-1.5">
        <Button
          type="button"
          size="sm"
          variant={playing ? "default" : "outline"}
          className="h-8"
          onClick={() => setPlaying((p) => !p)}
        >
          {playing ? (
            <Pause className="mr-1 h-3.5 w-3.5" />
          ) : (
            <Play className="mr-1 h-3.5 w-3.5" />
          )}
          {playing
            ? t("admin.slips.timeline.pause")
            : t("admin.slips.timeline.play")}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-8"
          disabled={offset === 0}
          onClick={() => {
            setPlaying(false);
            onDateChange(today);
          }}
        >
          {t("admin.slips.timeline.today")}
        </Button>
      </div>
    </div>
  );
}
