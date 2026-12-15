import { useEffect, useState } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import { Bot, LifeBuoy, Loader2, Lock, MessageSquareText, PhoneCall, Send, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { useAppLocale } from "@/i18n/useAppLocale";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  fetchAdminSupportThread,
  replyAdminSupportTicket,
} from "@/store/slices/adminSupportSlice";
import { SupportMarkdown } from "@/components/support/SupportMarkdown";

/**
 * Staff view of one ticket: the ticket thread (with internal notes), the AI support chat
 * that led to it, and a reply box. Public replies land in the person's support chat + email.
 */
export function AdminSupportThread({ ticketNumber }: { ticketNumber: string }) {
  const { t, formatAdminDateTime } = useAppLocale();
  const dispatch = useAppDispatch();
  const { thread, threadLoading, threadError, replying } = useAppSelector((s) => s.adminSupport);
  const [tab, setTab] = useState<"thread" | "chat">("thread");

  useEffect(() => {
    void dispatch(fetchAdminSupportThread(ticketNumber));
  }, [dispatch, ticketNumber]);

  const formik = useFormik({
    initialValues: { message: "", internal: false },
    validationSchema: Yup.object({
      message: Yup.string().trim().required(t("admin.support.thread.required")).max(5000),
      internal: Yup.boolean(),
    }),
    onSubmit: async (values, helpers) => {
      const result = await dispatch(
        replyAdminSupportTicket({ ticketNumber, message: values.message.trim(), internal: values.internal }),
      );
      if (replyAdminSupportTicket.fulfilled.match(result)) helpers.resetForm();
    },
  });

  const current = thread?.ticket.ticket_number === ticketNumber ? thread : null;

  if (threadLoading && !current) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (!current) {
    return threadError ? <p className="text-xs text-destructive">{threadError}</p> : null;
  }

  const senderIcon = (type: string) =>
    type === "admin" ? LifeBuoy : type === "assistant" ? Bot : User;

  const phoneChannel = current.chat_channel === "sms" || current.chat_channel === "voice" ? current.chat_channel : null;
  const ChannelIcon = phoneChannel === "voice" ? PhoneCall : MessageSquareText;

  return (
    <div className="space-y-3" data-testid="admin-support-thread">
      {phoneChannel ? (
        <p
          className="inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-[11px] font-medium text-accent-foreground"
          data-testid="admin-support-channel"
        >
          <ChannelIcon className="h-3 w-3" />
          {t(`admin.support.thread.channel.${phoneChannel}`, { phone: current.chat_phone || "" })}
        </p>
      ) : null}
      {current.transcript.length > 0 ? (
        <div className="inline-flex rounded-lg border border-border p-0.5 text-xs">
          {(["thread", "chat"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={cn(
                "rounded-md px-3 py-1 font-medium transition-colors",
                tab === k ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t(`admin.support.thread.tabs.${k}`)}
            </button>
          ))}
        </div>
      ) : null}

      {tab === "thread" ? (
        <ul className="max-h-72 space-y-2 overflow-y-auto pr-1">
          {current.messages.map((m) => {
            const Icon = senderIcon(m.sender_type);
            return (
              <li
                key={m.id}
                className={cn(
                  "rounded-xl border px-3 py-2",
                  m.is_internal_note
                    ? "border-dashed border-border bg-muted/40"
                    : m.sender_type === "admin"
                      ? "border-primary/25 bg-primary/5"
                      : "border-border bg-card",
                )}
              >
                <p className="mb-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <Icon className="h-3 w-3" />
                  <span className="font-medium text-foreground">{m.sender_name}</span>
                  {m.is_internal_note ? (
                    <span className="inline-flex items-center gap-0.5">
                      <Lock className="h-2.5 w-2.5" />
                      {t("admin.support.detail.internalNote")}
                    </span>
                  ) : null}
                  <span className="ml-auto">{formatAdminDateTime(m.created_at)}</span>
                </p>
                <p className="whitespace-pre-wrap text-sm leading-relaxed">{m.message}</p>
              </li>
            );
          })}
        </ul>
      ) : (
        <ul className="max-h-72 space-y-2 overflow-y-auto pr-1">
          {current.transcript.map((m) => (
            <li key={m.id} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
              <div
                className={cn(
                  "max-w-[85%] rounded-2xl px-3 py-2 text-sm",
                  m.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : m.role === "staff"
                      ? "border border-primary/25 bg-primary/5"
                      : "bg-secondary",
                )}
              >
                {m.role === "user" ? (
                  <p className="whitespace-pre-wrap">{m.body}</p>
                ) : (
                  <SupportMarkdown text={m.body} />
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={formik.handleSubmit} className="space-y-2">
        <Textarea
          name="message"
          value={formik.values.message}
          onChange={formik.handleChange}
          rows={3}
          placeholder={
            formik.values.internal
              ? t("admin.support.thread.notePlaceholder")
              : t("admin.support.thread.replyPlaceholder", { name: current.ticket.name })
          }
          aria-invalid={!!formik.errors.message && formik.submitCount > 0}
          data-testid="admin-support-reply"
        />
        {formik.errors.message && formik.submitCount > 0 ? (
          <p className="text-xs text-destructive">{formik.errors.message}</p>
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <Switch
              checked={formik.values.internal}
              onCheckedChange={(v) => void formik.setFieldValue("internal", v)}
            />
            {t("admin.support.detail.internalNote")}
          </label>
          <Button type="submit" size="sm" disabled={replying}>
            {replying ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Send className="mr-1.5 h-3.5 w-3.5" />}
            {formik.values.internal ? t("admin.support.thread.addNote") : t("admin.support.detail.sendReply")}
          </Button>
        </div>
        <p className="text-[11px] text-muted-foreground">
          {phoneChannel && current.chat_phone
            ? current.chat_line_phone
              ? t("admin.support.thread.deliverySmsFrom", { phone: current.chat_phone, line: current.chat_line_phone })
              : t("admin.support.thread.deliverySms", { phone: current.chat_phone })
            : current.ticket.source === "assistant"
              ? t("admin.support.thread.deliveryChat")
              : t("admin.support.thread.deliveryEmail")}
        </p>
        {threadError ? <p className="text-xs text-destructive">{threadError}</p> : null}
      </form>
    </div>
  );
}

export default AdminSupportThread;
