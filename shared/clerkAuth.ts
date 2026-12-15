/** Shared Clerk guest auth helpers (safe for client + tests). */

export interface ClerkGuestProfileDto {
  clerkUserId: string;
  email: string;
  fullName: string;
  googleId: string | null;
  avatarUrl: string | null;
}

export type GuestProfileFields = {
  full_name?: string | null;
  phone?: string | null;
  date_of_birth?: string | null;
  country_code?: string | null;
};

/** DockNow requires phone, DOB, and country before full booking checkout. */
export function guestNeedsProfileCompletion(
  user: GuestProfileFields | null | undefined,
): boolean {
  if (!user) return false;
  const phone = user.phone?.trim();
  const dob = user.date_of_birth?.trim();
  const country = user.country_code?.trim();
  return !phone || !dob || !country;
}

/**
 * What the sign-in page's "Almost there" step collects (same as email sign-up): a name and a phone.
 * Birth date is no longer a sign-in requirement; it is asked where it is needed (Profile / arrival docs).
 */
export function guestNeedsAuthProfile(user: GuestProfileFields | null | undefined): boolean {
  if (!user) return false;
  return (user.full_name?.trim() || "").length < 2 || !user.phone?.trim();
}

/** Where a guest goes right after Google sign-in: the page's profile step if needed, then back where they left. */
export function guestPostAuthPath(
  user: GuestProfileFields | null | undefined,
  returnTo?: string | null,
): string {
  const safeReturnTo = normalizeSsoReturnTo(returnTo);
  if (guestNeedsAuthProfile(user)) {
    const params = new URLSearchParams({ complete: "1" });
    if (safeReturnTo) params.set("returnTo", safeReturnTo);
    return `/sign-in?${params.toString()}`;
  }
  return safeReturnTo || "/discover";
}

const AUTH_FLOW_PATHS = ["/sign-in", "/sign-up", "/sso-callback", "/host/login"] as const;

export function isAuthFlowReturnPath(path: string | null | undefined): boolean {
  if (!path) return false;
  // Compare the path only: "/sign-in?returnTo=…" or "/sign-up#x" are still the auth flow (redirect loops).
  const pathname = path.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  return AUTH_FLOW_PATHS.some(
    (authPath) => pathname === authPath || pathname.startsWith(`${authPath}/`),
  );
}

export function normalizeSsoReturnTo(path: string | null | undefined): string | null {
  if (!path || !path.startsWith("/") || path.startsWith("//")) return null;
  // Browsers read "\" as "/": "/\evil.com" would be another site. No control characters either.
  if (path[1] === "\\" || /[\u0000-\u001f\u007f]/.test(path)) return null;
  if (isAuthFlowReturnPath(path)) return null;
  return path;
}

export type ClerkOAuthProviderId = "google";

export type ClerkOAuthStrategy = "oauth_google";

export interface ClerkOAuthProviderConfig {
  id: ClerkOAuthProviderId;
  label: string;
  strategy: ClerkOAuthStrategy;
}

const DEFAULT_PROVIDER_IDS: ClerkOAuthProviderId[] = ["google"];

/** Parse VITE_CLERK_OAUTH_PROVIDERS (comma-separated). Defaults to Google only. */
export function parseClerkOAuthProviderIds(
  raw: string | null | undefined,
): ClerkOAuthProviderId[] {
  const ids = (raw?.trim() ? raw.split(",") : DEFAULT_PROVIDER_IDS)
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean);

  const seen = new Set<ClerkOAuthProviderId>();
  const providers: ClerkOAuthProviderId[] = [];

  for (const id of ids) {
    if (id !== "google") continue;
    if (seen.has(id)) continue;
    seen.add(id);
    providers.push(id);
  }

  return providers.length > 0 ? providers : ["google"];
}
