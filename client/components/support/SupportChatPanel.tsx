import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useFormik } from "formik";
import * as Yup from "yup";
import {
  ArrowUp,
  History,
  LifeBuoy,
  Loader2,
  Maximize2,
  Plus,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { logger } from "@/lib/logger";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  clearSupportError,
  decideSupportAction,
  fetchSupportChats,
  loadSupportChat,
  pollSupportChat,
  queueSupportMessage,
  resumeSupportAssistant,
  sendSupportMessage,
  startNewSupportChat,
} from "@/store/slices/supportChatSlice";
import { supportContextFromPath } from "@/lib/supportStream";
import { useGoToSignIn } from "@/lib/authReturn";
import { SupportMarkdown } from "@/components/support/SupportMarkdown";
import { SupportActionCard } from "@/components/support/SupportActionCard";

export const SUPPORT_REOPEN_KEY = "docknow_support_reopen";

const MAX_CHARS = 2000;

type Props = {
  variant: "floating" | "page";
  onClose?: () => void;
  /** Floating panel: jump to the full /support page. */
  onExpand?: () => void;
};

function PersonaAvatar({ name, size = "md" }: { name: string; size?: "sm" | "md" }) {
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent font-semibold text-primary-foreground shadow-sm",
        size === "sm" ? "h-7 w-7 text-xs" : "h-10 w-10 text-sm",
      )}
      aria-hidden
    >
      {name.slice(0, 1)}
      <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-card bg-accent" />
    </span>
  );
}

function TypingDots() {
  return (
    <span className="inline-flex items-center gap-1" aria-hidden>
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="h-1.5 w-1.5 rounded-full bg-primary/60"
          animate={{ y: [0, -4, 0], opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15, ease: "easeInOut" }}
        />
      ))}
    </span>
  );
}

export function SupportChatPanel({ variant, onClose, onExpand }: Props) {
  const { t, i18n } = useTranslation();
  const dispatch = useAppDispatch();
  const location = useLocation();
  const goToSignIn = useGoToSignIn();
  const locale: "en" | "es" = i18n.language?.startsWith("es") ? "es" : "en";

  const {
    audience,
    personaName,
    chat,
    chats,
    messages,
    actions,
    streaming,
    streamText,
    phase,
    tool,
    error,
    loadingChat,
    activeChatId,
  } = useAppSelector((s) => s.supportChat);
  const guestToken = useAppSelector((s) => s.auth.token);
  const guestUser = useAppSelector((s) => s.auth.user);
  const host = useAppSelector((s) => s.hostAuth.host);
  const signedIn = audience === "host" ? true : !!guestToken;
  const firstName = (audience === "host" ? host?.full_name : guestUser?.full_name)?.split(" ")[0] || "";

  const [showHistory, setShowHistory] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const stickToBottom = useRef(true);

  const handedOff = chat?.status === "handed_off";
  const context = useMemo(
    () => ({ ...supportContextFromPath(location.pathname), locale }),
    [location.pathname, locale],
  );

  // Load the remembered chat once.
  useEffect(() => {
    if (activeChatId && !chat && !loadingChat && messages.length === 0) {
      void dispatch(loadSupportChat({ chatId: activeChatId }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChatId]);

  // Team replies after a hand-off arrive by polling while the panel is visible.
  useEffect(() => {
    if (!handedOff || !activeChatId) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") void dispatch(pollSupportChat());
    }, 12_000);
    return () => window.clearInterval(id);
  }, [dispatch, handedOff, activeChatId]);

  // Auto-scroll while the reply streams, unless the person scrolled up to read.
  useEffect(() => {
    const el = scrollRef.current;
    if (el && stickToBottom.current) el.scrollTo({ top: el.scrollHeight, behavior: streamText ? "auto" : "smooth" });
  }, [messages.length, streamText, phase, Object.keys(actions).length]);

  useEffect(() => {
    if (variant === "floating") {
      const id = window.setTimeout(() => inputRef.current?.focus(), 250);
      return () => window.clearTimeout(id);
    }
  }, [variant]);

  const formik = useFormik({
    initialValues: { message: "" },
    validationSchema: Yup.object({
      message: Yup.string().trim().required().max(MAX_CHARS),
    }),
    validateOnBlur: false,
    onSubmit: (values, helpers) => {
      const text = values.message.trim();
      if (!text || streaming) return;
      stickToBottom.current = true;
      dispatch(queueSupportMessage(text));
      helpers.resetForm();
      void dispatch(sendSupportMessage({ text, context }))
        .unwrap()
        .catch((code) => logger.warn("support message failed", code));
    },
  });

  const send = useCallback(
    (text: string) => {
      void formik.setFieldValue("message", text).then(() => formik.submitForm());
    },
    [formik],
  );

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void formik.submitForm();
    }
  };

  const decide = (actionId: string, decision: "confirm" | "decline") => {
    stickToBottom.current = true;
    void dispatch(decideSupportAction({ actionId, decision, context }))
      .unwrap()
      .catch((code) => logger.warn("support action failed", code));
  };

  const navigateAway = variant === "floating" ? onClose : undefined;

  const suggestions =
    audience === "host"
      ? (["setup", "pricing", "occupancy", "human"] as const).map((k) => ({
          label: t(`supportChat.suggestions.host.${k}.label`),
          prompt: t(`supportChat.suggestions.host.${k}.prompt`),
        }))
      : (["findMarina", "myBooking", "change", "human"] as const).map((k) => ({
          label: t(`supportChat.suggestions.guest.${k}.label`),
          prompt: t(`supportChat.suggestions.guest.${k}.prompt`),
        }));

  const toolLabel = tool
    ? t(`supportChat.tools.${tool}`, { defaultValue: t("supportChat.tools.default") })
    : phase === "acting"
      ? t("supportChat.status.acting")
      : null;

  const timeFmt = useMemo(
    () => new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }),
    [locale],
  );

  const openHistory = () => {
    setShowHistory((v) => !v);
    void dispatch(fetchSupportChats());
  };

  const empty = messages.length === 0 && !streaming && !loadingChat;

  return (
    <div
      className={cn(
        "flex h-full min-h-0 flex-col bg-card text-foreground",
        variant === "floating" && "rounded-none sm:rounded-3xl",
      )}
      data-testid="support-chat-panel"
    >
      {/* Header */}
      <div className="relative shrink-0 overflow-hidden border-b border-border bg-gradient-to-br from-primary/10 via-card to-accent/10 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <svg
          className="pointer-events-none absolute inset-x-0 bottom-0 h-6 w-full text-primary/10"
          viewBox="0 0 400 24"
          preserveAspectRatio="none"
          aria-hidden
        >
          <path d="M0 14 Q50 4 100 14 T200 14 T300 14 T400 14 V24 H0 Z" fill="currentColor" />
        </svg>
        <div className="relative flex items-center gap-3">
          {handedOff ? (
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm">
              <LifeBuoy className="h-5 w-5" />
            </span>
          ) : (
            <PersonaAvatar name={personaName} />
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">
              {handedOff ? t("supportChat.header.teamTitle") : t("supportChat.header.title", { persona: personaName })}
            </p>
            <p className="text-xs leading-snug text-muted-foreground [text-wrap:balance]" data-testid="support-disclosure">
              {handedOff ? t("supportChat.header.teamSubtitle") : t("supportChat.header.subtitle")}
            </p>
          </div>
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={openHistory}
              className={cn(
                "rounded-full p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground",
                showHistory && "bg-secondary text-foreground",
              )}
              aria-label={t("supportChat.header.history")}
              title={t("supportChat.header.history")}
            >
              <History className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setShowHistory(false);
                dispatch(startNewSupportChat());
              }}
              className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              aria-label={t("supportChat.header.newChat")}
              title={t("supportChat.header.newChat")}
              data-testid="support-new-chat"
            >
              <Plus className="h-4 w-4" />
            </button>
            {onExpand ? (
              <button
                type="button"
                onClick={onExpand}
                className="hidden rounded-full p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground sm:inline-flex"
                aria-label={t("supportChat.header.expand")}
                title={t("supportChat.header.expand")}
              >
                <Maximize2 className="h-4 w-4" />
              </button>
            ) : null}
            {onClose ? (
              <button
                type="button"
                onClick={onClose}
                className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                aria-label={t("supportChat.header.close")}
                title={t("supportChat.header.close")}
                data-testid="support-close"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <div className="relative min-h-0 flex-1">
        {/* History drawer */}
        <AnimatePresence>
          {showHistory ? (
            <motion.div
              key="history"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="absolute inset-0 z-10 overflow-y-auto bg-card px-3 py-3"
            >
              <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {t("supportChat.history.title")}
              </p>
              {chats.length === 0 ? (
                <p className="px-2 py-6 text-center text-sm text-muted-foreground">{t("supportChat.history.empty")}</p>
              ) : (
                <ul className="space-y-1">
                  {chats.map((c) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setShowHistory(false);
                          void dispatch(loadSupportChat({ chatId: c.id }));
                        }}
                        className={cn(
                          "flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-secondary",
                          c.id === activeChatId && "bg-secondary",
                        )}
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium">
                            {c.title || t("supportChat.history.untitled")}
                          </span>
                          <span className="block text-xs text-muted-foreground">
                            {new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(c.last_message_at))}
                          </span>
                        </span>
                        <span
                          className={cn(
                            "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium",
                            c.status === "handed_off" ? "bg-primary/10 text-primary" : "bg-secondary text-muted-foreground",
                          )}
                        >
                          {t(`supportChat.history.status.${c.status}`)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* Transcript */}
        <div
          ref={scrollRef}
          onScroll={(e) => {
            const el = e.currentTarget;
            stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
          }}
          className="h-full overflow-y-auto overscroll-contain px-4 py-4"
          aria-live="polite"
          data-testid="support-transcript"
        >
          {loadingChat ? (
            <div className="flex h-full items-center justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : null}

          {empty ? (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex min-h-full flex-col justify-end gap-4 pb-1"
            >
              <div className="flex items-end gap-2.5">
                <PersonaAvatar name={personaName} size="sm" />
                <div className="max-w-[85%] rounded-2xl rounded-bl-md bg-secondary px-4 py-3 text-sm leading-relaxed">
                  <p className="font-medium">
                    {firstName
                      ? t("supportChat.empty.greetingNamed", { name: firstName, persona: personaName })
                      : t("supportChat.empty.greeting", { persona: personaName })}
                  </p>
                  <p className="mt-1 text-muted-foreground">
                    {audience === "host" ? t("supportChat.empty.hostIntro") : t("supportChat.empty.guestIntro")}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pl-9">
                {suggestions.map((s, i) => (
                  <motion.button
                    key={s.label}
                    type="button"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.08 * i + 0.1 }}
                    onClick={() => send(s.prompt)}
                    className="rounded-full border border-primary/25 bg-card px-3 py-1.5 text-xs font-medium text-primary shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:bg-primary/5"
                    data-testid="support-suggestion"
                  >
                    {s.label}
                  </motion.button>
                ))}
              </div>
              {!signedIn ? (
                <div className="ml-9 flex items-center justify-between gap-3 rounded-2xl border border-dashed border-border px-3 py-2.5 text-xs text-muted-foreground">
                  <span>{t("supportChat.empty.visitorHint")}</span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 shrink-0 px-2.5 text-xs"
                    onClick={() => {
                      try {
                        window.sessionStorage.setItem(SUPPORT_REOPEN_KEY, "1");
                      } catch {
                        // storage unavailable — the chat simply won't auto-reopen
                      }
                      goToSignIn();
                    }}
                  >
                    {t("supportChat.signIn")}
                  </Button>
                </div>
              ) : null}
            </motion.div>
          ) : null}

          <div className="space-y-3">
            <AnimatePresence initial={false}>
              {messages.map((m) => {
                const mine = m.role === "user";
                const staff = m.role === "staff";
                const cards = m.action_ids.map((id) => actions[id]).filter(Boolean);
                return (
                  <motion.div
                    key={m.id}
                    layout="position"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className={cn("flex flex-col gap-2", mine ? "items-end" : "items-start")}
                    data-testid={`support-msg-${m.role}`}
                  >
                    <div className={cn("flex max-w-full items-end gap-2.5", mine && "flex-row-reverse")}>
                      {!mine ? (
                        staff ? (
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                            <LifeBuoy className="h-3.5 w-3.5" />
                          </span>
                        ) : (
                          <PersonaAvatar name={personaName} size="sm" />
                        )
                      ) : null}
                      <div
                        className={cn(
                          "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm",
                          mine
                            ? "rounded-br-md bg-primary text-primary-foreground"
                            : staff
                              ? "rounded-bl-md border border-primary/25 bg-primary/5"
                              : "rounded-bl-md bg-secondary",
                          m.pending && "opacity-70",
                        )}
                      >
                        {staff ? (
                          <p className="mb-1 text-[11px] font-semibold text-primary">
                            {m.sender_name || t("supportChat.staff.badge")} · {t("supportChat.staff.badge")}
                          </p>
                        ) : null}
                        {mine ? (
                          <p className="whitespace-pre-wrap break-words">{m.body}</p>
                        ) : (
                          <SupportMarkdown text={m.body} onNavigate={navigateAway} />
                        )}
                        {m.id > 0 ? (
                          <p className={cn("mt-1 text-[10px]", mine ? "text-primary-foreground/70" : "text-muted-foreground")}>
                            {timeFmt.format(new Date(m.created_at))}
                          </p>
                        ) : null}
                      </div>
                    </div>
                    {cards.length ? (
                      <div className="w-full space-y-2 pl-9 sm:max-w-[90%]">
                        {cards.map((a) => (
                          <SupportActionCard
                            key={a.id}
                            action={a}
                            busy={streaming}
                            locale={locale}
                            onDecide={(d) => decide(a.id, d)}
                            onNavigate={navigateAway}
                          />
                        ))}
                      </div>
                    ) : null}
                  </motion.div>
                );
              })}
            </AnimatePresence>

            {/* Action cards proposed in this turn before the assistant's text arrives */}
            {Object.values(actions)
              .filter((a) => !messages.some((m) => m.action_ids.includes(a.id)))
              .map((a) => (
                <div key={a.id} className="pl-9 sm:max-w-[90%]">
                  <SupportActionCard
                    action={a}
                    busy={streaming}
                    locale={locale}
                    onDecide={(d) => decide(a.id, d)}
                    onNavigate={navigateAway}
                  />
                </div>
              ))}

            {streamText ? (
              <div className="flex items-end gap-2.5" data-testid="support-streaming">
                <PersonaAvatar name={personaName} size="sm" />
                <div className="max-w-[85%] rounded-2xl rounded-bl-md bg-secondary px-4 py-2.5 text-sm leading-relaxed shadow-sm">
                  <SupportMarkdown text={streamText} onNavigate={navigateAway} />
                  <motion.span
                    className="ml-0.5 inline-block h-3.5 w-[2px] translate-y-0.5 bg-primary/70"
                    animate={{ opacity: [1, 0, 1] }}
                    transition={{ duration: 0.9, repeat: Infinity }}
                    aria-hidden
                  />
                </div>
              </div>
            ) : streaming ? (
              <div className="flex items-end gap-2.5" data-testid="support-typing">
                <PersonaAvatar name={personaName} size="sm" />
                <div className="flex items-center gap-2 rounded-2xl rounded-bl-md bg-secondary px-4 py-3 text-xs text-muted-foreground">
                  <TypingDots />
                  <span>{toolLabel || t("supportChat.status.typing", { persona: personaName })}</span>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Hand-off banner */}
      <AnimatePresence>
        {handedOff ? (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="shrink-0 overflow-hidden border-t border-primary/20 bg-primary/5"
            data-testid="support-handoff"
          >
            <div className="flex items-center gap-3 px-4 py-2.5">
              <LifeBuoy className="h-4 w-4 shrink-0 text-primary" />
              <p className="min-w-0 flex-1 text-xs leading-snug">
                <span className="font-medium">{t("supportChat.handoff.title")}</span>
                {chat?.ticket_number ? (
                  <span className="text-muted-foreground"> · {t("supportChat.handoff.body", { ticket: chat.ticket_number })}</span>
                ) : null}
              </p>
              <button
                type="button"
                onClick={() => void dispatch(resumeSupportAssistant())}
                className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium text-primary hover:bg-primary/10"
              >
                <RotateCcw className="h-3 w-3" />
                {t("supportChat.handoff.backToAssistant", { persona: personaName })}
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Error */}
      <AnimatePresence>
        {error ? (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mx-4 mb-2 flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive"
            role="alert"
            data-testid="support-error"
          >
            <span>{t(`supportChat.errors.${error}`, { defaultValue: t("supportChat.errors.support_chat_failed") })}</span>
            <button type="button" onClick={() => dispatch(clearSupportError())} aria-label={t("supportChat.header.close")}>
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Composer */}
      <form
        onSubmit={formik.handleSubmit}
        className="shrink-0 border-t border-border bg-card px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3"
      >
        <div className="flex items-end gap-2 rounded-2xl border border-input bg-background px-3 py-2 shadow-sm transition-shadow focus-within:border-primary/40 focus-within:ring-2 focus-within:ring-ring/30">
          <textarea
            ref={inputRef}
            name="message"
            rows={1}
            value={formik.values.message}
            onChange={(e) => {
              formik.handleChange(e);
              const el = e.currentTarget;
              el.style.height = "auto";
              el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
            }}
            onKeyDown={onKeyDown}
            maxLength={MAX_CHARS}
            placeholder={
              handedOff
                ? t("supportChat.composer.placeholderTeam")
                : t("supportChat.composer.placeholder", { persona: personaName })
            }
            aria-label={t("supportChat.composer.label")}
            className="max-h-[140px] min-h-[24px] flex-1 resize-none bg-transparent py-1 text-sm outline-none placeholder:text-muted-foreground"
            data-testid="support-input"
          />
          <Button
            type="submit"
            size="icon"
            className="h-8 w-8 shrink-0 rounded-full"
            disabled={streaming || !formik.values.message.trim()}
            aria-label={t("supportChat.composer.send")}
            data-testid="support-send"
          >
            {streaming ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-4 w-4" />}
          </Button>
        </div>
        <p className="mt-1.5 flex items-center justify-center gap-1 text-center text-[10px] text-muted-foreground">
          <Sparkles className="h-3 w-3" />
          {t("supportChat.composer.disclaimer", { persona: personaName })}
        </p>
      </form>
    </div>
  );
}

export default SupportChatPanel;
