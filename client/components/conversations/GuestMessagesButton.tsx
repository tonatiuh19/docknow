import { useEffect } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { MessagesSquare } from "lucide-react";
import { useAppLocale } from "@/i18n/useAppLocale";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchGuestUnread } from "@/store/slices/conversationsSlice";
import { useConversationsRealtime, useVisiblePolling } from "@/hooks/useConversationsRealtime";

/** Navbar shortcut to /messages with a live unread badge (signed-in guests). */
export default function GuestMessagesButton({ className }: { className?: string }) {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const userId = useAppSelector((s) => s.auth.user?.id);
  const unread = useAppSelector((s) => s.conversations.guest.unreadTotal);
  const live = useConversationsRealtime("guest", userId, null);

  useEffect(() => {
    if (userId) void dispatch(fetchGuestUnread());
  }, [dispatch, userId]);
  useVisiblePolling(() => void dispatch(fetchGuestUnread()), live ? 120_000 : 45_000, !!userId);

  return (
    <Link
      to="/messages"
      aria-label={t("conversations.guest.title")}
      className={cn(
        "relative flex h-10 w-10 items-center justify-center rounded-xl text-navy-100 transition hover:bg-white/5 hover:text-white",
        className,
      )}
    >
      <MessagesSquare className="h-5 w-5" />
      <AnimatePresence>
        {unread > 0 && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground"
          >
            {unread > 9 ? "9+" : unread}
          </motion.span>
        )}
      </AnimatePresence>
    </Link>
  );
}
