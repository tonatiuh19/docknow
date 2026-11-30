import { useEffect, useMemo, useState } from "react";
import {
  addDays,
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  Image as ImageIcon,
  Megaphone,
  Video,
} from "lucide-react";
import type { MarketingCalendarEvent, MarketingPostStatus } from "@shared/marketing";
import { AdminCalendarSkeleton } from "@/components/admin/AdminSkeletons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAppLocale } from "@/i18n/useAppLocale";
import { dateFnsLocaleFor } from "@/i18n/format";

export type MarketingCalendarViewMode = "day" | "week" | "month";

type MarketingPostsCalendarProps = {
  viewMode: MarketingCalendarViewMode;
  onViewModeChange: (mode: MarketingCalendarViewMode) => void;
  cursorDate: Date;
  onCursorDateChange: (date: Date) => void;
  visibleDays: Date[];
  eventsByDay: Map<string, MarketingCalendarEvent[]>;
  loading?: boolean;
  onSelectPost: (postId: number) => void;
  onPrev: () => void;
  onNext: () => void;
  periodLabel: string;
  focusDay?: Date;
};

const WEEKDAY_KEYS = [
  "mon",
  "tue",
  "wed",
  "thu",
  "fri",
  "sat",
  "sun",
] as const;

function marketingStatusClasses(status: MarketingPostStatus): string {
  switch (status) {
    case "published":
      return "border-primary/25 bg-primary/10 text-primary hover:bg-primary/15";
    case "scheduled":
    case "publishing":
      return "border-primary/20 bg-primary/[0.06] text-primary hover:bg-primary/10";
    case "pending_approval":
      return "border-accent/30 bg-accent/10 text-accent hover:bg-accent/15";
    case "failed":
      return "border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/15";
    case "cancelled":
      return "border-border bg-muted text-muted-foreground line-through opacity-70";
    case "draft":
    default:
      return "border-border bg-secondary text-secondary-foreground hover:bg-secondary/80";
  }
}

function occupancyTone(count: number): string {
  if (count >= 5) return "bg-primary/12";
  if (count >= 3) return "bg-primary/8";
  if (count >= 1) return "bg-primary/[0.04]";
  return "";
}

function MiniMonthNavigator({
  cursorDate,
  focusedDay,
  eventsByDay,
  onSelectDay,
  onMonthChange,
}: {
  cursorDate: Date;
  focusedDay: Date;
  eventsByDay: Map<string, MarketingCalendarEvent[]>;
  onSelectDay: (day: Date) => void;
  onMonthChange: (date: Date) => void;
}) {
  const { t, appLocale } = useAppLocale();
  const dateFnsLocale = dateFnsLocaleFor(appLocale);
  const weekdayLabels = WEEKDAY_KEYS.map((key) =>
    t(`admin.marketing.calendar.weekdays.${key}`),
  );

  const monthStart = startOfMonth(cursorDate);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const gridEnd = endOfWeek(endOfMonth(cursorDate), { weekStartsOn: 1 });
  const days: Date[] = [];
  let current = gridStart;
  while (current <= gridEnd) {
    days.push(current);
    current = addDays(current, 1);
  }

  return (
    <div className="rounded-xl border border-border bg-background/60 p-3">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-semibold text-foreground">
          {format(cursorDate, "MMMM yyyy", { locale: dateFnsLocale })}
        </p>
        <div className="flex gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => onMonthChange(subMonths(cursorDate, 1))}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => onMonthChange(addMonths(cursorDate, 1))}
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {weekdayLabels.map((label) => (
          <span
            key={label}
            className="pb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground"
          >
            {label.slice(0, 1)}
          </span>
        ))}
        {days.map((day) => {
          const key = format(day, "yyyy-MM-dd");
          const eventCount = (eventsByDay.get(key) || []).length;
          const isToday = isSameDay(day, new Date());
          const isFocused = isSameDay(day, focusedDay);
          const inMonth = isSameMonth(day, cursorDate);

          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectDay(day)}
              className={cn(
                "relative flex h-8 w-full items-center justify-center rounded-lg text-xs font-medium transition-colors",
                !inMonth && "text-muted-foreground/50",
                inMonth && "text-foreground",
                isToday && "ring-1 ring-primary/40",
                isFocused && "bg-primary text-primary-foreground shadow-sm",
                !isFocused && "hover:bg-muted",
              )}
            >
              {format(day, "d")}
              {eventCount > 0 && !isFocused && (
                <span className="absolute bottom-0.5 left-1/2 flex -translate-x-1/2 gap-0.5">
                  {Array.from({ length: Math.min(eventCount, 3) }).map((_, i) => (
                    <span
                      key={i}
                      className="h-1 w-1 rounded-full bg-primary/70"
                    />
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function EventChip({
  event,
  viewMode,
  onSelectPost,
}: {
  event: MarketingCalendarEvent;
  viewMode: MarketingCalendarViewMode;
  onSelectPost: (postId: number) => void;
}) {
  const { t } = useAppLocale();

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={(e) => {
        e.stopPropagation();
        onSelectPost(event.postId);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.stopPropagation();
          onSelectPost(event.postId);
        }
      }}
      className={cn(
        "group relative overflow-hidden rounded-lg border px-2 py-1.5 text-left transition-all cursor-pointer",
        marketingStatusClasses(event.status),
        viewMode === "week" && "py-2",
      )}
      title={event.label}
    >
      <div className="flex items-start gap-1.5">
        <Megaphone className="mt-0.5 h-3 w-3 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] font-semibold leading-tight">
            {event.label}
          </p>
          <div className="mt-0.5 flex flex-wrap items-center gap-1">
            {event.networks.slice(0, 3).map((net) => (
              <Badge
                key={net}
                variant="outline"
                className="h-4 px-1 text-[9px] capitalize border-border/60"
              >
                {t(`admin.marketing.networks.${net}.short`)}
              </Badge>
            ))}
            {event.hasImage && (
              <ImageIcon className="h-3 w-3 opacity-70" />
            )}
            {event.hasVideo && <Video className="h-3 w-3 opacity-70" />}
            {event.totalEngagement > 0 && (
              <span className="inline-flex items-center gap-0.5 text-[9px] font-medium opacity-80">
                <Heart className="h-2.5 w-2.5" />
                {event.totalEngagement}
              </span>
            )}
          </div>
          {event.status === "pending_approval" && (
            <span className="mt-0.5 inline-block text-[9px] font-semibold uppercase tracking-wide text-accent">
              {t("admin.marketing.calendar.needsApproval")}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function AgendaRow({
  event,
  onSelectPost,
}: {
  event: MarketingCalendarEvent;
  onSelectPost: (id: number) => void;
}) {
  const { t } = useAppLocale();

  return (
    <button
      type="button"
      onClick={() => onSelectPost(event.postId)}
      className={cn(
        "w-full rounded-lg border px-2.5 py-2 text-left transition-colors cursor-pointer",
        marketingStatusClasses(event.status),
      )}
    >
      <p className="truncate text-xs font-semibold">{event.label}</p>
      <div className="mt-1 flex flex-wrap items-center gap-1">
        {event.networks.map((net) => (
          <Badge
            key={net}
            variant="outline"
            className="h-4 px-1 text-[9px] capitalize"
          >
            {t(`admin.marketing.networks.${net}.short`)}
          </Badge>
        ))}
        {event.totalEngagement > 0 && (
          <span className="inline-flex items-center gap-0.5 text-[10px] opacity-80">
            <Heart className="h-3 w-3" />
            {event.totalEngagement}
          </span>
        )}
      </div>
      <Badge
        variant="outline"
        className="mt-1.5 h-5 px-1.5 text-[10px] capitalize"
      >
        {t(`admin.marketing.status.${event.status}`)}
      </Badge>
    </button>
  );
}

function DayAgendaPanel({
  day,
  eventsByDay,
  onSelectPost,
}: {
  day: Date;
  eventsByDay: Map<string, MarketingCalendarEvent[]>;
  onSelectPost: (id: number) => void;
}) {
  const { t, appLocale } = useAppLocale();
  const dateFnsLocale = dateFnsLocaleFor(appLocale);
  const key = format(day, "yyyy-MM-dd");
  const events = eventsByDay.get(key) || [];

  return (
    <div className="rounded-xl border border-border bg-background/60 p-3">
      <p className="text-sm font-semibold text-foreground">
        {format(day, "EEEE, MMM d", { locale: dateFnsLocale })}
      </p>
      <p className="mt-0.5 text-xs text-muted-foreground">
        {events.length === 0
          ? t("admin.marketing.calendar.noPosts")
          : t("admin.marketing.calendar.postCount", { count: events.length })}
      </p>
      {events.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          {t("admin.marketing.calendar.clearDay")}
        </p>
      ) : (
        <div className="mt-3 space-y-1.5">
          {events.map((event) => (
            <AgendaRow
              key={event.id}
              event={event}
              onSelectPost={onSelectPost}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function CalendarLegend() {
  const { t } = useAppLocale();

  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
      <span className="flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-sm border border-primary/25 bg-primary/10" />
        {t("admin.marketing.calendar.legend.published")}
      </span>
      <span className="flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-sm border border-accent/30 bg-accent/10" />
        {t("admin.marketing.calendar.legend.pending")}
      </span>
      <span className="flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-sm border border-border bg-secondary" />
        {t("admin.marketing.calendar.legend.draft")}
      </span>
      <span className="flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-sm border border-destructive/30 bg-destructive/10" />
        {t("admin.marketing.calendar.legend.failed")}
      </span>
    </div>
  );
}

export default function MarketingPostsCalendar({
  viewMode,
  onViewModeChange,
  cursorDate,
  onCursorDateChange,
  visibleDays,
  eventsByDay,
  loading,
  onSelectPost,
  onPrev,
  onNext,
  periodLabel,
  focusDay,
}: MarketingPostsCalendarProps) {
  const { t, appLocale } = useAppLocale();
  const dateFnsLocale = dateFnsLocaleFor(appLocale);
  const weekdayLabels = WEEKDAY_KEYS.map((key) =>
    t(`admin.marketing.calendar.weekdays.${key}`),
  );
  const [focusedDay, setFocusedDay] = useState(() => startOfDay(new Date()));

  useEffect(() => {
    if (focusDay) {
      setFocusedDay(startOfDay(focusDay));
    }
  }, [focusDay]);

  const handleSelectDay = (day: Date) => {
    setFocusedDay(startOfDay(day));
    onCursorDateChange(day);
  };

  const dayViewEvents = useMemo(() => {
    const key = format(focusedDay, "yyyy-MM-dd");
    return eventsByDay.get(key) || [];
  }, [eventsByDay, focusedDay]);

  if (loading) {
    return (
      <AdminCalendarSkeleton
        columns={viewMode === "day" ? 1 : 7}
        rows={viewMode === "month" ? 5 : 1}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-lg font-semibold text-foreground">{periodLabel}</p>
          <CalendarLegend />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-border bg-background p-1">
            {(["day", "week", "month"] as MarketingCalendarViewMode[]).map(
              (mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onViewModeChange(mode)}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-sm font-medium capitalize transition-colors",
                    viewMode === mode
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t(`admin.marketing.calendar.viewMode.${mode}`)}
                </button>
              ),
            )}
          </div>
          <Button variant="outline" size="icon" onClick={onPrev}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              const today = new Date();
              onCursorDateChange(today);
              setFocusedDay(startOfDay(today));
            }}
          >
            {t("admin.marketing.calendar.today")}
          </Button>
          <Button variant="outline" size="icon" onClick={onNext}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0">
          <AnimatePresence mode="wait">
            {viewMode === "day" ? (
              <motion.div
                key="day-view"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="space-y-3 rounded-xl border border-border bg-card p-4"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-base font-semibold text-foreground">
                      {format(focusedDay, "EEEE, MMMM d, yyyy", {
                        locale: dateFnsLocale,
                      })}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {t("admin.marketing.calendar.dayView.scheduled", {
                        count: dayViewEvents.length,
                      })}
                    </p>
                  </div>
                  {isSameDay(focusedDay, new Date()) && (
                    <Badge
                      variant="outline"
                      className="border-primary/30 text-primary"
                    >
                      {t("admin.marketing.calendar.today")}
                    </Badge>
                  )}
                </div>
                {dayViewEvents.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border py-12 text-center">
                    <Megaphone className="mx-auto h-8 w-8 text-muted-foreground/40" />
                    <p className="mt-3 text-sm font-medium text-foreground">
                      {t("admin.marketing.calendar.dayView.emptyTitle")}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {t("admin.marketing.calendar.dayView.emptyDescription")}
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {dayViewEvents.map((event) => (
                      <AgendaRow
                        key={event.id}
                        event={event}
                        onSelectPost={onSelectPost}
                      />
                    ))}
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div
                key={`${viewMode}-grid`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="overflow-x-auto rounded-xl border border-border bg-card shadow-sm"
              >
                <div className="grid grid-cols-7 border-b border-border bg-muted/30 min-w-[640px]">
                  {weekdayLabels.map((label) => (
                    <div
                      key={label}
                      className="px-3 py-2.5 text-center text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
                    >
                      {label}
                    </div>
                  ))}
                </div>
                <div className="grid min-w-[640px] grid-cols-7">
                  {visibleDays.map((day) => {
                    const key = format(day, "yyyy-MM-dd");
                    const events = eventsByDay.get(key) || [];
                    const isCurrentMonth =
                      format(day, "MM") === format(cursorDate, "MM");
                    const isToday = isSameDay(day, new Date());
                    const isFocused = isSameDay(day, focusedDay);

                    return (
                      <div
                        key={key}
                        role="button"
                        tabIndex={0}
                        onClick={() => setFocusedDay(startOfDay(day))}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setFocusedDay(startOfDay(day));
                          }
                        }}
                        className={cn(
                          "flex min-h-[120px] flex-col border-b border-r border-border p-2 transition-colors sm:min-h-[140px]",
                          viewMode === "week" && "min-h-[180px] sm:min-h-[220px]",
                          viewMode === "month" &&
                            !isCurrentMonth &&
                            "bg-muted/20",
                          occupancyTone(viewMode === "month" ? events.length : 0),
                          isToday && "ring-1 ring-inset ring-primary/25",
                          isFocused && "bg-primary/[0.06]",
                          "cursor-pointer hover:bg-muted/40",
                        )}
                      >
                        <div className="mb-2 flex items-center justify-between gap-1">
                          <span
                            className={cn(
                              "inline-flex h-7 min-w-7 items-center justify-center rounded-full text-xs font-semibold",
                              isToday
                                ? "bg-primary text-primary-foreground"
                                : isFocused
                                  ? "bg-foreground text-background"
                                  : "text-foreground",
                              viewMode === "month" &&
                                !isCurrentMonth &&
                                !isToday &&
                                "text-muted-foreground",
                            )}
                          >
                            {format(day, "d")}
                          </span>
                          {events.length > 0 && (
                            <Badge
                              variant="secondary"
                              className="h-5 px-1.5 text-[10px]"
                            >
                              {events.length}
                            </Badge>
                          )}
                        </div>

                        <div className="flex flex-1 flex-col gap-1 overflow-hidden">
                          {events
                            .slice(0, viewMode === "week" ? 6 : 3)
                            .map((event) => (
                              <EventChip
                                key={event.id}
                                event={event}
                                viewMode={viewMode}
                                onSelectPost={onSelectPost}
                              />
                            ))}
                          {events.length > (viewMode === "week" ? 6 : 3) && (
                            <button
                              type="button"
                              className="text-left text-[10px] font-medium text-primary hover:underline"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSelectDay(day);
                                onViewModeChange("day");
                              }}
                            >
                              {t("admin.marketing.calendar.more", {
                                count:
                                  events.length -
                                  (viewMode === "week" ? 6 : 3),
                              })}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <aside className="space-y-3 xl:sticky xl:top-4 xl:self-start">
          <MiniMonthNavigator
            cursorDate={cursorDate}
            focusedDay={focusedDay}
            eventsByDay={eventsByDay}
            onSelectDay={handleSelectDay}
            onMonthChange={onCursorDateChange}
          />
          <DayAgendaPanel
            day={focusedDay}
            eventsByDay={eventsByDay}
            onSelectPost={onSelectPost}
          />
        </aside>
      </div>
    </div>
  );
}
