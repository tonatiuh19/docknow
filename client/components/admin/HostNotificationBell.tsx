import { useState } from "react";
import { Link } from "react-router-dom";
import { Bell, CheckCheck } from "lucide-react";
import { NotificationInboxSkeleton } from "@/components/ui/page-skeletons";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  fetchHostNotifications,
  markHostNotificationsRead,
} from "@/store/slices/hostNotificationsSlice";
import { useAppLocale } from "@/i18n/useAppLocale";

export default function HostNotificationBell({
  compact = false,
  variant = "default",
}: {
  compact?: boolean;
  variant?: "default" | "sidebar";
}) {
  const { t, formatAdminDateTime } = useAppLocale();
  const dispatch = useAppDispatch();
  const { inbox, unreadCount, inboxLoading } = useAppSelector(
    (state) => state.hostNotifications,
  );
  const [open, setOpen] = useState(false);

  const triggerClassName =
    variant === "sidebar"
      ? "relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white/45 transition-colors hover:bg-white/[0.06] hover:text-white"
      : compact
        ? "relative p-2 rounded-lg hover:bg-white/[0.08] text-slate-300 transition-colors"
        : "relative flex items-center justify-center w-9 h-9 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors";

  const badgeClassName =
    variant === "sidebar"
      ? "absolute -top-1 -right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold leading-none text-destructive-foreground"
      : "absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground flex items-center justify-center";

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) dispatch(fetchHostNotifications());
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          className={triggerClassName}
          aria-label={t("admin.notifications.ariaLabel")}
        >
          <Bell className="h-[18px] w-[18px]" strokeWidth={1.75} />
          {unreadCount > 0 && (
            <span className={badgeClassName}>
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-[min(100vw-2rem,22rem)] p-0 overflow-hidden"
      >
        <div className="flex items-center justify-between px-3 py-2.5 border-b border-border">
          <div className="text-sm font-semibold text-foreground">
            {t("admin.notifications.title")}
          </div>
          <button
            type="button"
            onClick={() => {
              if (unreadCount <= 0) return;
              dispatch(markHostNotificationsRead({ all: true }));
            }}
            disabled={unreadCount <= 0}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground disabled:opacity-40"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            {t("admin.notifications.markAllRead")}
          </button>
        </div>
        <div className="max-h-80 overflow-y-auto">
          {inboxLoading && inbox.length === 0 ? (
            <NotificationInboxSkeleton rows={4} />
          ) : inbox.length === 0 ? (
            <div className="px-3 py-8 text-center text-sm text-muted-foreground">
              {t("admin.notifications.empty")}
            </div>
          ) : (
            inbox.map((n) => {
              const inner = (
                <div
                  className={[
                    "px-3 py-2.5 border-b border-border/60 last:border-0 transition-colors",
                    n.read_at
                      ? "bg-background"
                      : "bg-primary/[0.04] hover:bg-primary/[0.07]",
                  ].join(" ")}
                >
                  <div className="text-[13px] font-semibold text-foreground leading-snug">
                    {n.title}
                  </div>
                  {n.body && (
                    <div className="text-[12px] text-muted-foreground mt-0.5 line-clamp-2">
                      {n.body}
                    </div>
                  )}
                  <div className="text-[10px] text-muted-foreground mt-1">
                    {formatAdminDateTime(n.created_at)}
                  </div>
                </div>
              );

              if (n.link_url) {
                return (
                  <Link
                    key={n.id}
                    to={n.link_url}
                    onClick={() => {
                      dispatch(markHostNotificationsRead({ ids: [n.id] }));
                      setOpen(false);
                    }}
                  >
                    {inner}
                  </Link>
                );
              }

              return <div key={n.id}>{inner}</div>;
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
