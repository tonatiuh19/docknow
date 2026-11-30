import { useAuth, useClerk } from "@clerk/clerk-react";
import { isClerkEnabled } from "@/lib/clerk";

/**
 * Clerk hooks that are safe to call when Clerk is not configured.
 *
 * `<ClerkProvider>` is only mounted when a publishable key exists (client/App.tsx). Calling
 * `useClerk()` / `useAuth()` without it throws and blanks the whole app. `isClerkEnabled` is a
 * build-time constant, so choosing the real hook or a no-op once at module load keeps the hook
 * order identical on every render (rules of hooks hold).
 */

type ClerkClient = ReturnType<typeof useClerk>;
type ClerkAuth = Pick<ReturnType<typeof useAuth>, "isLoaded" | "isSignedIn" | "getToken">;

const SIGNED_OUT_AUTH: ClerkAuth = {
  isLoaded: true,
  isSignedIn: false,
  getToken: async () => null,
} as ClerkAuth;

/** The Clerk client, or null when Clerk is not configured. */
export const useOptionalClerk: () => ClerkClient | null = isClerkEnabled ? useClerk : () => null;

/** Clerk auth state; a permanently signed-out stub when Clerk is not configured. */
export const useOptionalAuth: () => ClerkAuth = isClerkEnabled ? useAuth : () => SIGNED_OUT_AUTH;
