const INTENTIONAL_LOGOUT_KEY = "docknow_intentional_logout";
const INTENTIONAL_LOGOUT_TTL_MS = 60_000;

export function markGuestIntentionalLogout(): void {
  sessionStorage.setItem(INTENTIONAL_LOGOUT_KEY, String(Date.now()));
}

export function clearGuestIntentionalLogout(): void {
  sessionStorage.removeItem(INTENTIONAL_LOGOUT_KEY);
}

export function shouldSkipClerkGuestResume(): boolean {
  if (typeof window !== "undefined" && window.location.pathname === "/sso-callback") {
    return false;
  }

  const raw = sessionStorage.getItem(INTENTIONAL_LOGOUT_KEY);
  if (!raw) return false;
  const ts = Number(raw);
  if (Number.isNaN(ts) || Date.now() - ts > INTENTIONAL_LOGOUT_TTL_MS) {
    clearGuestIntentionalLogout();
    return false;
  }
  return true;
}

export async function performGuestLogout(opts: {
  dispatch: (action: { type: string }) => void;
  logoutAction: () => { type: string };
  clerkSignOut?: (() => Promise<void>) | null;
  onComplete?: () => void;
}): Promise<void> {
  markGuestIntentionalLogout();
  if (opts.clerkSignOut) {
    try {
      await opts.clerkSignOut();
    } catch {
      /* ignore */
    }
  }
  opts.dispatch(opts.logoutAction());
  opts.onComplete?.();
}
