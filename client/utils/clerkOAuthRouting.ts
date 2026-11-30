import {
  clerkSignInUrl,
  clerkSignUpUrl,
  clerkOriginUrl,
  CLERK_SSO_CALLBACK_PATH,
} from "@/config/clerkUrls";
import { clerkSsoCallbackUrl } from "@/utils/clerkSso";

export function clerkOAuthCallbackParams() {
  const signInUrl = clerkSignInUrl();
  const signUpUrl = clerkSignUpUrl();
  const callbackUrl = clerkSsoCallbackUrl();

  return {
    signInUrl,
    signUpUrl,
    signInFallbackRedirectUrl: callbackUrl,
    signUpFallbackRedirectUrl: callbackUrl,
    continueSignUpUrl: clerkOriginUrl("/profile"),
  };
}

export function clerkOAuthStartParams() {
  const callbackUrl = clerkSsoCallbackUrl();
  return {
    redirectUrl: callbackUrl,
    redirectUrlComplete: callbackUrl,
  };
}

export function clerkOAuthRoutingSnapshot() {
  const callback = clerkOAuthCallbackParams();
  const start = clerkOAuthStartParams();
  return {
    ...callback,
    authenticateWithRedirect: start,
    ssoCallbackPath: CLERK_SSO_CALLBACK_PATH,
    appOrigin: typeof window !== "undefined" ? window.location.origin : null,
  };
}
