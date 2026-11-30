import { useEffect, useRef, useState } from "react";
import { useAppDispatch } from "@/store/hooks";
import { subscribeConversations } from "@/lib/conversationsRealtime";
import {
  conversationEventReceived,
  fetchConversationsAblyToken,
  type ConversationRole,
} from "@/store/slices/conversationsSlice";
import type { ConversationRealtimeEvent } from "@shared/conversations";

/**
 * Live conversation events for the signed-in host or guest.
 * Returns `live` = true while Ably is connected; when false callers poll.
 */
export function useConversationsRealtime(
  /** Platform admins have no inbox channel; they poll. */
  role: Exclude<ConversationRole, "platform">,
  identity: number | null | undefined,
  openConversationId: number | null,
  onEvent?: (event: ConversationRealtimeEvent) => void,
): boolean {
  const dispatch = useAppDispatch();
  const [live, setLive] = useState(false);
  const openRef = useRef(openConversationId);
  const onEventRef = useRef(onEvent);
  openRef.current = openConversationId;
  onEventRef.current = onEvent;

  useEffect(() => {
    if (!identity) return undefined;
    let cancelled = false;
    let unsubscribe: () => void = () => undefined;
    subscribeConversations(
      role,
      identity,
      () => dispatch(fetchConversationsAblyToken({ role })).unwrap(),
      (event) => {
        dispatch(conversationEventReceived({ role, event, openConversationId: openRef.current, selfId: identity }));
        onEventRef.current?.(event);
      },
      (connected) => !cancelled && setLive(connected),
    ).then((unsub) => {
      if (cancelled) unsub();
      else unsubscribe = unsub;
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [dispatch, role, identity]);

  return live;
}

/** Calls `fn` every `ms` while `enabled` and the tab is visible. */
export function useVisiblePolling(fn: () => void, ms: number, enabled: boolean) {
  const fnRef = useRef(fn);
  fnRef.current = fn;
  useEffect(() => {
    if (!enabled) return undefined;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") fnRef.current();
    }, ms);
    const onVisible = () => document.visibilityState === "visible" && fnRef.current();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [ms, enabled]);
}
