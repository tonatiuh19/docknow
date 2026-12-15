import { useMemo, useState } from "react";
import type { DateRange } from "react-day-picker";
import { es as esLocale, enUS } from "date-fns/locale";
import { CalendarDays, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-mobile";
import { useGuestLocale } from "@/i18n/useGuestLocale";
import { fromIsoDay, toIsoDay } from "@/lib/discoverFilters";
import { cn } from "@/lib/utils";

interface DateRangeFieldProps {
  checkIn: string;
  checkOut: string;
  onChange: (checkIn: string, checkOut: string) => void;
  className?: string;
}

/**
 * One range picker instead of two native date inputs: past days are disabled, check-out is always
 * after check-in, and a lone check-in says why availability isn't applied yet.
 */
export default function DateRangeField({ checkIn, checkOut, onChange, className }: DateRangeFieldProps) {
  const { t, appLocale } = useGuestLocale();
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const from = fromIsoDay(checkIn);
  const to = fromIsoDay(checkOut);
  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const day = (d: Date) => new Intl.DateTimeFormat(appLocale, { month: "short", day: "numeric" }).format(d);
  const nights = from && to ? Math.round((to.getTime() - from.getTime()) / 86_400_000) : 0;
  const label = from ? `${day(from)} – ${to ? day(to) : "…"}` : "";

  const select = (range: DateRange | undefined) => {
    const nextFrom = range?.from;
    const nextTo = range?.to && nextFrom && range.to > nextFrom ? range.to : undefined;
    onChange(nextFrom ? toIsoDay(nextFrom) : "", nextTo ? toIsoDay(nextTo) : "");
  };

  return (
    <div className={cn("relative", className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={t("site.discover.filters.dates")}
            className={cn(
              "flex h-12 w-full items-center gap-2.5 rounded-xl border bg-navy-50/50 pl-3 pr-10 text-left transition-all",
              "hover:border-primary/40 hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              label ? "border-primary/30 bg-primary/5" : "border-navy-100",
            )}
          >
            <CalendarDays className={cn("h-4 w-4 shrink-0", label ? "text-primary" : "text-muted-foreground")} />
            <span className="min-w-0 flex-1">
              {label ? (
                <>
                  <span className="block truncate text-sm font-semibold text-foreground">{label}</span>
                  <span className="block truncate text-[11px] leading-tight text-muted-foreground">
                    {nights > 0
                      ? t("site.discover.filters.datesField.nights", { count: nights })
                      : t("site.discover.filters.datesField.pickCheckOut")}
                  </span>
                </>
              ) : (
                <span className="block truncate text-sm text-muted-foreground">{t("site.discover.filters.datesField.placeholder")}</span>
              )}
            </span>
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" sideOffset={6} className="w-auto rounded-2xl p-0 shadow-2xl">
          <Calendar
            mode="range"
            selected={{ from, to }}
            onSelect={select}
            numberOfMonths={isMobile ? 1 : 2}
            defaultMonth={from ?? today}
            disabled={{ before: today }}
            locale={appLocale.startsWith("es") ? esLocale : enUS}
            initialFocus
          />
          <div className="flex items-center justify-between gap-3 border-t px-4 py-3">
            <p className="text-xs text-muted-foreground">
              {from && !to ? t("site.discover.filters.datesField.pickCheckOut") : nights > 0 ? t("site.discover.filters.datesField.nights", { count: nights }) : ""}
            </p>
            <div className="flex shrink-0 gap-2">
              <Button type="button" variant="ghost" size="sm" disabled={!from} onClick={() => onChange("", "")}>
                {t("site.discover.filters.datesField.clear")}
              </Button>
              <Button type="button" size="sm" onClick={() => setOpen(false)}>
                {t("site.discover.filters.datesField.done")}
              </Button>
            </div>
          </div>
        </PopoverContent>
      </Popover>
      {from && (
        <button
          type="button"
          onClick={() => onChange("", "")}
          aria-label={t("site.discover.filters.datesField.clear")}
          className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
