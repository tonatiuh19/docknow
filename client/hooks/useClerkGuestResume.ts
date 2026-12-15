import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useOptionalAuth, useOptionalClerk } from "@/lib/clerkHooks";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  clearClerkSessionAfterFailedResume,
  clerkResumePath,
  resumeClerkGuestSession,
} from "@/utils/clerkGuestSync";
import { clearGuestIntentionalLogout, shouldSkipClerkGuestResume } from "@/utils/guestSessionLogout";

/**
 * When a Google (Clerk) session exists but DockNow isn't signed in yet (e.g. the OAuth redirect landed
 * on the sign-in page), exchange it for a DockNow session once. One implementation for the sign-in page
 * and the modal: they used to each run their own copy, which could resume twice.
 */
export function useClerkGuestResume({
  active,
  enabled,
  returnTo,
  onResumed,
}: {
  /** The sign-in surface is visible. */
  active: boolean;
  /** Google sign-in is configured on client and server. */
  enabled: boolean;
  returnTo?: string;
  onResumed?: () => void;
}) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const clerk = useOptionalClerk();
  const { isLoaded, isSignedIn, getToken } = useOptionalAuth();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const attemptedRef = useRef(false);

  useEffect(() => {
    if (!active) attemptedRef.current = false;
  }, [active]);

  useEffect(() => {
    if (!active || !enabled || isAuthenticated || attemptedRef.current) return;
    if (shouldSkipClerkGuestResume()) {
      // The guest signed out on purpose: don't silently sign them back in with Google.
      clearGuestIntentionalLogout();
      attemptedRef.current = true;
      return;
    }
    if (!isLoaded || !isSignedIn) return;

    attemptedRef.current = true;
    const target = returnTo ?? `${window.location.pathname}${window.location.search}`;
    void resumeClerkGuestSession({ dispatch, getToken, returnTo: target }).then(async (resumed) => {
      if (resumed.ok) {
        const path = clerkResumePath(resumed);
        if (path) navigate(path, { replace: true });
        onResumed?.();
        return;
      }
      await clearClerkSessionAfterFailedResume(clerk, "sync_failed");
      attemptedRef.current = false;
    });
  }, [active, enabled, isAuthenticated, isLoaded, isSignedIn, getToken, dispatch, navigate, clerk, returnTo, onResumed]);
}
