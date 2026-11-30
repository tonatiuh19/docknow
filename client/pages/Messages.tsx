import { useCallback, useEffect, useRef } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Compass, MessagesSquare } from "lucide-react";
import Layout from "@/components/Layout";
import MetaHelmet from "@/components/MetaHelmet";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppLocale } from "@/i18n/useAppLocale";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchConversation, fetchConversations } from "@/store/slices/conversationsSlice";
import { useConversationsRealtime, useVisiblePolling } from "@/hooks/useConversationsRealtime";
import GuestThread from "@/components/conversations/GuestThread";
import { relativeTime } from "@/components/conversations/relativeTime";
import type { ConversationRealtimeEvent } from "@shared/conversations";

/** Guest messages: list + thread (thread is full-screen on phones). */
export default function Messages() {
  const { t, appLocale } = useAppLocale();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const params = useParams<{ conversationId?: string }>();
  const selectedId = params.conversationId ? Number(params.conversationId) : null;
  const user = useAppSelector((s) => s.auth.user);
  const { list, listLoading, listLoaded, typing } = useAppSelector((s) => s.conversations.guest);
  const selectedRef = useRef(selectedId);
  selectedRef.current = selectedId;

  const loadList = useCallback((silent = false) => void dispatch(fetchConversations({ role: "guest", silent })), [dispatch]);
  useEffect(() => loadList(), [loadList]);

  const onEvent = useCallback(
    (event: ConversationRealtimeEvent) => {
      if (event.type === "message" && !list.some((c) => c.id === event.conversationId)) loadList(true);
    },
    [list, loadList],
  );
  const live = useConversationsRealtime("guest", user?.id, selectedId, onEvent);
  useVisiblePolling(() => loadList(true), live ? 60_000 : 20_000, true);
  useVisiblePolling(
    () => selectedId && void dispatch(fetchConversation({ role: "guest", id: selectedId, silent: true })),
    live ? 60_000 : 6_000,
    !!selectedId,
  );

  // Lock page scroll while the full-screen mobile thread is open.
  useEffect(() => {
    if (!selectedId || window.matchMedia("(min-width: 768px)").matches) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [selectedId]);

  return (
    <Layout>
      <MetaHelmet title={t("conversations.guest.title")} />
      <div className="min-h-screen bg-secondary/40 pb-10 pt-24 md:pt-28">
        <div className="mx-auto max-w-6xl px-3 sm:px-6">
          <div className="mb-4 flex items-end justify-between gap-3 px-1">
            <div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("conversations.guest.title")}</h1>
              <p className="text-sm text-muted-foreground">{t("conversations.guest.subtitle")}</p>
            </div>
          </div>

          <div className="flex h-[calc(100dvh-12rem)] min-h-[520px] overflow-hidden rounded-3xl border border-border bg-card shadow-xl md:h-[calc(100dvh-13rem)]">
            <aside className={cn("w-full shrink-0 overflow-y-auto border-r border-border md:block md:w-[320px]", selectedId && "hidden")}>
              {listLoading && !listLoaded ? (
                <div className="space-y-2 p-3">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="flex gap-3 p-2">
                      <Skeleton className="h-12 w-12 rounded-2xl" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-3 w-1/2" />
                        <Skeleton className="h-3 w-4/5" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : !list.length ? (
                <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <MessagesSquare className="h-7 w-7" />
                  </span>
                  <p className="font-semibold">{t("conversations.guest.emptyTitle")}</p>
                  <p className="max-w-xs text-sm text-muted-foreground">{t("conversations.guest.emptyBody")}</p>
                  <Button asChild className="mt-2 rounded-full">
                    <Link to="/discover">
                      <Compass className="mr-1.5 h-4 w-4" />
                      {t("conversations.guest.browse")}
                    </Link>
                  </Button>
                </div>
              ) : (
                <ul className="p-2">
                  {list.map((c, i) => {
                    const unread = c.unreadCount > 0;
                    const isTyping = !!typing[c.id] && Date.now() - typing[c.id].at < 6000;
                    return (
                      <motion.li key={c.id} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}>
                        <button
                          type="button"
                          onClick={() => navigate(`/messages/${c.id}`)}
                          className={cn(
                            "flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition",
                            selectedId === c.id ? "bg-primary/10" : "hover:bg-muted/70",
                          )}
                        >
                          <div className="relative shrink-0">
                            {c.marinaImage ? (
                              <img src={c.marinaImage} alt="" className="h-12 w-12 rounded-2xl object-cover" />
                            ) : (
                              <span className="block h-12 w-12 rounded-2xl bg-gradient-to-br from-primary to-primary/60" />
                            )}
                            {unread && (
                              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-card bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
                                {c.unreadCount}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className={cn("truncate text-sm", unread ? "font-bold" : "font-semibold")}>{c.marinaName}</p>
                              <span className="shrink-0 text-[11px] text-muted-foreground">{relativeTime(c.lastMessageAt, appLocale)}</span>
                            </div>
                            <p className={cn("truncate text-[13px]", isTyping ? "italic text-primary" : unread ? "font-medium" : "text-muted-foreground")}>
                              {isTyping ? t("conversations.common.someoneTyping") : c.lastMessagePreview}
                            </p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              {c.bookingId ? `${t("conversations.guest.reservation")} #${c.bookingId}` : t("conversations.guest.inquiry")}
                            </p>
                          </div>
                        </button>
                      </motion.li>
                    );
                  })}
                </ul>
              )}
            </aside>

            <section
              className={cn(
                "min-w-0 flex-1 bg-card",
                selectedId
                  ? "fixed inset-0 z-[60] flex flex-col md:static md:z-auto md:flex"
                  : "hidden md:flex md:flex-col",
              )}
            >
              {selectedId && user ? (
                <GuestThread
                  key={selectedId}
                  conversationId={selectedId}
                  userId={user.id}
                  userName={user.full_name}
                  onBack={() => navigate("/messages")}
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
                  <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-primary text-primary-foreground shadow-lg">
                    <MessagesSquare className="h-8 w-8" />
                  </span>
                  <p className="max-w-xs text-sm text-muted-foreground">{t("conversations.guest.subtitle")}</p>
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </Layout>
  );
}
