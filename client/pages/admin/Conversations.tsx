import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Building2, Globe2, MessagesSquare, Settings2, ShieldCheck, Wifi, WifiOff } from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import MetaHelmet from "@/components/MetaHelmet";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { useOpsMarina } from "@/hooks/useOpsMarina";
import { useConversationsRealtime, useVisiblePolling } from "@/hooks/useConversationsRealtime";
import { useAppLocale } from "@/i18n/useAppLocale";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  fetchConversation,
  fetchConversations,
  fetchConversationTeam,
  fetchConversationTemplates,
  type InboxFilter,
} from "@/store/slices/conversationsSlice";
import InboxList, { INBOX_FILTERS, PLATFORM_INBOX_FILTERS } from "@/components/admin/conversations/InboxList";
import HostThread from "@/components/admin/conversations/HostThread";
import ConversationContextPanel from "@/components/admin/conversations/ConversationContextPanel";
import ConversationsManageSheet from "@/components/admin/conversations/ConversationsManageSheet";
import type { ConversationRealtimeEvent } from "@shared/conversations";

/**
 * Shared marina inbox: list · thread · guest context (stacked on mobile).
 * Platform admins (host.is_platform_admin) also get `?scope=platform`: every marina, replying as DockNow Chat.
 */
export default function AdminConversations() {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const params = useParams<{ conversationId?: string }>();
  const [searchParams] = useSearchParams();
  const selectedId = params.conversationId ? Number(params.conversationId) : null;
  const { marinaId, money } = useOpsMarina();
  const host = useAppSelector((s) => s.hostAuth.host);
  const isPlatformAdmin = !!host?.is_platform_admin;
  const platform = isPlatformAdmin && searchParams.get("scope") === "platform";
  const role = platform ? "platform" : "host";
  const scopeQuery = platform ? "?scope=platform" : "";
  const inbox = useAppSelector((s) => s.conversations[platform ? "platform" : "host"]);
  const selectedThread = selectedId ? inbox.threads[selectedId] : null;
  const [filter, setFilter] = useState<InboxFilter>("all");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [contextOpen, setContextOpen] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const selectedRef = useRef(selectedId);
  selectedRef.current = selectedId;

  useEffect(() => {
    const id = window.setTimeout(() => setQuery(search.trim()), 300);
    return () => window.clearTimeout(id);
  }, [search]);

  // Reset to a filter that exists in the current scope.
  useEffect(() => setFilter("all"), [platform]);

  const loadList = useCallback(
    (silent = false) => {
      if (platform) void dispatch(fetchConversations({ role: "platform", filter, q: query, silent }));
      else if (marinaId) void dispatch(fetchConversations({ role: "host", marinaId, filter, q: query, silent }));
    },
    [dispatch, marinaId, filter, query, platform],
  );
  useEffect(() => loadList(), [loadList]);

  useEffect(() => {
    if (!marinaId) return;
    void dispatch(fetchConversationTemplates({ marinaId }));
    void dispatch(fetchConversationTeam({ marinaId }));
  }, [dispatch, marinaId]);

  const onEvent = useCallback(
    (event: ConversationRealtimeEvent) => {
      // New thread, or status/assignment changes: refresh list counts silently.
      if (event.type === "conversation" || (event.type === "message" && !inbox.list.some((c) => c.id === event.conversationId))) {
        loadList(true);
      }
      if (!platform && event.type === "conversation" && event.conversationId === selectedRef.current) {
        void dispatch(fetchConversation({ role: "host", id: event.conversationId, silent: true }));
      }
    },
    [dispatch, inbox.list, loadList, platform],
  );
  const hostLive = useConversationsRealtime("host", host?.id, platform ? null : selectedId, onEvent);
  // Platform scope has no inbox channel: always poll.
  const live = platform ? false : hostLive;

  // Polling fallback (and a slow safety net while live).
  useVisiblePolling(() => loadList(true), live ? 60_000 : 15_000, platform || !!marinaId);
  useVisiblePolling(
    () => selectedId && void dispatch(fetchConversation({ role, id: selectedId, silent: true })),
    live ? 60_000 : 5_000,
    !!selectedId,
  );

  const select = (id: number) => navigate(`/admin/conversations/${id}${scopeQuery}`);
  const setScope = (next: boolean) => navigate(`/admin/conversations${next ? "?scope=platform" : ""}`);

  return (
    <AdminLayout>
      <MetaHelmet title={t("admin.conv.title")} />
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="hidden h-10 w-10 items-center justify-center rounded-2xl bg-primary/10 text-primary sm:flex">
            <MessagesSquare className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-xl font-bold tracking-tight sm:text-2xl">{t("admin.conv.title")}</h1>
            <p className="hidden text-sm text-muted-foreground sm:block">
              {platform ? t("admin.conv.scope.platformHint") : t("admin.conv.subtitle")}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isPlatformAdmin && (
            <div className="flex rounded-full bg-muted p-1" role="tablist">
              {[
                { on: false, icon: Building2, label: t("admin.conv.scope.mine") },
                { on: true, icon: Globe2, label: t("admin.conv.scope.platform") },
              ].map(({ on, icon: Icon, label }) => (
                <button
                  key={String(on)}
                  type="button"
                  role="tab"
                  aria-selected={platform === on}
                  onClick={() => setScope(on)}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition",
                    platform === on ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              ))}
            </div>
          )}
          <span
            className={cn(
              "hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium sm:inline-flex",
              live ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground",
            )}
          >
            {live ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            {live ? t("conversations.common.live") : t("admin.conv.polling")}
          </span>
          {platform ? (
            <span className="hidden items-center gap-1.5 rounded-full bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground md:inline-flex">
              <ShieldCheck className="h-3.5 w-3.5" />
              {t("conversations.common.docknowChat")}
            </span>
          ) : (
            <Button variant="outline" size="sm" onClick={() => setManageOpen(true)} disabled={!marinaId}>
              <Settings2 className="h-4 w-4 sm:mr-1.5" />
              <span className="hidden sm:inline">{t("admin.conv.manage.button")}</span>
            </Button>
          )}
        </div>
      </div>

      <div className="flex h-[calc(100dvh-10.5rem)] min-h-[480px] overflow-hidden rounded-3xl border border-border bg-card shadow-sm lg:h-[calc(100dvh-9.5rem)]">
        <aside
          className={cn(
            "w-full shrink-0 border-r border-border lg:block lg:w-[340px]",
            selectedId ? "hidden" : "block",
          )}
        >
          <InboxList
            conversations={inbox.list}
            counts={inbox.counts}
            filter={filter}
            onFilter={setFilter}
            search={search}
            onSearch={setSearch}
            selectedId={selectedId}
            onSelect={select}
            loading={inbox.listLoading}
            typing={inbox.typing}
            filters={platform ? PLATFORM_INBOX_FILTERS : INBOX_FILTERS}
            showMarina={platform}
          />
        </aside>

        <section className={cn("min-w-0 flex-1", selectedId ? "block" : "hidden lg:block")}>
          {selectedId && host ? (
            <HostThread
              key={`${role}-${selectedId}`}
              role={role}
              conversationId={selectedId}
              hostId={host.id}
              hostName={host.full_name}
              live={live}
              onBack={() => navigate(`/admin/conversations${scopeQuery}`)}
              onOpenContext={() => setContextOpen(true)}
              money={money}
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-4 bg-[radial-gradient(circle_at_center,hsl(var(--primary)/0.08),transparent_65%)] p-8 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-primary text-primary-foreground shadow-lg">
                <MessagesSquare className="h-8 w-8" />
              </span>
              <div>
                <p className="text-lg font-semibold">{t("admin.conv.pickTitle")}</p>
                <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">{t("admin.conv.pickBody")}</p>
              </div>
            </div>
          )}
        </section>

        {selectedThread?.conversation && (
          <aside className="hidden w-[320px] shrink-0 overflow-y-auto border-l border-border xl:block">
            <ConversationContextPanel conversation={selectedThread.conversation} context={selectedThread.context} money={money} />
          </aside>
        )}
      </div>

      <Sheet open={contextOpen && !!selectedThread?.conversation} onOpenChange={setContextOpen}>
        <SheetContent side="right" className="w-full overflow-y-auto p-0 sm:max-w-sm xl:hidden">
          {selectedThread?.conversation && (
            <ConversationContextPanel conversation={selectedThread.conversation} context={selectedThread.context} money={money} />
          )}
        </SheetContent>
      </Sheet>

      <ConversationsManageSheet open={manageOpen} onOpenChange={setManageOpen} marinaId={marinaId} />
    </AdminLayout>
  );
}
