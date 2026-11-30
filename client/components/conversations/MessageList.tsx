import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, Loader2 } from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useAppLocale } from "@/i18n/useAppLocale";
import { cn } from "@/lib/utils";
import MessageBubble from "@/components/conversations/MessageBubble";
import type { PendingConversationMessage } from "@/store/slices/conversationsSlice";

interface MessageListProps {
  messages: PendingConversationMessage[];
  isMine: (m: PendingConversationMessage) => boolean;
  /** Highest message id the other side has read (for "Seen"). */
  otherReadId: number;
  hasMore: boolean;
  loadingOlder: boolean;
  onLoadOlder: () => void;
  typingName?: string | null;
  onRetry?: (m: PendingConversationMessage) => void;
  onDiscard?: (m: PendingConversationMessage) => void;
  emptyHint?: React.ReactNode;
  className?: string;
}

function dayKey(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

/** Scrollable, day-grouped message stream that sticks to the bottom. */
export default function MessageList({
  messages,
  isMine,
  otherReadId,
  hasMore,
  loadingOlder,
  onLoadOlder,
  typingName,
  onRetry,
  onDiscard,
  emptyHint,
  className,
}: MessageListProps) {
  const { t, appLocale } = useAppLocale();
  const ref = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  const prevHeight = useRef(0);
  const prevFirstId = useRef<number | null>(null);
  const [showJump, setShowJump] = useState(false);
  const [lightbox, setLightbox] = useState<string | null>(null);

  const dayLabel = useCallback(
    (iso: string) => {
      const d = new Date(iso);
      const today = new Date();
      const y = new Date();
      y.setDate(today.getDate() - 1);
      if (dayKey(iso) === dayKey(today.toISOString())) return t("conversations.common.today");
      if (dayKey(iso) === dayKey(y.toISOString())) return t("conversations.common.yesterday");
      return new Intl.DateTimeFormat(appLocale, { weekday: "short", month: "short", day: "numeric" }).format(d);
    },
    [appLocale, t],
  );

  // Keep position when older messages are prepended; stick to bottom otherwise.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const firstId = messages[0]?.id ?? null;
    if (prevFirstId.current != null && firstId !== prevFirstId.current && prevHeight.current) {
      el.scrollTop = el.scrollHeight - prevHeight.current + el.scrollTop;
    } else if (atBottom.current) {
      el.scrollTop = el.scrollHeight;
    } else {
      setShowJump(true);
    }
    prevFirstId.current = firstId;
    prevHeight.current = el.scrollHeight;
  }, [messages, typingName]);

  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, []);

  const onScroll = () => {
    const el = ref.current;
    if (!el) return;
    atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    if (atBottom.current) setShowJump(false);
    prevHeight.current = el.scrollHeight;
    if (el.scrollTop < 60 && hasMore && !loadingOlder) onLoadOlder();
  };

  const jump = () => {
    const el = ref.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    setShowJump(false);
  };

  const lastMineSeenId = (() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      if (isMine(m) && m.kind !== "note" && m.id > 0 && m.id <= otherReadId) return m.id;
    }
    return 0;
  })();

  return (
    <div className={cn("relative min-h-0 flex-1", className)}>
      <div
        ref={ref}
        onScroll={onScroll}
        className="h-full overflow-y-auto overscroll-contain px-3 pb-4 pt-2 sm:px-6"
        role="log"
        aria-live="polite"
      >
        {hasMore && (
          <div className="flex justify-center py-2">
            <button
              type="button"
              onClick={onLoadOlder}
              disabled={loadingOlder}
              className="inline-flex items-center gap-2 rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              {loadingOlder && <Loader2 className="h-3 w-3 animate-spin" />}
              {t("conversations.common.loadOlder")}
            </button>
          </div>
        )}
        {!messages.length && emptyHint && <div className="flex h-full items-center justify-center p-6">{emptyHint}</div>}
        {messages.map((m, i) => {
          const prev = messages[i - 1];
          const next = messages[i + 1];
          const newDay = !prev || dayKey(prev.createdAt) !== dayKey(m.createdAt);
          const sameAsPrev =
            !!prev && !newDay && prev.senderType === m.senderType && prev.senderHostId === m.senderHostId && prev.kind === m.kind;
          const sameAsNext =
            !!next &&
            dayKey(next.createdAt) === dayKey(m.createdAt) &&
            next.senderType === m.senderType &&
            next.senderHostId === m.senderHostId &&
            next.kind === m.kind &&
            new Date(next.createdAt).getTime() - new Date(m.createdAt).getTime() < 5 * 60_000;
          return (
            <Fragment key={m.clientNonce || m.id}>
              {newDay && (
                <div className="sticky top-0 z-10 my-3 flex justify-center">
                  <span className="rounded-full bg-background/90 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground shadow-sm backdrop-blur">
                    {dayLabel(m.createdAt)}
                  </span>
                </div>
              )}
              <MessageBubble
                message={m}
                mine={isMine(m)}
                showSender={!sameAsPrev}
                showMeta={!sameAsNext || !!m.pending}
                seen={m.id === lastMineSeenId}
                onRetry={onRetry}
                onDiscard={onDiscard}
                onOpenImage={setLightbox}
              />
            </Fragment>
          );
        })}
        <AnimatePresence>
          {typingName != null && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-3 flex items-center gap-2"
            >
              <span className="flex items-center gap-1 rounded-3xl rounded-bl-md border border-border/60 bg-card px-4 py-3 shadow-sm">
                {[0, 1, 2].map((d) => (
                  <motion.span
                    key={d}
                    className="h-1.5 w-1.5 rounded-full bg-muted-foreground"
                    animate={{ y: [0, -4, 0] }}
                    transition={{ duration: 0.9, repeat: Infinity, delay: d * 0.15 }}
                  />
                ))}
              </span>
              <span className="text-xs text-muted-foreground">
                {typingName ? t("conversations.common.typing", { name: typingName }) : t("conversations.common.someoneTyping")}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <AnimatePresence>
        {showJump && (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            onClick={jump}
            className="absolute bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground shadow-lg"
          >
            <ArrowDown className="h-3.5 w-3.5" />
            {t("conversations.common.jumpToLatest")}
          </motion.button>
        )}
      </AnimatePresence>
      <Dialog open={!!lightbox} onOpenChange={(o) => !o && setLightbox(null)}>
        <DialogContent className="max-w-4xl border-none bg-transparent p-0 shadow-none">
          {lightbox && (
            <a href={lightbox} target="_blank" rel="noopener noreferrer">
              <img src={lightbox} alt="" className="max-h-[85vh] w-full rounded-2xl object-contain" />
            </a>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
