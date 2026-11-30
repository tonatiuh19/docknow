import { memo } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  Bot,
  CalendarCheck2,
  CalendarClock,
  CalendarX2,
  Check,
  CheckCheck,
  Clock,
  CreditCard,
  LogIn,
  LogOut,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  FileText,
  Link2,
  Lock,
  MapPin,
  Ship,
  ClipboardList,
  KeyRound,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppLocale } from "@/i18n/useAppLocale";
import { isImageMime, type ConversationBookingEvent, type ConversationCard } from "@shared/conversations";
import type { PendingConversationMessage } from "@/store/slices/conversationsSlice";

const URL_RE = /(https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"])/g;

/** Plain text with clickable links; never renders HTML. */
export function Linkified({ text }: { text: string }) {
  const parts = text.split(URL_RE);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="break-all underline underline-offset-2">
            {part}
          </a>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

const CARD_ICON: Record<ConversationCard["type"], typeof Ship> = {
  booking_summary: ClipboardList,
  berth: MapPin,
  payment_link: CreditCard,
  document_request: FileText,
  check_in: KeyRound,
  booking_event: CalendarCheck2,
};

const EVENT_ICON: Record<ConversationBookingEvent, typeof Ship> = {
  confirmed: CalendarCheck2,
  cancelled: CalendarX2,
  dates_changed: CalendarClock,
  refund: ReceiptText,
  check_in: LogIn,
  check_out: LogOut,
  completed: Sparkles,
};

function linkHost(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

/** Centered lifecycle card posted by the system when a booking changes. */
export function BookingEventCard({ card }: { card: ConversationCard }) {
  const { t, appLocale } = useAppLocale();
  const event = card.event || "confirmed";
  const Icon = EVENT_ICON[event] || CalendarCheck2;
  const negative = event === "cancelled";
  const fmtDate = (v: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
    try {
      return new Intl.DateTimeFormat(appLocale, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(
        new Date(`${v}T00:00:00Z`),
      );
    } catch {
      return v;
    }
  };
  const value = (label: string, v: string) =>
    label === "previous" ? v.split(" → ").map(fmtDate).join(" → ") : label === "check_in" || label === "check_out" ? fmtDate(v) : v;
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="my-4 flex justify-center px-2"
    >
      <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div
          className={cn(
            "flex items-center gap-2.5 px-3.5 py-2.5",
            negative ? "bg-destructive/10 text-destructive" : "bg-gradient-to-r from-primary/15 to-accent/10 text-foreground",
          )}
        >
          <span
            className={cn(
              "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
              negative ? "bg-destructive text-destructive-foreground" : "bg-primary text-primary-foreground",
            )}
          >
            <Icon className="h-4 w-4" />
          </span>
          <p className="min-w-0 flex-1 truncate text-sm font-semibold">{t(`conversations.events.${event}`)}</p>
          {card.bookingId ? <span className="text-xs text-muted-foreground">#{card.bookingId}</span> : null}
        </div>
        {!!card.fields?.length && (
          <dl className="divide-y divide-border/60 px-3.5 py-1 text-sm">
            {card.fields.map((f, i) => (
              <div key={i} className="flex items-start justify-between gap-3 py-1.5">
                <dt className="shrink-0 text-muted-foreground">{t(`conversations.events.fields.${f.label}`, { defaultValue: f.label })}</dt>
                <dd className="min-w-0 whitespace-pre-line text-right font-medium">{value(f.label, f.value)}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </motion.div>
  );
}

export function ConversationCardView({ card, mine }: { card: ConversationCard; mine: boolean }) {
  const { t } = useAppLocale();
  const Icon = CARD_ICON[card.type] || Link2;
  const mapUrl =
    card.lat != null && card.lng != null ? `https://www.google.com/maps/search/?api=1&query=${card.lat},${card.lng}` : null;
  const ctaUrl = card.url || mapUrl;
  const ctaLabel =
    card.cta ||
    (card.type === "payment_link"
      ? t("conversations.cards.pay")
      : card.type === "berth"
        ? t("conversations.cards.openMap")
        : card.type === "document_request"
          ? t("conversations.cards.upload")
          : null);
  return (
    <div
      className={cn(
        "w-72 max-w-full overflow-hidden rounded-2xl border bg-card text-foreground shadow-sm",
        mine ? "border-primary/30" : "border-border",
      )}
    >
      <div className="flex items-center gap-2 bg-gradient-to-r from-primary/15 to-accent/10 px-3.5 py-2.5">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Icon className="h-4 w-4" />
        </span>
        <p className="min-w-0 truncate text-sm font-semibold">{card.title || t(`conversations.cards.${card.type}`)}</p>
      </div>
      {!!card.fields?.length && (
        <dl className="divide-y divide-border/60 px-3.5 py-1 text-sm">
          {card.fields.map((f, i) => (
            <div key={i} className="flex items-start justify-between gap-3 py-1.5">
              <dt className="shrink-0 text-muted-foreground">{f.label}</dt>
              <dd className="min-w-0 whitespace-pre-line text-right font-medium">{f.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {ctaUrl && ctaLabel && (
        <div className="p-3 pt-2">
          <a
            href={ctaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
          >
            {ctaLabel}
          </a>
          {/* Always show where a link goes (anti-phishing). */}
          {card.url && linkHost(card.url) && (
            <p className="mt-1.5 flex items-center justify-center gap-1 text-[11px] text-muted-foreground">
              <Link2 className="h-3 w-3" />
              {linkHost(card.url)}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function formatTime(iso: string, locale: string) {
  try {
    return new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }).format(new Date(iso));
  } catch {
    return "";
  }
}

function formatSize(bytes: number | null) {
  if (!bytes) return "";
  return bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

interface MessageBubbleProps {
  message: PendingConversationMessage;
  mine: boolean;
  /** First of a run from the same sender: show name. */
  showSender: boolean;
  /** Last of a run: rounded tail + time. */
  showMeta: boolean;
  seen?: boolean;
  onRetry?: (m: PendingConversationMessage) => void;
  onDiscard?: (m: PendingConversationMessage) => void;
  onOpenImage?: (url: string) => void;
}

function MessageBubbleImpl({ message, mine, showSender, showMeta, seen, onRetry, onDiscard, onOpenImage }: MessageBubbleProps) {
  const { t, appLocale } = useAppLocale();

  if (message.kind === "system") {
    if (message.card?.type === "booking_event") return <BookingEventCard card={message.card} />;
    const linked = /^booking_linked:(\d+)$/.exec(message.body || "");
    return (
      <div className="my-3 flex justify-center">
        <span className="rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
          {linked ? t("conversations.common.bookingLinked", { id: linked[1] }) : message.body}
        </span>
      </div>
    );
  }

  const isNote = message.kind === "note";
  const images = message.attachments.filter((a) => isImageMime(a.mimeType));
  const files = message.attachments.filter((a) => !isImageMime(a.mimeType));
  const senderLabel =
    message.senderType === "automation"
      ? t("conversations.common.automated")
      : message.senderType === "admin"
        ? t("conversations.common.docknowChat")
        : message.senderName || (message.senderType === "guest" ? "" : t("conversations.common.marinaTeam"));

  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.18 }}
      className={cn("flex w-full flex-col", mine ? "items-end" : "items-start", showSender ? "mt-3" : "mt-0.5")}
    >
      {showSender && senderLabel && (
        <span className="mb-1 flex items-center gap-1 px-2 text-[11px] font-medium text-muted-foreground">
          {message.senderType === "automation" && <Bot className="h-3 w-3" />}
          {message.senderType === "admin" && <ShieldCheck className="h-3 w-3 text-primary" />}
          {isNote && <Lock className="h-3 w-3" />}
          {senderLabel}
          {isNote && ` · ${t("conversations.composer.note")}`}
        </span>
      )}
      <div className={cn("flex max-w-[85%] flex-col gap-1 sm:max-w-[70%]", mine ? "items-end" : "items-start")}>
        {images.length > 0 && (
          <div className={cn("grid gap-1 overflow-hidden rounded-2xl", images.length > 1 ? "grid-cols-2" : "grid-cols-1")}>
            {images.map((img) => (
              <button
                key={img.id || img.url}
                type="button"
                onClick={() => onOpenImage?.(img.url)}
                className="group relative block overflow-hidden bg-muted"
              >
                <img
                  src={img.url}
                  alt={img.fileName}
                  loading="lazy"
                  className={cn(
                    "w-full object-cover transition duration-300 group-hover:scale-[1.03]",
                    images.length > 1 ? "aspect-square" : "max-h-72",
                  )}
                />
              </button>
            ))}
          </div>
        )}
        {files.map((f) => (
          <a
            key={f.id || f.url}
            href={f.url}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "flex w-64 max-w-full items-center gap-3 rounded-2xl border px-3 py-2.5 transition hover:shadow-sm",
              mine ? "border-primary/30 bg-primary/5" : "border-border bg-card",
            )}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
              <FileText className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-foreground">{f.fileName}</span>
              <span className="block text-xs text-muted-foreground">{formatSize(f.sizeBytes) || t("conversations.common.openFile")}</span>
            </span>
          </a>
        ))}
        {message.card && <ConversationCardView card={message.card} mine={mine} />}
        {message.body && (
          <div
            className={cn(
              "whitespace-pre-wrap break-words rounded-3xl px-4 py-2.5 text-[15px] leading-relaxed shadow-sm",
              isNote
                ? "border border-dashed border-primary/40 bg-accent/10 text-foreground"
                : mine
                  ? "bg-primary text-primary-foreground"
                  : "border border-border/60 bg-card text-foreground",
              showMeta && !isNote && (mine ? "rounded-br-md" : "rounded-bl-md"),
              message.pending === "sending" && "opacity-70",
              message.pending === "failed" && "ring-2 ring-destructive/60",
            )}
          >
            <Linkified text={message.body} />
          </div>
        )}
      </div>
      {message.pending === "failed" ? (
        <div className="mt-1 flex items-center gap-2 px-2 text-xs text-destructive">
          <AlertCircle className="h-3.5 w-3.5" />
          {t("conversations.common.failed")}
          {onRetry && (
            <button type="button" className="font-semibold underline" onClick={() => onRetry(message)}>
              {t("conversations.common.retry")}
            </button>
          )}
          {onDiscard && (
            <button type="button" className="text-muted-foreground underline" onClick={() => onDiscard(message)}>
              {t("conversations.common.discard")}
            </button>
          )}
        </div>
      ) : (
        showMeta && (
          <span className="mt-1 flex items-center gap-1 px-2 text-[11px] text-muted-foreground">
            {message.pending === "sending" ? (
              <>
                <Clock className="h-3 w-3" />
                {t("conversations.common.sending")}
              </>
            ) : (
              <>
                {formatTime(message.createdAt, appLocale)}
                {mine && !isNote && (seen ? <CheckCheck className="h-3.5 w-3.5 text-primary" /> : <Check className="h-3.5 w-3.5" />)}
                {mine && seen && !isNote && <span>{t("conversations.common.seen")}</span>}
              </>
            )}
          </span>
        )
      )}
    </motion.div>
  );
}

export const MessageBubble = memo(MessageBubbleImpl);
export default MessageBubble;
