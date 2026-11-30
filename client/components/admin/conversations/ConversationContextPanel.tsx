import { Link } from "react-router-dom";
import { Anchor, CalendarDays, CheckCircle2, CircleDashed, ExternalLink, Mail, Ship, StickyNote } from "lucide-react";
import { useAppLocale } from "@/i18n/useAppLocale";
import { ConversationAvatar } from "@/components/admin/conversations/InboxList";
import type { ConversationSummary } from "@shared/conversations";
import type { ConversationContext } from "@/store/slices/conversationsSlice";

function fmtDate(iso: string | null, locale: string) {
  if (!iso) return "—";
  return new Intl.DateTimeFormat(locale, { weekday: "short", month: "short", day: "numeric" }).format(new Date(`${iso}T12:00:00`));
}

export default function ConversationContextPanel({
  conversation,
  context,
  money,
}: {
  conversation: ConversationSummary;
  context: ConversationContext | null;
  money: (v: number, code?: string) => string;
}) {
  const { t, appLocale } = useAppLocale();
  const b = context?.booking;
  return (
    <div className="space-y-4 p-4">
      <div className="flex flex-col items-center gap-2 rounded-2xl bg-gradient-to-b from-primary/10 to-transparent p-4 text-center">
        <ConversationAvatar name={conversation.guestName} src={conversation.guestAvatar} />
        <div>
          <p className="font-semibold">{conversation.guestName}</p>
          {conversation.guestEmail && (
            <a href={`mailto:${conversation.guestEmail}`} className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary">
              <Mail className="h-3 w-3" /> {conversation.guestEmail}
            </a>
          )}
        </div>
        <Link
          to={`/admin/clients/${conversation.guestId}`}
          className="inline-flex items-center gap-1 rounded-full bg-background px-3 py-1 text-xs font-semibold text-primary shadow-sm hover:bg-muted"
        >
          {t("admin.conv.context.guestProfile")} <ExternalLink className="h-3 w-3" />
        </Link>
      </div>

      {b ? (
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("admin.conv.context.booking")}</p>
            <Link to="/admin/bookings" className="text-xs font-semibold text-primary hover:underline">
              #{b.id}
            </Link>
          </div>
          <dl className="space-y-2.5 text-sm">
            <div className="flex items-start gap-2">
              <CalendarDays className="mt-0.5 h-4 w-4 text-primary" />
              <div>
                <p className="font-medium">
                  {fmtDate(b.checkIn, appLocale)} → {fmtDate(b.checkOut, appLocale)}
                </p>
                <p className="text-xs text-muted-foreground">{t("admin.conv.context.nights", { count: b.nights })}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Anchor className="h-4 w-4 text-primary" />
              <span>{b.berth || t("admin.conv.context.noBerth")}</span>
            </div>
            <div className="flex items-center gap-2">
              <Ship className="h-4 w-4 text-primary" />
              <span>{b.boatName || "—"}</span>
            </div>
            <div className="flex items-center gap-2">
              {b.preCheckoutCompleted ? (
                <CheckCircle2 className="h-4 w-4 text-primary" />
              ) : (
                <CircleDashed className="h-4 w-4 text-muted-foreground" />
              )}
              <span>{b.preCheckoutCompleted ? t("admin.conv.context.preCheckDone") : t("admin.conv.context.preCheckPending")}</span>
            </div>
          </dl>
          <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium capitalize">{t(`status.booking.${b.status}`, { defaultValue: b.status })}</span>
            <span className="text-base font-bold">{money(b.total, b.currency)}</span>
          </div>
          {b.specialRequests && (
            <div className="mt-3 flex gap-2 rounded-xl bg-accent/10 p-2.5 text-xs">
              <StickyNote className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span className="whitespace-pre-line">{b.specialRequests}</span>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-border p-4 text-sm">
          <p className="font-semibold">{t("admin.conv.inquiry")}</p>
          <p className="mt-1 text-xs text-muted-foreground">{t("admin.conv.context.inquiryHint")}</p>
          {conversation.checkIn && (
            <p className="mt-2 text-xs font-medium">
              {fmtDate(conversation.checkIn, appLocale)} → {fmtDate(conversation.checkOut, appLocale)}
            </p>
          )}
        </div>
      )}

      {!!context?.pastBookings.length && (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("admin.conv.context.history")}</p>
          <ul className="space-y-1.5">
            {context.pastBookings.map((p) => (
              <li key={p.id} className="flex items-center justify-between rounded-xl bg-muted/50 px-3 py-2 text-xs">
                <span>
                  #{p.id} · {fmtDate(p.checkIn, appLocale)}
                </span>
                <span className="capitalize text-muted-foreground">{t(`status.booking.${p.status}`, { defaultValue: p.status })}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
