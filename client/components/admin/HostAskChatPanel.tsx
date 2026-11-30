import { FormEvent, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { ChevronDown, Loader2, Sparkles, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { logger } from "@/lib/logger";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  clearHostAsk,
  closeHostAsk,
  fetchHostAiStatus,
  openHostAsk,
  sendHostAiChat,
} from "@/store/slices/hostAiSlice";
import {
  fetchMcpConnections,
  revokeMcpConnection,
} from "@/store/slices/hostMcpSlice";

/**
 * Global admin Ask AI chat: edge tag on the right + responsive slide-over panel.
 * Ask requires ADMIN_AI_ENABLED + (ADMIN_AI_ASK_API_KEY or legacy ANTHROPIC_API_KEY).
 * Tag is hidden when Ask is not provisioned; MCP OAuth still works without the panel.
 */
export function HostAskChatPanel() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const sessionToken = useAppSelector((s) => s.hostAuth.sessionToken);
  const { open, messages, sending, error, status, statusLoading } =
    useAppSelector((s) => s.hostAi);
  const { connections, loading: connectionsLoading, revokingId } =
    useAppSelector((s) => s.hostMcp);
  const [draft, setDraft] = useState("");
  const [mcpOpen, setMcpOpen] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const askAvailable = !!status?.enabled && !!status?.configured;

  // Probe Ask availability on every admin page (do not wait for panel open).
  useEffect(() => {
    if (!sessionToken) return;
    void dispatch(fetchHostAiStatus());
  }, [dispatch, sessionToken]);

  // If Ask was open and then disabled/unprovisioned, close the panel.
  useEffect(() => {
    if (!open) return;
    if (statusLoading) return;
    if (!askAvailable) dispatch(closeHostAsk());
  }, [askAvailable, dispatch, open, statusLoading]);

  useEffect(() => {
    if (!open || !askAvailable) return;
    void dispatch(fetchMcpConnections());
  }, [askAvailable, dispatch, open]);

  useEffect(() => {
    if (!open) return;
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending, open]);

  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(() => inputRef.current?.focus(), 280);
    return () => window.clearTimeout(id);
  }, [open]);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const content = draft.trim();
    if (!content || sending) return;
    setDraft("");
    void dispatch(sendHostAiChat({ content })).catch((err) =>
      logger.warn("host ask failed", err),
    );
  };

  // Hide edge tag entirely until we know Ask is enabled + Anthropic-configured.
  if (!askAvailable) {
    return null;
  }

  return (
    <>
      <AnimatePresence>
        {!open ? (
          <motion.button
            type="button"
            key="ask-edge-tag"
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 12 }}
            transition={{ duration: 0.2 }}
            onClick={() => dispatch(openHostAsk())}
            aria-label={t("admin.ask.openPanel")}
            title={t("admin.ask.openPanel")}
            className={cn(
              "group fixed right-0 top-1/2 z-[65] -translate-y-1/2",
              "flex items-center gap-2 rounded-l-xl rounded-r-none",
              "border border-r-0 border-border bg-card px-2.5 py-3",
              "shadow-lg shadow-black/10",
              "text-foreground transition-colors hover:bg-primary hover:text-primary-foreground",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            )}
          >
            <Sparkles className="h-4 w-4 shrink-0 text-primary group-hover:text-primary-foreground" />
            <span
              className="hidden text-[11px] font-semibold tracking-wide sm:inline"
              style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
            >
              {t("admin.ask.edgeTag")}
            </span>
          </motion.button>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {open ? (
          <>
            <motion.button
              type="button"
              key="ask-backdrop"
              aria-label={t("admin.ask.closePanel")}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[66] bg-black/40 backdrop-blur-[1px] md:hidden"
              onClick={() => dispatch(closeHostAsk())}
            />

            <motion.aside
              key="ask-panel"
              role="dialog"
              aria-modal="true"
              aria-label={t("admin.ask.chatHeading")}
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 320 }}
              className={cn(
                "fixed inset-y-0 right-0 z-[70] flex flex-col",
                "w-[min(100vw,100%)] sm:w-[min(100vw-1rem,24rem)]",
                "md:w-[min(42vw,28rem)] lg:w-[min(36vw,32rem)]",
                "border-l border-border bg-background shadow-2xl",
              )}
            >
              <header className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-4 py-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Sparkles className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {t("admin.ask.chatHeading")}
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {t("admin.ask.panelHint")}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 gap-1 px-2"
                    onClick={() => dispatch(clearHostAsk())}
                    disabled={messages.length === 0 && !error}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{t("admin.ask.clear")}</span>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    aria-label={t("admin.ask.closePanel")}
                    onClick={() => dispatch(closeHostAsk())}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </header>

              <div className="flex min-h-0 flex-1 flex-col px-3 py-3">
                <div className="min-h-0 flex-1 space-y-3 overflow-y-auto rounded-xl border border-border bg-muted/15 p-3">
                  {messages.length === 0 && (
                    <div className="rounded-lg border border-dashed border-border bg-background/70 px-3 py-4 text-sm text-muted-foreground">
                      <p className="mb-1 font-medium text-foreground">
                        {t("admin.ask.emptyTitle")}
                      </p>
                      <p className="text-xs leading-relaxed">
                        {t("admin.ask.emptyBody")}
                      </p>
                    </div>
                  )}
                  {messages.map((m, i) => (
                    <div
                      key={`${m.role}-${i}`}
                      className={cn(
                        "rounded-xl px-3 py-2.5 text-sm leading-relaxed",
                        m.role === "user"
                          ? "ml-6 bg-primary text-primary-foreground"
                          : "mr-6 border border-border bg-card",
                      )}
                    >
                      <p className="whitespace-pre-wrap">{m.content}</p>
                      {m.tools_used && m.tools_used.length > 0 ? (
                        <p className="mt-2 text-[11px] opacity-70">
                          {t("admin.ask.toolsUsed", {
                            tools: m.tools_used.join(", "),
                          })}
                        </p>
                      ) : null}
                    </div>
                  ))}
                  {sending && (
                    <div className="mr-6 flex items-center gap-2 text-xs text-muted-foreground">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      {t("admin.ask.thinking")}
                    </div>
                  )}
                  <div ref={bottomRef} />
                </div>

                {error ? (
                  <div className="mt-3 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
                    {error.startsWith("admin.ask.") ? t(error) : error}
                  </div>
                ) : null}

                <form
                  onSubmit={onSubmit}
                  className="mt-3 flex shrink-0 gap-2"
                >
                  <input
                    ref={inputRef}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={t("admin.ask.placeholder")}
                    className="min-w-0 flex-1 rounded-xl border border-input bg-background px-3 py-2.5 text-sm outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring"
                    disabled={sending}
                  />
                  <Button
                    type="submit"
                    className="shrink-0"
                    disabled={sending || !draft.trim()}
                  >
                    {sending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      t("admin.ask.send")
                    )}
                  </Button>
                </form>

                <div className="mt-3 shrink-0 border-t border-border pt-3">
                  <button
                    type="button"
                    onClick={() => setMcpOpen((v) => !v)}
                    className="flex w-full items-center justify-between gap-2 text-left text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <span>{t("admin.ask.connectionsTitle")}</span>
                    <ChevronDown
                      className={cn(
                        "h-3.5 w-3.5 transition-transform",
                        mcpOpen && "rotate-180",
                      )}
                    />
                  </button>
                  {mcpOpen ? (
                    <div className="mt-2 space-y-2">
                      <p className="text-[11px] leading-relaxed text-muted-foreground">
                        {t("admin.ask.cursorHint")}
                      </p>
                      {connectionsLoading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                      ) : connections.length === 0 ? (
                        <p className="text-xs text-muted-foreground">
                          {t("admin.ask.noConnections")}
                        </p>
                      ) : (
                        <ul className="max-h-32 space-y-1.5 overflow-y-auto">
                          {connections.map((c) => (
                            <li
                              key={c.id}
                              className="flex items-center justify-between gap-2 rounded-lg border border-border px-2.5 py-1.5 text-xs"
                            >
                              <span className="min-w-0 truncate font-medium">
                                {c.client_name}
                              </span>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-7 shrink-0 px-2"
                                disabled={revokingId === c.id}
                                onClick={() =>
                                  void dispatch(revokeMcpConnection(c.id))
                                }
                              >
                                {revokingId === c.id ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  t("admin.ask.revoke")
                                )}
                              </Button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ) : null}
                </div>
              </div>
            </motion.aside>
          </>
        ) : null}
      </AnimatePresence>
    </>
  );
}

export default HostAskChatPanel;
