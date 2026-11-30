import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Ban, CalendarDays, ExternalLink, Flag, MoreVertical, Phone } from "lucide-react";
import { toast } from "sonner";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppLocale } from "@/i18n/useAppLocale";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  addPendingMessage,
  fetchConversation,
  markConversationRead,
  newClientNonce,
  removePendingMessage,
  sendConversationMessage,
  sendTypingSignal,
  type PendingConversationMessage,
} from "@/store/slices/conversationsSlice";
import MessageList from "@/components/conversations/MessageList";
import ConversationComposer, { type ComposerSubmit } from "@/components/conversations/ConversationComposer";
import ReportConversationDialog from "@/components/conversations/ReportConversationDialog";

interface GuestThreadProps {
  conversationId: number;
  userId: number;
  userName: string;
  onBack: () => void;
}

export default function GuestThread({ conversationId, userId, userName, onBack }: GuestThreadProps) {
  const { t, appLocale } = useAppLocale();
  const dispatch = useAppDispatch();
  const thread = useAppSelector((s) => s.conversations.guest.threads[conversationId]);
  const typing = useAppSelector((s) => s.conversations.guest.typing[conversationId]);
  const [now, setNow] = useState(Date.now());
  const [reportOpen, setReportOpen] = useState(false);
  const conv = thread?.conversation;

  useEffect(() => {
    void dispatch(fetchConversation({ role: "guest", id: conversationId }));
  }, [dispatch, conversationId]);

  const lastId = thread?.messages.length ? thread.messages[thread.messages.length - 1].id : 0;
  useEffect(() => {
    if (lastId > 0 && document.visibilityState === "visible") void dispatch(markConversationRead({ role: "guest", id: conversationId }));
  }, [dispatch, conversationId, lastId]);

  useEffect(() => {
    if (!typing) return undefined;
    const id = window.setTimeout(() => setNow(Date.now()), 6000);
    return () => window.clearTimeout(id);
  }, [typing]);
  const typingName = typing && Math.max(now, Date.now()) - typing.at < 6000 ? typing.name : null;

  const send = useCallback(
    (input: Pick<ComposerSubmit, "body" | "attachments">) => {
      const clientNonce = newClientNonce();
      dispatch(
        addPendingMessage({
          role: "guest",
          message: {
            id: -Date.now(),
            conversationId,
            senderType: "guest",
            senderName: userName,
            senderHostId: null,
            kind: "text",
            body: input.body || null,
            card: null,
            attachments: input.attachments.map((a, i) => ({ ...a, id: -i - 1 })),
            clientNonce,
            createdAt: new Date().toISOString(),
          },
        }),
      );
      void dispatch(
        sendConversationMessage({
          role: "guest",
          conversationId,
          body: input.body,
          attachments: input.attachments,
          locale: appLocale,
          clientNonce,
        }),
      ).then((r) => {
        if (sendConversationMessage.rejected.match(r)) toast.error(r.payload?.error || t("conversations.common.failed"));
      });
    },
    [appLocale, conversationId, dispatch, t, userName],
  );

  const retry = (m: PendingConversationMessage) => {
    dispatch(removePendingMessage({ role: "guest", conversationId, clientNonce: m.clientNonce || "" }));
    send({ body: m.body || "", attachments: m.attachments });
  };

  if (!thread || (thread.loading && !conv)) {
    return (
      <div className="flex h-full flex-col">
        <div className="flex items-center gap-3 border-b border-border p-3">
          <Skeleton className="h-10 w-10 rounded-2xl" />
          <Skeleton className="h-4 w-40" />
        </div>
        <div className="flex-1 space-y-3 p-6">
          {[55, 35, 65].map((w, i) => (
            <Skeleton key={i} className={i % 2 ? "ml-auto h-10 rounded-3xl" : "h-10 rounded-3xl"} style={{ width: `${w}%` }} />
          ))}
        </div>
      </div>
    );
  }
  if (!conv) return <div className="flex h-full items-center justify-center p-6 text-sm text-muted-foreground">{t("conversations.guest.notFound")}</div>;

  const dateLabel =
    conv.checkIn &&
    `${new Intl.DateTimeFormat(appLocale, { month: "short", day: "numeric" }).format(new Date(`${conv.checkIn}T12:00:00`))}${
      conv.checkOut ? ` – ${new Intl.DateTimeFormat(appLocale, { month: "short", day: "numeric" }).format(new Date(`${conv.checkOut}T12:00:00`))}` : ""
    }`;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-2 border-b border-border bg-background/90 px-2 py-2 backdrop-blur sm:px-4">
        <button
          type="button"
          onClick={onBack}
          className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-muted md:hidden"
          aria-label={t("conversations.guest.back")}
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        {conv.marinaImage ? (
          <img src={conv.marinaImage} alt="" className="h-10 w-10 shrink-0 rounded-2xl object-cover" />
        ) : (
          <span className="h-10 w-10 shrink-0 rounded-2xl bg-gradient-to-br from-primary to-primary/60" />
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{conv.marinaName}</p>
          <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
            <CalendarDays className="h-3 w-3" />
            {conv.bookingId ? `${t("conversations.guest.reservation")} #${conv.bookingId}` : t("conversations.guest.inquiry")}
            {dateLabel && ` · ${dateLabel}`}
          </p>
        </div>
        {thread.marinaPhone && (
          <a
            href={`tel:${thread.marinaPhone}`}
            className="flex h-9 w-9 items-center justify-center rounded-full text-primary hover:bg-primary/10"
            aria-label={t("conversations.guest.call")}
          >
            <Phone className="h-[18px] w-[18px]" />
          </a>
        )}
        {thread.marinaSlug && (
          <Link
            to={`/discover/${thread.marinaSlug}`}
            className="hidden h-9 items-center gap-1 rounded-full px-3 text-xs font-semibold text-primary hover:bg-primary/10 sm:flex"
          >
            {t("conversations.guest.viewMarina")} <ExternalLink className="h-3 w-3" />
          </Link>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-muted" aria-label="more">
              <MoreVertical className="h-5 w-5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuItem onClick={() => setReportOpen(true)} className="text-destructive focus:text-destructive">
              <Flag className="mr-2 h-4 w-4" /> {t("conversations.guest.report")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <MessageList
        className="bg-[radial-gradient(circle_at_top,hsl(var(--primary)/0.07),transparent_60%)]"
        messages={thread.messages}
        isMine={(m) => m.senderType === "guest"}
        otherReadId={thread.hostLastReadMessageId}
        hasMore={thread.hasMore}
        loadingOlder={thread.loadingOlder}
        onLoadOlder={() => {
          const oldest = thread.messages.find((m) => m.id > 0);
          if (oldest) void dispatch(fetchConversation({ role: "guest", id: conversationId, beforeId: oldest.id }));
        }}
        typingName={typingName}
        onRetry={retry}
        onDiscard={(m) => dispatch(removePendingMessage({ role: "guest", conversationId, clientNonce: m.clientNonce || "" }))}
        emptyHint={<p className="text-sm text-muted-foreground">{t("conversations.common.empty")}</p>}
      />

      {thread.blocked ? (
        <div className="flex items-center justify-center gap-2 border-t border-border bg-muted/60 px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-sm text-muted-foreground">
          <Ban className="h-4 w-4 shrink-0" />
          {t("conversations.guest.blocked")}
        </div>
      ) : (
        <ConversationComposer
          draftKey={`guest-${conversationId}`}
          uploadKey={`conversations/${conversationId}/guest-${userId}`}
          onSubmit={send}
          onTyping={() => void dispatch(sendTypingSignal({ role: "guest", id: conversationId }))}
        />
      )}

      <ReportConversationDialog conversationId={conversationId} open={reportOpen} onOpenChange={setReportOpen} />
    </div>
  );
}
