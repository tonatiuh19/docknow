import { motion } from "framer-motion";
import { Inbox, Search, UserRound } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppLocale } from "@/i18n/useAppLocale";
import { cn } from "@/lib/utils";
import type { ConversationSummary } from "@shared/conversations";
import { relativeTime } from "@/components/conversations/relativeTime";
import type { InboxFilter } from "@/store/slices/conversationsSlice";

export const INBOX_FILTERS: InboxFilter[] = ["all", "unread", "mine", "unassigned", "inquiries", "snoozed", "closed"];
/** DockNow staff (platform) view across every marina. */
export const PLATFORM_INBOX_FILTERS: InboxFilter[] = ["all", "reported", "closed"];

export function ConversationAvatar({ name, src, size = "md" }: { name: string; src?: string | null; size?: "sm" | "md" }) {
  const initials = (name || "?")
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
  const cls = size === "sm" ? "h-8 w-8 text-xs" : "h-11 w-11 text-sm";
  return src ? (
    <img src={src} alt="" className={cn("shrink-0 rounded-full object-cover", cls)} />
  ) : (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary/60 font-semibold text-primary-foreground",
        cls,
      )}
    >
      {initials || <UserRound className="h-4 w-4" />}
    </span>
  );
}

interface InboxListProps {
  conversations: ConversationSummary[];
  counts: Partial<Record<InboxFilter, number>>;
  filter: InboxFilter;
  onFilter: (f: InboxFilter) => void;
  search: string;
  onSearch: (q: string) => void;
  selectedId: number | null;
  onSelect: (id: number) => void;
  loading: boolean;
  typing: Record<number, { name: string; at: number }>;
  /** Defaults to the marina inbox filters. */
  filters?: InboxFilter[];
  /** Show the marina name on each row (platform view). */
  showMarina?: boolean;
}

export default function InboxList({
  conversations,
  counts,
  filter,
  onFilter,
  search,
  onSearch,
  selectedId,
  onSelect,
  loading,
  typing,
  filters = INBOX_FILTERS,
  showMarina = false,
}: InboxListProps) {
  const { t, appLocale } = useAppLocale();
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="space-y-3 border-b border-border p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder={t("admin.conv.search")}
            className="h-10 rounded-full pl-9"
          />
        </div>
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none]">
          {filters.map((f) => {
            const n = counts[f];
            return (
              <button
                key={f}
                type="button"
                onClick={() => onFilter(f)}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition",
                  filter === f ? "bg-primary text-primary-foreground shadow" : "bg-muted text-muted-foreground hover:text-foreground",
                )}
              >
                {t(`admin.conv.filters.${f}`)}
                {!!n && f !== "closed" && (
                  <span
                    className={cn(
                      "rounded-full px-1.5 text-[10px]",
                      filter === f
                        ? "bg-primary-foreground/20"
                        : f === "unread" || f === "reported"
                          ? "bg-destructive text-destructive-foreground" : "bg-background",
                    )}
                  >
                    {n}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {loading && !conversations.length ? (
          <div className="space-y-1 p-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 p-3">
                <Skeleton className="h-11 w-11 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-1/2" />
                  <Skeleton className="h-3 w-4/5" />
                </div>
              </div>
            ))}
          </div>
        ) : !conversations.length ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Inbox className="h-7 w-7" />
            </span>
            <p className="text-sm font-semibold">{t("admin.conv.emptyTitle")}</p>
            <p className="max-w-[16rem] text-xs text-muted-foreground">{t("admin.conv.emptyBody")}</p>
          </div>
        ) : (
          <ul className="p-1.5">
            {conversations.map((c, i) => {
              const unread = c.unreadCount > 0;
              const isTyping = !!typing[c.id] && Date.now() - typing[c.id].at < 6000;
              return (
                <motion.li
                  key={c.id}
                  layout
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i, 10) * 0.02 }}
                >
                  <button
                    type="button"
                    onClick={() => onSelect(c.id)}
                    className={cn(
                      "group flex w-full items-start gap-3 rounded-2xl p-3 text-left transition",
                      selectedId === c.id ? "bg-primary/10" : "hover:bg-muted/70",
                    )}
                  >
                    <div className="relative">
                      <ConversationAvatar name={c.guestName} src={c.guestAvatar} />
                      {unread && (
                        <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-background bg-destructive" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className={cn("truncate text-sm", unread ? "font-bold text-foreground" : "font-semibold text-foreground/90")}>
                          {c.guestName}
                        </p>
                        <span className={cn("shrink-0 text-[11px]", unread ? "font-semibold text-primary" : "text-muted-foreground")}>
                          {relativeTime(c.lastMessageAt, appLocale)}
                        </span>
                      </div>
                      <p
                        className={cn(
                          "mt-0.5 line-clamp-1 text-[13px]",
                          isTyping ? "italic text-primary" : unread ? "font-medium text-foreground" : "text-muted-foreground",
                        )}
                      >
                        {isTyping
                          ? t("conversations.common.someoneTyping")
                          : `${c.lastSenderType && c.lastSenderType !== "guest" ? `${t("conversations.common.you")}: ` : ""}${c.lastMessagePreview || ""}`}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1">
                        {showMarina && (
                          <span className="max-w-[9rem] truncate rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold text-secondary-foreground">
                            {c.marinaName}
                          </span>
                        )}
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                            c.bookingId ? "bg-primary/10 text-primary" : "bg-accent/15 text-foreground",
                          )}
                        >
                          {c.bookingId ? `#${c.bookingId}` : t("admin.conv.inquiry")}
                        </span>
                        {c.checkIn && (
                          <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
                            {new Intl.DateTimeFormat(appLocale, { month: "short", day: "numeric" }).format(new Date(`${c.checkIn}T12:00:00`))}
                            {c.checkOut &&
                              ` – ${new Intl.DateTimeFormat(appLocale, { month: "short", day: "numeric" }).format(new Date(`${c.checkOut}T12:00:00`))}`}
                          </span>
                        )}
                        {c.status === "snoozed" && (
                          <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">{t("admin.conv.filters.snoozed")}</span>
                        )}
                        {c.assignedHostName && (
                          <span className="ml-auto truncate text-[10px] text-muted-foreground">→ {c.assignedHostName.split(" ")[0]}</span>
                        )}
                      </div>
                    </div>
                  </button>
                </motion.li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
