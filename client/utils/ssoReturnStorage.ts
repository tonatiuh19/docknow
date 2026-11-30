import { normalizeSsoReturnTo } from "@shared/clerkAuth";

const SSO_RETURN_TO_KEY = "docknow_sso_return_to";

export function stashSsoReturnTo(path: string | undefined) {
  try {
    const normalized = normalizeSsoReturnTo(path);
    if (normalized) {
      sessionStorage.setItem(SSO_RETURN_TO_KEY, normalized);
    }
  } catch {
    /* ignore quota errors */
  }
}

export function resolveSsoReturnTo(queryReturnTo: string | null): string | null {
  try {
    const stashed = normalizeSsoReturnTo(
      sessionStorage.getItem(SSO_RETURN_TO_KEY),
    );
    if (stashed) {
      sessionStorage.removeItem(SSO_RETURN_TO_KEY);
      return stashed;
    }
  } catch {
    /* ignore */
  }
  return normalizeSsoReturnTo(queryReturnTo);
}
