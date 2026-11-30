/** Clerk auth routes — keep in sync with AppRoutes and Clerk Dashboard → Paths. */
export const CLERK_SIGN_IN_PATH = "/sign-in";
export const CLERK_SIGN_UP_PATH = "/sign-in";
export const CLERK_SSO_CALLBACK_PATH = "/sso-callback";

export function clerkOriginUrl(path: string): string {
  if (typeof window === "undefined") return path;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${window.location.origin}${normalized}`;
}

export function clerkSignInUrl(): string {
  return clerkOriginUrl(CLERK_SIGN_IN_PATH);
}

export function clerkSignUpUrl(): string {
  return clerkOriginUrl(CLERK_SIGN_UP_PATH);
}
