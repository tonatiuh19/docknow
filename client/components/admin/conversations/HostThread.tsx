import { useCallback, useEffect, useMemo, useState } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import {
  AlarmClock,
  ArrowLeft,
  Braces,
  CalendarClock,
  Ban,
  CheckCircle2,
  Eye,
  Flag,
  History,
  Inbox,
  MoreVertical,
  PanelRightOpen,
  RotateCcw,
  ShieldCheck,
  Trash2,
  UserRoundCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppLocale } from "@/i18n/useAppLocale";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  addPendingMessage,
  cancelScheduledMessage,
  fetchConversation,
  markConversationRead,
  newClientNonce,
  removePendingMessage,
  scheduleConversationMessage,
  sendConversationMessage,
  sendTypingSignal,
  setGuestBlocked,
  updateConversationReport,
  updateHostConversation,
  type PendingConversationMessage,
} from "@/store/slices/conversationsSlice";
import MessageList from "@/components/conversations/MessageList";
import ConversationComposer, { type ComposerSubmit } from "@/components/conversations/ConversationComposer";
import { ConversationAvatar } from "@/components/admin/conversations/InboxList";
import SmartCardDialog from "@/components/admin/conversations/SmartCardDialog";
import { CONVERSATION_ADMIN_NAME, renderConversationTemplate, type ConversationCard } from "@shared/conversations";

interface HostThreadProps {
  /** "platform" = DockNow staff replying as DockNow Chat (no assign/snooze/schedule/templates). */
  role?: "host" | "platform";
  conversationId: number;
  hostId: number;
  hostName: string;
  live: boolean;
  onBack: () => void;
  onOpenContext: () => void;
  money: (v: number, code?: string) => string;
}

function toLocalInput(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function HostThread({
  role = "host",
  conversationId,
  hostId,
  hostName,
  live,
  onBack,
  onOpenContext,
  money,
}: HostThreadProps) {
  const { t, appLocale } = useAppLocale();
  const dispatch = useAppDispatch();
  const platform = role === "platform";
  const thread = useAppSelector((s) => s.conversations[role].threads[conversationId]);
  const typing = useAppSelector((s) => s.conversations[role].typing[conversationId]);
  const marinaTemplates = useAppSelector((s) => s.conversations.templates);
  const templates = platform ? [] : marinaTemplates;
  const team = useAppSelector((s) => s.conversations.team);
  const [cardsOpen, setCardsOpen] = useState(false);
  const [scheduleBody, setScheduleBody] = useState<string | null>(null);
  const [blockOpen, setBlockOpen] = useState(false);
  const [auditOpen, setAuditOpen] = useState(false);
  const [now, setNow] = useState(Date.now());
  const conv = thread?.conversation;

  useEffect(() => {
    void dispatch(fetchConversation({ role, id: conversationId }));
  }, [dispatch, conversationId, role]);

  // Mark read whenever new guest messages land while the thread is open (marina team only).
  const lastId = thread?.messages.length ? thread.messages[thread.messages.length - 1].id : 0;
  useEffect(() => {
    if (!platform && lastId > 0 && document.visibilityState === "visible") {
      void dispatch(markConversationRead({ role: "host", id: conversationId }));
    }
  }, [dispatch, conversationId, lastId, platform]);

  // Expire typing indicator.
  useEffect(() => {
    if (!typing) return undefined;
    const id = window.setTimeout(() => setNow(Date.now()), 6000);
    return () => window.clearTimeout(id);
  }, [typing]);
  const typingName = typing && Math.max(now, Date.now()) - typing.at < 6000 ? typing.name : null;

  const send = useCallback(
    (input: ComposerSubmit & { card?: ConversationCard | null }) => {
      const clientNonce = newClientNonce();
      const preview = renderConversationTemplate(input.body, thread?.variables || {}).text;
      const optimistic: PendingConversationMessage = {
        id: -Date.now(),
        conversationId,
        senderType: platform ? "admin" : "host",
        senderName: platform ? CONVERSATION_ADMIN_NAME : hostName,
        senderHostId: hostId,
        kind: input.card ? "card" : input.kind,
        body: preview || null,
        card: input.card || null,
        attachments: input.attachments.map((a, i) => ({ ...a, id: -i - 1 })),
        clientNonce,
        createdAt: new Date().toISOString(),
      };
      dispatch(addPendingMessage({ role, message: optimistic }));
      void dispatch(
        sendConversationMessage({
          role,
          conversationId,
          body: input.body,
          kind: input.kind,
          card: input.card,
          attachments: input.attachments,
          templateId: input.templateId,
          clientNonce,
        }),
      ).then((r) => {
        if (sendConversationMessage.rejected.match(r)) toast.error(r.payload?.error || t("conversations.common.failed"));
      });
    },
    [conversationId, dispatch, hostId, hostName, platform, role, t, thread?.variables],
  );

  const retry = (m: PendingConversationMessage) => {
    dispatch(removePendingMessage({ role, conversationId, clientNonce: m.clientNonce || "" }));
    send({ body: m.body || "", attachments: m.attachments, kind: m.kind === "note" ? "note" : "text", templateId: null, card: m.card });
  };
  const discard = (m: PendingConversationMessage) =>
    dispatch(removePendingMessage({ role, conversationId, clientNonce: m.clientNonce || "" }));

  const blockForm = useFormik({
    initialValues: { reason: "" },
    validationSchema: Yup.object({ reason: Yup.string().max(500) }),
    onSubmit: async (values) => {
      const r = await dispatch(setGuestBlocked({ id: conversationId, blocked: true, reason: values.reason.trim() || undefined }));
      if (setGuestBlocked.fulfilled.match(r)) {
        toast.success(t("admin.conv.block.blocked"));
        setBlockOpen(false);
        blockForm.resetForm();
      } else toast.error(r.payload || "Error");
    },
  });

  const unblock = async () => {
    const r = await dispatch(setGuestBlocked({ id: conversationId, blocked: false }));
    if (setGuestBlocked.fulfilled.match(r)) toast.success(t("admin.conv.block.unblocked"));
    else toast.error(r.payload || "Error");
  };

  const reviewReport = async (reportId: number, status: "open" | "reviewed" | "dismissed") => {
    const r = await dispatch(updateConversationReport({ reportId, status }));
    if (updateConversationReport.rejected.match(r)) toast.error(r.payload || "Error");
  };

  const update = async (patch: Parameters<typeof updateHostConversation>[0]) => {
    const r = await dispatch(updateHostConversation(patch));
    if (updateHostConversation.rejected.match(r)) toast.error(r.payload || "Error");
    else if (patch.status === "closed") toast.success(t("admin.conv.toast.closed"));
    else if (patch.status === "snoozed") toast.success(t("admin.conv.toast.snoozed"));
  };

  const snooze = (hours: number) => {
    const d = new Date();
    if (hours === -1) {
      d.setDate(d.getDate() + 1);
      d.setHours(8, 0, 0, 0);
    } else d.setHours(d.getHours() + hours);
    void update({ id: conversationId, status: "snoozed", snoozedUntil: d.toISOString() });
  };

  const scheduleForm = useFormik({
    initialValues: { sendAt: toLocalInput(new Date(Date.now() + 60 * 60_000)) },
    enableReinitialize: true,
    validationSchema: Yup.object({
      sendAt: Yup.string()
        .required()
        .test("future", t("admin.conv.schedule.future"), (v) => !!v && new Date(v).getTime() > Date.now() + 30_000),
    }),
    onSubmit: async (values) => {
      if (!scheduleBody) return;
      const r = await dispatch(
        scheduleConversationMessage({ conversationId, body: scheduleBody, sendAt: new Date(values.sendAt).toISOString() }),
      );
      if (scheduleConversationMessage.fulfilled.match(r)) {
        toast.success(t("admin.conv.schedule.done"));
        setScheduleBody(null);
      } else toast.error(r.payload || "Error");
    },
  });

  const otherReadId = conv?.guestLastReadMessageId || 0;
  const fmtDateTime = useMemo(
    () => new Intl.DateTimeFormat(appLocale, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }),
    [appLocale],
  );

  if (!thread || (thread.loading && !conv)) {
    return (
      <div className="flex h-full flex-col">
        <div className="flex items-center gap-3 border-b border-border p-3">
          <Skeleton className="h-10 w-10 rounded-full" />
          <Skeleton className="h-4 w-40" />
        </div>
        <div className="flex-1 space-y-3 p-6">
          {[60, 40, 70, 50].map((w, i) => (
            <Skeleton key={i} className={cn("h-10 rounded-3xl", i % 2 ? "ml-auto" : "")} style={{ width: `${w}%` }} />
          ))}
        </div>
      </div>
    );
  }
  if (!conv) {
    return <div className="flex h-full items-center justify-center p-6 text-sm text-destructive">{thread.error}</div>;
  }

  const closed = conv.status === "closed";

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Header */}
      <div className="flex items-center gap-2 border-b border-border bg-background/90 px-2 py-2 backdrop-blur sm:px-4">
        <button
          type="button"
          onClick={onBack}
          className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-muted lg:hidden"
          aria-label={t("conversations.guest.back")}
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <button type="button" onClick={onOpenContext} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <ConversationAvatar name={conv.guestName} src={conv.guestAvatar} />
          <div className="min-w-0">
            <p className="truncate font-semibold">{conv.guestName}</p>
            <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
              <span className={cn("h-1.5 w-1.5 rounded-full", live ? "bg-primary" : "bg-muted-foreground")} />
              {platform && `${conv.marinaName} · `}
              {conv.bookingId ? `${t("conversations.guest.reservation")} #${conv.bookingId}` : t("admin.conv.inquiry")}
              {conv.assignedHostName && ` · ${conv.assignedHostName}`}
            </p>
          </div>
        </button>
        {platform ? null : closed ? (
          <Button size="sm" variant="outline" onClick={() => void update({ id: conversationId, status: "open" })}>
            <RotateCcw className="mr-1.5 h-4 w-4" />
            <span className="hidden sm:inline">{t("admin.conv.actions.reopen")}</span>
          </Button>
        ) : (
          <Button size="sm" variant="outline" onClick={() => void update({ id: conversationId, status: "closed" })}>
            <CheckCircle2 className="mr-1.5 h-4 w-4" />
            <span className="hidden sm:inline">{t("admin.conv.actions.close")}</span>
          </Button>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-muted" aria-label="more">
              <MoreVertical className="h-5 w-5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            {!platform && (
              <>
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger>
                    <UserRoundCheck className="mr-2 h-4 w-4" /> {t("admin.conv.actions.assign")}
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                    <DropdownMenuItem onClick={() => void update({ id: conversationId, assignedHostId: hostId })}>
                      {t("admin.conv.actions.assignMe")}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    {team.map((m) => (
                      <DropdownMenuItem key={m.id} onClick={() => void update({ id: conversationId, assignedHostId: m.id })}>
                        <span className={cn(conv.assignedHostId === m.id && "font-semibold text-primary")}>{m.name}</span>
                      </DropdownMenuItem>
                    ))}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => void update({ id: conversationId, assignedHostId: null })}>
                      {t("admin.conv.actions.unassign")}
                    </DropdownMenuItem>
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger>
                    <AlarmClock className="mr-2 h-4 w-4" /> {t("admin.conv.actions.snooze")}
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                    <DropdownMenuItem onClick={() => snooze(1)}>{t("admin.conv.snooze.hour")}</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => snooze(4)}>{t("admin.conv.snooze.hours4")}</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => snooze(-1)}>{t("admin.conv.snooze.tomorrow")}</DropdownMenuItem>
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setCardsOpen(true)}>
                  <Braces className="mr-2 h-4 w-4" /> {t("conversations.composer.cards")}
                </DropdownMenuItem>
              </>
            )}
            <DropdownMenuItem onClick={onOpenContext} className="xl:hidden">
              <PanelRightOpen className="mr-2 h-4 w-4" /> {t("admin.conv.context.title")}
            </DropdownMenuItem>
            {!platform && conv.status === "snoozed" && (
              <DropdownMenuItem onClick={() => void update({ id: conversationId, status: "open" })}>
                <Inbox className="mr-2 h-4 w-4" /> {t("admin.conv.actions.unsnooze")}
              </DropdownMenuItem>
            )}
            {!platform && (
              <>
                <DropdownMenuSeparator />
                {thread.guestBlocked ? (
                  <DropdownMenuItem onClick={() => void unblock()}>
                    <Ban className="mr-2 h-4 w-4" /> {t("admin.conv.block.unblock")}
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem onClick={() => setBlockOpen(true)} className="text-destructive focus:text-destructive">
                    <Ban className="mr-2 h-4 w-4" /> {t("admin.conv.block.action")}
                  </DropdownMenuItem>
                )}
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {platform && (
        <div className="flex items-center gap-2 bg-primary px-4 py-1.5 text-xs font-medium text-primary-foreground">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
          {t("admin.conv.platform.banner")}
        </div>
      )}

      {platform && !!thread.audit.length && (
        <div className="border-b border-border bg-muted/40 px-4 py-1.5 text-xs">
          <button
            type="button"
            onClick={() => setAuditOpen((o) => !o)}
            className="flex w-full items-center gap-1.5 font-medium text-muted-foreground hover:text-foreground"
          >
            <History className="h-3.5 w-3.5" />
            {t("admin.conv.platform.audit", { count: thread.audit.length })}
          </button>
          {auditOpen && (
            <ul className="mt-1.5 max-h-40 space-y-1 overflow-y-auto">
              {thread.audit.map((a) => (
                <li key={a.id} className="flex items-center gap-2">
                  <Eye className="h-3 w-3 shrink-0 text-muted-foreground" />
                  <span className="font-semibold">{a.hostName || a.hostEmail || `#${a.hostId}`}</span>
                  <span className="text-muted-foreground">{t(`admin.conv.platform.auditActions.${a.action}`)}</span>
                  {a.createdAt && <span className="ml-auto shrink-0 text-muted-foreground">{fmtDateTime.format(new Date(a.createdAt))}</span>}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {thread.guestBlocked && (
        <div className="flex items-center gap-2 bg-destructive/10 px-4 py-1.5 text-xs font-medium text-destructive">
          <Ban className="h-3.5 w-3.5 shrink-0" />
          {t("admin.conv.block.banner")}
        </div>
      )}

      {platform && !!thread.reports.length && (
        <div className="space-y-1.5 border-b border-border bg-destructive/5 px-4 py-2">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-destructive">
            <Flag className="h-3.5 w-3.5" /> {t("admin.conv.platform.reports")}
          </p>
          {thread.reports.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-background px-2 py-0.5 font-semibold">{t(`conversations.guest.reasons.${r.reason}`)}</span>
              <span className="text-muted-foreground">{t(`admin.conv.platform.status.${r.status}`)}</span>
              {r.details && <span className="min-w-0 flex-1 truncate text-foreground/80">“{r.details}”</span>}
              <span className="ml-auto flex gap-1">
                {r.status === "open" ? (
                  <>
                    <Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => void reviewReport(r.id, "reviewed")}>
                      {t("admin.conv.platform.reviewed")}
                    </Button>
                    <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => void reviewReport(r.id, "dismissed")}>
                      {t("admin.conv.platform.dismiss")}
                    </Button>
                  </>
                ) : (
                  <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => void reviewReport(r.id, "open")}>
                    {t("admin.conv.platform.reopenReport")}
                  </Button>
                )}
              </span>
            </div>
          ))}
        </div>
      )}

      {conv.status === "snoozed" && conv.snoozedUntil && (
        <div className="flex items-center gap-2 bg-muted/70 px-4 py-1.5 text-xs text-muted-foreground">
          <AlarmClock className="h-3.5 w-3.5" />
          {t("admin.conv.snoozedUntil", { date: fmtDateTime.format(new Date(conv.snoozedUntil)) })}
        </div>
      )}

      {!!thread.scheduled.length && (
        <div className="space-y-1 border-b border-border bg-accent/5 px-4 py-2">
          {thread.scheduled.map((s) => (
            <div key={s.id} className="flex items-center gap-2 text-xs">
              <CalendarClock className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span className="shrink-0 font-semibold">{fmtDateTime.format(new Date(s.sendAt))}</span>
              <span className="min-w-0 flex-1 truncate text-muted-foreground">{s.body}</span>
              <button
                type="button"
                onClick={() => void dispatch(cancelScheduledMessage({ id: s.id, conversationId }))}
                className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-destructive"
                aria-label={t("common.cancel")}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <MessageList
        className="bg-[radial-gradient(circle_at_top,hsl(var(--primary)/0.06),transparent_60%)]"
        messages={thread.messages}
        isMine={(m) => m.senderType !== "guest"}
        otherReadId={otherReadId}
        hasMore={thread.hasMore}
        loadingOlder={thread.loadingOlder}
        onLoadOlder={() => {
          const oldest = thread.messages.find((m) => m.id > 0);
          if (oldest) void dispatch(fetchConversation({ role, id: conversationId, beforeId: oldest.id }));
        }}
        typingName={typingName}
        onRetry={retry}
        onDiscard={discard}
        emptyHint={<p className="text-sm text-muted-foreground">{t("conversations.common.empty")}</p>}
      />

      <ConversationComposer
        draftKey={`${role}-${conversationId}`}
        uploadKey={`conversations/${conversationId}`}
        onSubmit={send}
        onTyping={platform ? undefined : (note) => void dispatch(sendTypingSignal({ role: "host", id: conversationId, note }))}
        variables={thread.variables || {}}
        templates={templates}
        templateLocale={conv.guestLocale || appLocale}
        allowNotes
        onSchedule={platform ? undefined : (body) => setScheduleBody(body)}
        onOpenCards={platform ? undefined : () => setCardsOpen(true)}
      />

      <Dialog open={blockOpen} onOpenChange={setBlockOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("admin.conv.block.title", { name: conv.guestName })}</DialogTitle>
          </DialogHeader>
          <form id="block-form" onSubmit={blockForm.handleSubmit} className="space-y-3">
            <p className="text-sm text-muted-foreground">{t("admin.conv.block.body")}</p>
            <div className="space-y-1.5">
              <Label htmlFor="block-reason">{t("admin.conv.block.reason")}</Label>
              <Textarea id="block-reason" name="reason" rows={3} maxLength={500} value={blockForm.values.reason} onChange={blockForm.handleChange} />
            </div>
          </form>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setBlockOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" form="block-form" variant="destructive" disabled={blockForm.isSubmitting}>
              <Ban className="mr-1.5 h-4 w-4" />
              {t("admin.conv.block.confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <SmartCardDialog
        open={cardsOpen}
        onOpenChange={setCardsOpen}
        context={thread.context}
        variables={thread.variables}
        money={money}
        onSend={(card) => send({ body: "", attachments: [], kind: "text", templateId: null, card })}
      />

      <Dialog open={scheduleBody != null} onOpenChange={(o) => !o && setScheduleBody(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("admin.conv.schedule.title")}</DialogTitle>
          </DialogHeader>
          <form id="schedule-form" onSubmit={scheduleForm.handleSubmit} className="space-y-3">
            <p className="line-clamp-4 whitespace-pre-wrap rounded-xl bg-muted p-3 text-sm">
              {renderConversationTemplate(scheduleBody || "", thread.variables || {}).text}
            </p>
            <div className="space-y-1.5">
              <Label>{t("admin.conv.schedule.when")}</Label>
              <Input
                type="datetime-local"
                name="sendAt"
                value={scheduleForm.values.sendAt}
                onChange={scheduleForm.handleChange}
              />
              {scheduleForm.errors.sendAt && <p className="text-xs text-destructive">{scheduleForm.errors.sendAt}</p>}
            </div>
          </form>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setScheduleBody(null)}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" form="schedule-form" disabled={scheduleForm.isSubmitting}>
              <CalendarClock className="mr-1.5 h-4 w-4" />
              {t("conversations.composer.schedule")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
