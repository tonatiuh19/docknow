import type { AppDispatch } from "@/store";
import { syncGuestClerk } from "@/store/slices/authSlice";
import { guestPostAuthPath } from "@shared/clerkAuth";
import {
  clearGuestIntentionalLogout,
  shouldSkipClerkGuestResume,
} from "@/utils/guestSessionLogout";

export type ClerkGuestResumeResult =
  | { ok: true; path: string }
  | { ok: false; error: string };

export function clerkResumeError(result: ClerkGuestResumeResult): string | null {
  return "error" in result ? result.error : null;
}

export function clerkResumePath(result: ClerkGuestResumeResult): string | null {
  return "path" in result ? result.path : null;
}

type ClerkSignOutClient = {
  signOut: (opts?: { redirectUrl?: string | null }) => Promise<unknown>;
};

export function isRecoverableClerkResumeError(error: string): boolean {
  return (
    error.includes("Invalid or expired social session") ||
    error.includes("Clerk is not configured") ||
    error === "sync_failed" ||
    error === "clerk_token_unavailable" ||
    error === "no_clerk_token"
  );
}

export async function clearClerkSessionAfterFailedResume(
  clerk: ClerkSignOutClient | null | undefined,
  error: string,
): Promise<void> {
  if (!clerk || !isRecoverableClerkResumeError(error)) return;
  try {
    await clerk.signOut({ redirectUrl: null });
  } catch {
    /* ignore */
  }
}

export async function resumeClerkGuestSession(opts: {
  dispatch: AppDispatch;
  getToken: () => Promise<string | null>;
  returnTo?: string;
}): Promise<ClerkGuestResumeResult> {
  if (shouldSkipClerkGuestResume()) {
    return { ok: false as const, error: "intentional_logout" };
  }

  if (
    typeof window !== "undefined" &&
    window.location.pathname === "/sso-callback"
  ) {
    clearGuestIntentionalLogout();
  }

  let sessionToken: string | null = null;
  try {
    sessionToken = await opts.getToken();
  } catch {
    return { ok: false as const, error: "clerk_token_unavailable" };
  }

  if (!sessionToken) {
    return { ok: false as const, error: "no_clerk_token" };
  }

  const result = await opts.dispatch(syncGuestClerk({ sessionToken }));

  if (syncGuestClerk.fulfilled.match(result)) {
    const path = guestPostAuthPath(result.payload.user, opts.returnTo);
    return { ok: true as const, path };
  }

  return { ok: false as const, error: String(result.payload || "sync_failed") };
}

export function isClerkAlreadySignedInError(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err);
  return message.toLowerCase().includes("already signed in");
}
