import { CLERK_SIGN_IN_PATH, CLERK_SSO_CALLBACK_PATH } from "@/config/clerkUrls";

export const SSO_OAUTH_STARTED_KEY = "docknow_sso_oauth_started_at";

const SSO_OAUTH_STALE_MS = 5 * 60_000;

export function getGuestAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem("authToken");
  } catch {
    return null;
  }
}

export function markSsoOAuthStarted() {
  try {
    sessionStorage.setItem(SSO_OAUTH_STARTED_KEY, String(Date.now()));
  } catch {
    /* ignore */
  }
}

export function readSsoOAuthStartedAt(): number | null {
  try {
    const raw = sessionStorage.getItem(SSO_OAUTH_STARTED_KEY);
    if (!raw) return null;
    const ts = Number(raw);
    return Number.isFinite(ts) ? ts : null;
  } catch {
    return null;
  }
}

export function clearSsoOAuthStarted() {
  try {
    sessionStorage.removeItem(SSO_OAUTH_STARTED_KEY);
  } catch {
    /* ignore */
  }
}

function pathFromClerkRoute(to: string): string {
  if (to.startsWith("http://") || to.startsWith("https://")) {
    try {
      return new URL(to).pathname;
    } catch {
      return to;
    }
  }
  return to.split("?")[0]?.split("#")[0] ?? to;
}

function isStaleOauthAttempt(): boolean {
  const started = readSsoOAuthStartedAt();
  if (started === null) return false;
  if (Date.now() - started <= SSO_OAUTH_STALE_MS) return false;
  clearSsoOAuthStarted();
  return true;
}

/** True while Google/Clerk OAuth is in flight and DockNow JWT is not ready yet. */
export function isGuestOauthCompleting(): boolean {
  if (typeof window === "undefined") return false;
  if (getGuestAuthToken()) return false;
  if (window.location.pathname === CLERK_SSO_CALLBACK_PATH) return true;
  if (isStaleOauthAttempt()) return false;
  return readSsoOAuthStartedAt() !== null;
}

/** Clerk may router-push /sign-in during handleRedirectCallback — send back to callback instead. */
export function shouldRedirectClerkAuthRouteToCallback(to: string): boolean {
  if (!isGuestOauthCompleting()) return false;
  const path = pathFromClerkRoute(to);
  return (
    path === CLERK_SIGN_IN_PATH || path.startsWith(`${CLERK_SIGN_IN_PATH}/`)
  );
}

export function guestSsoCallbackPathWithCurrentQuery(): string {
  if (typeof window === "undefined") return CLERK_SSO_CALLBACK_PATH;
  return `${CLERK_SSO_CALLBACK_PATH}${window.location.search}${window.location.hash}`;
}
