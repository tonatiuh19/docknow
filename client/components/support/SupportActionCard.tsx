import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Ban,
  CheckCircle2,
  Clock,
  Loader2,
  MessageSquare,
  TriangleAlert,
  XCircle,
} from "lucide-react";
import type { SupportChatAction } from "@shared/api";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { safeSupportHref } from "@/components/support/SupportMarkdown";

type Props = {
  action: SupportChatAction;
  busy: boolean;
  locale: "en" | "es";
  onDecide: (decision: "confirm" | "decline") => void;
  onNavigate?: () => void;
};

function fmtDate(value: unknown, locale: string): string {
  if (!value) return "";
  const d = new Date(`${String(value).slice(0, 10)}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return String(value);
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(d);
}

function fmtMoney(amount: unknown, currency: unknown, locale: string): string {
  const n = Number(amount);
  if (!Number.isFinite(n)) return "";
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency: String(currency || "USD") }).format(n);
  } catch {
    return n.toFixed(2);
  }
}

/** Confirmation card for an action the assistant proposed. Nothing runs until Confirm. */
export function SupportActionCard({ action, busy, locale, onDecide, onNavigate }: Props) {
  const { t } = useTranslation();
  const p = action.preview || {};
  const isCancel = action.tool === "request_booking_cancellation";
  const pending = action.status === "pending";
  const resultLink =
    action.result && typeof action.result.conversation_page === "string"
      ? safeSupportHref(String(action.result.conversation_page))
      : null;

  const statusMeta: Record<string, { icon: typeof CheckCircle2; cls: string; key: string }> = {
    confirmed: { icon: CheckCircle2, cls: "text-primary", key: "supportChat.action.confirmed" },
    declined: { icon: XCircle, cls: "text-muted-foreground", key: "supportChat.action.declined" },
    expired: { icon: Clock, cls: "text-muted-foreground", key: "supportChat.action.expired" },
    failed: { icon: TriangleAlert, cls: "text-destructive", key: "supportChat.action.failed" },
  };
  const done = statusMeta[action.status];

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 380, damping: 30 }}
      className={cn(
        "overflow-hidden rounded-2xl border bg-card shadow-sm",
        pending ? "border-primary/30 shadow-primary/10" : "border-border",
      )}
      data-testid="support-action-card"
      data-status={action.status}
    >
      <div className="flex items-start gap-3 border-b border-border/70 bg-secondary/40 px-4 py-3">
        <span
          className={cn(
            "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
            isCancel ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary",
          )}
        >
          {isCancel ? <Ban className="h-4 w-4" /> : <MessageSquare className="h-4 w-4" />}
        </span>
        <p className="text-sm font-semibold leading-snug text-foreground">
          {isCancel
            ? t("supportChat.action.cancelTitle", { id: String(p.booking_id ?? "") })
            : t("supportChat.action.messageTitle", { marina: String(p.marina ?? "") })}
        </p>
      </div>

      <div className="space-y-2 px-4 py-3 text-sm">
        {isCancel ? (
          <>
            <p className="text-muted-foreground">
              {String(p.marina ?? "")} ·{" "}
              {t("supportChat.action.dates", {
                from: fmtDate(p.check_in, locale),
                to: fmtDate(p.check_out, locale),
              })}
            </p>
            {p.total != null ? (
              <p>
                <span className="text-muted-foreground">{t("supportChat.action.total")}: </span>
                <span className="font-medium">{fmtMoney(p.total, p.currency, locale)}</span>
              </p>
            ) : null}
            <p>
              <span className="text-muted-foreground">{t("supportChat.action.reason")}: </span>
              {String(p.reason ?? "")}
            </p>
            <p className="rounded-lg bg-secondary/60 px-3 py-2 text-xs text-muted-foreground">
              {t("supportChat.action.refundNote")}
            </p>
          </>
        ) : (
          <>
            {p.booking_id ? (
              <p className="text-xs text-muted-foreground">
                {t("supportChat.action.aboutBooking", { id: String(p.booking_id) })}
              </p>
            ) : p.check_in && p.check_out ? (
              <p className="text-xs text-muted-foreground">
                {t("supportChat.action.dates", {
                  from: fmtDate(p.check_in, locale),
                  to: fmtDate(p.check_out, locale),
                })}
              </p>
            ) : null}
            <blockquote className="whitespace-pre-wrap rounded-xl border-l-2 border-primary/50 bg-secondary/50 px-3 py-2 text-foreground">
              {String(p.message ?? "")}
            </blockquote>
          </>
        )}
      </div>

      <div className="flex items-center justify-end gap-2 border-t border-border/70 px-4 py-2.5">
        {pending ? (
          <>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => onDecide("decline")}
            >
              {t("supportChat.action.decline")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant={isCancel ? "destructive" : "default"}
              disabled={busy}
              onClick={() => onDecide("confirm")}
              data-testid="support-action-confirm"
            >
              {busy ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
              {t("supportChat.action.confirm")}
            </Button>
          </>
        ) : done ? (
          <div className="flex w-full items-center justify-between gap-2">
            <span className={cn("inline-flex items-center gap-1.5 text-xs font-medium", done.cls)}>
              <done.icon className="h-3.5 w-3.5" />
              {t(done.key)}
            </span>
            {action.status === "confirmed" && resultLink ? (
              resultLink.internal ? (
                <Link
                  to={resultLink.href}
                  onClick={onNavigate}
                  className="text-xs font-medium text-primary underline-offset-2 hover:underline"
                >
                  {t("supportChat.action.openConversation")}
                </Link>
              ) : null
            ) : null}
          </div>
        ) : null}
      </div>
    </motion.div>
  );
}

export default SupportActionCard;
