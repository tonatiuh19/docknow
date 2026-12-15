import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { MessageCircle, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  closeSupportChat,
  fetchSupportChats,
  fetchSupportStatus,
  loadSupportChat,
  openSupportChat,
  pollSupportChat,
  restoreActiveSupportChat,
  setSupportAudience,
} from "@/store/slices/supportChatSlice";
import { SUPPORT_REOPEN_KEY, SupportChatPanel } from "@/components/support/SupportChatPanel";

/** Routes where a floating bubble would be in the way (or the chat already fills the page). */
const HIDDEN = [
  /^\/support/,
  /^\/sign-(in|up)/,
  /^\/sso-callback/,
  /^\/host\/login/,
  /^\/admin\/ask/,
  /^\/admin\/mcp-consent/,
  /^\/admin\/invoicing\/[^/]+\/print/,
  /^\/admin\/conversations/,
  /^\/messages/,
  /^\/reservations\/[^/]+\/conversation/,
];

/** Pages with a sticky mobile action bar: lift the bubble above it. */
const LIFTED = [/^\/discover\/[^/]+/];

export function SupportLauncher() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const location = useLocation();
  const navigate = useNavigate();
  const { enabled, open, personaName, unread, chat, activeChatId, audience } = useAppSelector(
    (s) => s.supportChat,
  );
  const guestToken = useAppSelector((s) => s.auth.token);
  const hostToken = useAppSelector((s) => s.hostAuth.sessionToken);

  const isAdmin = location.pathname.startsWith("/admin");
  // The full /support page keeps the host persona when opened from the admin panel.
  const hostOnSupportPage =
    location.pathname.startsWith("/support") &&
    new URLSearchParams(location.search).get("from") === "admin" &&
    !!hostToken;
  const wantedAudience = isAdmin || hostOnSupportPage ? "host" : "guest";
  const hidden = HIDDEN.some((r) => r.test(location.pathname)) || (isAdmin && !hostToken);
  const lifted = LIFTED.some((r) => r.test(location.pathname));
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (enabled === null) void dispatch(fetchSupportStatus());
  }, [dispatch, enabled]);

  useEffect(() => {
    dispatch(setSupportAudience(wantedAudience));
    dispatch(restoreActiveSupportChat());
  }, [dispatch, wantedAudience]);

  // Signing in claims the chats started while signed out; reload what we show.
  const identity = audience === "host" ? hostToken : guestToken;
  useEffect(() => {
    if (!enabled) return;
    void dispatch(fetchSupportChats());
    if (activeChatId) void dispatch(loadSupportChat({ chatId: activeChatId }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, enabled, identity]);

  // Came back from sign-in that the chat asked for: reopen it.
  useEffect(() => {
    if (!enabled || !guestToken) return;
    try {
      if (window.sessionStorage.getItem(SUPPORT_REOPEN_KEY)) {
        window.sessionStorage.removeItem(SUPPORT_REOPEN_KEY);
        dispatch(openSupportChat());
      }
    } catch {
      // storage unavailable
    }
  }, [dispatch, enabled, guestToken]);

  // Closed but handed off: keep an eye out for team replies (badge on the bubble).
  useEffect(() => {
    if (open || chat?.status !== "handed_off") return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") void dispatch(pollSupportChat());
    }, 45_000);
    return () => window.clearInterval(id);
  }, [dispatch, open, chat?.status]);

  // Escape closes; lock page scroll behind the full-screen mobile sheet.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dispatch(closeSupportChat());
    };
    window.addEventListener("keydown", onKey);
    const mobile = window.matchMedia("(max-width: 639px)").matches;
    const prev = document.body.style.overflow;
    if (mobile) document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [dispatch, open]);

  if (!enabled || hidden) return null;

  return (
    <>
      <AnimatePresence>
        {open ? (
          <motion.div
            key="support-panel"
            ref={panelRef}
            role="dialog"
            aria-modal="false"
            aria-label={t("supportChat.header.title", { persona: personaName })}
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 340, damping: 30 }}
            style={{ transformOrigin: "bottom right" }}
            className={cn(
              "fixed z-[70] overflow-hidden bg-card shadow-2xl shadow-primary/20",
              "inset-0 sm:inset-auto sm:bottom-24 sm:right-6 sm:h-[min(680px,calc(100dvh-8rem))] sm:w-[400px] sm:rounded-3xl sm:border sm:border-border",
            )}
          >
            <SupportChatPanel
              variant="floating"
              onClose={() => dispatch(closeSupportChat())}
              onExpand={() => {
                dispatch(closeSupportChat());
                navigate(isAdmin ? "/support?from=admin" : "/support");
              }}
            />
          </motion.div>
        ) : null}
      </AnimatePresence>

      <motion.button
        type="button"
        onClick={() => dispatch(open ? closeSupportChat() : openSupportChat())}
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{ opacity: 1, scale: 1 }}
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        transition={{ type: "spring", stiffness: 400, damping: 22 }}
        aria-label={open ? t("supportChat.launcher.close") : t("supportChat.launcher.open", { persona: personaName })}
        aria-expanded={open}
        className={cn(
          "fixed right-4 z-[71] flex h-14 w-14 items-center justify-center rounded-full",
          "bg-gradient-to-br from-primary to-accent text-primary-foreground shadow-lg shadow-primary/30",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          "sm:right-6",
          lifted ? "bottom-24 lg:bottom-6" : "bottom-[max(1rem,env(safe-area-inset-bottom))] sm:bottom-6",
          open && "hidden sm:flex",
        )}
        data-testid="support-launcher"
      >
        {!open ? (
          <span className="absolute inset-0 rounded-full bg-primary/40 motion-safe:animate-ping [animation-duration:3s] [animation-iteration-count:2]" aria-hidden />
        ) : null}
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={open ? "x" : "chat"}
            initial={{ rotate: -90, opacity: 0 }}
            animate={{ rotate: 0, opacity: 1 }}
            exit={{ rotate: 90, opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="relative"
          >
            {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
          </motion.span>
        </AnimatePresence>
        {unread > 0 && !open ? (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-card bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
            {unread}
          </span>
        ) : null}
      </motion.button>
    </>
  );
}

export default SupportLauncher;
