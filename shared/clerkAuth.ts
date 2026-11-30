/** Shared Clerk guest auth helpers (safe for client + tests). */

export interface ClerkGuestProfileDto {
  clerkUserId: string;
  email: string;
  fullName: string;
  googleId: string | null;
  avatarUrl: string | null;
}

export type GuestProfileFields = {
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

export function guestPostAuthPath(
  user: GuestProfileFields | null | undefined,
  returnTo?: string | null,
): string {
  const safeReturnTo = normalizeSsoReturnTo(returnTo);
  if (guestNeedsProfileCompletion(user)) {
    const params = new URLSearchParams({ completeProfile: "1" });
    if (safeReturnTo) {
      params.set("returnTo", safeReturnTo);
    }
    return `/profile?${params.toString()}`;
  }
  return safeReturnTo || "/discover";
}

const AUTH_FLOW_PATHS = ["/sign-in", "/sso-callback", "/host/login"] as const;

export function isAuthFlowReturnPath(path: string | null | undefined): boolean {
  if (!path) return false;
  return AUTH_FLOW_PATHS.some(
    (authPath) => path === authPath || path.startsWith(`${authPath}/`),
  );
}

export function normalizeSsoReturnTo(path: string | null | undefined): string | null {
  if (!path || !path.startsWith("/") || path.startsWith("//")) return null;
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
