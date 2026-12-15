import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { normalizeSsoReturnTo } from "@shared/clerkAuth";
import type { AuthIntent } from "@/components/auth/AuthFlow";

/**
 * "Sign in, then carry on where you were."
 *
 * Every sign-in entry point sends the guest to the full /sign-in page with `returnTo` (path + query + hash).
 * What they were doing goes to sessionStorage (this tab only), so it survives the Google redirect too:
 *  - a pending action (resume a booking / open the message box) for the page they came from,
 *  - their scroll position, restored when they land back on that exact URL.
 */

export type PendingAuthAction =
  | {
      type: "book";
      serviceType: string;
      checkIn: string;
      checkOut: string;
      slipId: number | null;
    }
  | { type: "message" };

/** Router state set by goToSignIn: lets the page go *back* (one history entry) instead of stacking a copy. */
export interface SignInRouteState {
  authReturnTo: string;
}

const ACTION_KEY = "docknow_pending_auth_action";
const SCROLL_KEY = "docknow_auth_return_scroll";
/** A booking left for longer than this is stale (prices / availability move). */
const ACTION_TTL_MS = 30 * 60 * 1000;

const now = () => Date.now();
const pathOnly = (url: string) => url.split(/[?#]/)[0];

function read<T>(key: string): T | null {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
function write(key: string, value: unknown) {
  try {
    if (value == null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private mode / quota: resuming is a nicety, never a blocker */
  }
}

export function signInHref(returnTo: string | null | undefined, intent: AuthIntent = "signin"): string {
  const base = intent === "signup" ? "/sign-up" : "/sign-in";
  const safe = normalizeSsoReturnTo(returnTo);
  return safe ? `${base}?returnTo=${encodeURIComponent(safe)}` : base;
}

export function stashPendingAuthAction(path: string, action: PendingAuthAction) {
  write(ACTION_KEY, { path: pathOnly(path), action, at: now() });
}

/** The action left on `path` (pathname match), removed once taken. Expired or other-page actions are dropped. */
export function takePendingAuthAction(path: string): PendingAuthAction | null {
  const stored = read<{ path: string; action: PendingAuthAction; at: number }>(ACTION_KEY);
  if (!stored) return null;
  if (now() - stored.at > ACTION_TTL_MS) {
    write(ACTION_KEY, null);
    return null;
  }
  if (stored.path !== pathOnly(path)) return null;
  write(ACTION_KEY, null);
  return stored.action;
}

export function stashReturnScroll(url: string, y: number) {
  write(SCROLL_KEY, { url, y: Math.max(0, Math.round(y)), at: now() });
}

/** Scroll position saved for exactly this URL (path + query), removed once taken. */
export function takeReturnScroll(url: string): number | null {
  const stored = read<{ url: string; y: number; at: number }>(SCROLL_KEY);
  if (!stored || stored.url !== url) return null;
  write(SCROLL_KEY, null);
  return now() - stored.at > ACTION_TTL_MS ? null : stored.y;
}

/**
 * Scroll back once the page is tall enough (results / images arrive after navigation), giving up after ~3 s
 * or as soon as the visitor scrolls themselves.
 */
export function restoreScroll(y: number) {
  if (typeof window === "undefined" || y <= 0) return;
  const deadline = now() + 3000;
  let userMoved = false;
  const stop = () => {
    userMoved = true;
  };
  window.addEventListener("wheel", stop, { once: true, passive: true });
  window.addEventListener("touchstart", stop, { once: true, passive: true });
  const tick = () => {
    if (userMoved) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (max >= y) {
      window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior });
      return;
    }
    if (now() < deadline) requestAnimationFrame(tick);
    else window.scrollTo({ top: max, behavior: "instant" as ScrollBehavior });
  };
  requestAnimationFrame(tick);
}

/** Send the guest to the sign-in page from wherever they are, remembering where and what for. */
export function useGoToSignIn() {
  const navigate = useNavigate();
  const location = useLocation();
  return useCallback(
    (opts: { action?: PendingAuthAction; intent?: AuthIntent } = {}) => {
      const here = `${location.pathname}${location.search}${location.hash}`;
      const returnTo = normalizeSsoReturnTo(here) || "/discover";
      if (opts.action) stashPendingAuthAction(returnTo, opts.action);
      stashReturnScroll(`${location.pathname}${location.search}`, window.scrollY);
      const state: SignInRouteState = { authReturnTo: returnTo };
      navigate(signInHref(returnTo, opts.intent), { state });
    },
    [navigate, location.pathname, location.search, location.hash],
  );
}
