import { CLERK_SSO_CALLBACK_PATH } from "@/config/clerkUrls";

export function clerkSsoCallbackUrl(): string {
  if (typeof window === "undefined") return CLERK_SSO_CALLBACK_PATH;
  return `${window.location.origin}${CLERK_SSO_CALLBACK_PATH}`;
}
