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
  fetchUserNotifications,
  markUserNotificationsRead,
} from "@/store/slices/notificationsSlice";
import { useGuestLocale } from "@/i18n/useGuestLocale";

export default function NotificationBell({
  isDark = false,
}: {
  isDark?: boolean;
}) {
  const dispatch = useAppDispatch();
  const { t, appLocale } = useGuestLocale();
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const { inbox, unreadCount, inboxLoading } = useAppSelector(
    (state) => state.notifications,
  );
  const [open, setOpen] = useState(false);

  if (!isAuthenticated) return null;

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) dispatch(fetchUserNotifications());
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          className={`relative flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
            isDark
              ? "text-white/80 hover:bg-white/10 hover:text-white"
              : "text-navy-600 hover:bg-navy-50 hover:text-navy-900"
          }`}
          aria-label={t("site.shell.notifications.title")}
        >
          <Bell className="h-[18px] w-[18px]" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground flex items-center justify-center">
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
            {t("site.shell.notifications.title")}
          </div>
          <button
            type="button"
            onClick={() => {
              if (unreadCount <= 0) return;
              dispatch(markUserNotificationsRead({ all: true }));
            }}
            disabled={unreadCount <= 0}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground disabled:opacity-40"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            {t("site.shell.notifications.markAllRead")}
          </button>
        </div>
        <div className="max-h-80 overflow-y-auto">
          {inboxLoading && inbox.length === 0 ? (
            <NotificationInboxSkeleton rows={4} />
          ) : inbox.length === 0 ? (
            <div className="px-3 py-8 text-center text-sm text-muted-foreground">
              {t("site.shell.notifications.empty")}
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
                    {new Intl.DateTimeFormat(appLocale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(n.created_at))}
                  </div>
                </div>
              );

              if (n.link_url) {
                return (
                  <Link
                    key={n.id}
                    to={n.link_url}
                    onClick={() => {
                      dispatch(markUserNotificationsRead({ ids: [n.id] }));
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
