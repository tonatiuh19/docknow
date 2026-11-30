import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ClerkProvider } from "@clerk/clerk-react";
import type { ReactNode } from "react";
import {
  clerkSignInUrl,
  clerkSignUpUrl,
  clerkOriginUrl,
  CLERK_SSO_CALLBACK_PATH,
} from "@/config/clerkUrls";
import { clerkPublishableKey } from "@/lib/clerk";
import {
  guestSsoCallbackPathWithCurrentQuery,
  shouldRedirectClerkAuthRouteToCallback,
} from "@/utils/guestSsoUx";

export default function ClerkRouterProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();

  useEffect(() => {
    if (!import.meta.env.PROD || !clerkPublishableKey) return;
    const host = window.location.hostname;
    const isLocal = host === "localhost" || host === "127.0.0.1";
    if (!isLocal && clerkPublishableKey.startsWith("pk_test_")) {
      console.warn(
        "[clerk] Production site is using a Clerk TEST publishable key",
      );
    }
  }, []);

  const signInUrl = clerkSignInUrl();
  const signUpUrl = clerkSignUpUrl();

  const guardedNavigate = (to: string, replace: boolean) => {
    if (shouldRedirectClerkAuthRouteToCallback(to)) {
      navigate(guestSsoCallbackPathWithCurrentQuery(), { replace: true });
      return;
    }
    if (replace) navigate(to, { replace: true });
    else navigate(to);
  };

  return (
    <ClerkProvider
      publishableKey={clerkPublishableKey}
      afterSignOutUrl={clerkOriginUrl("/discover")}
      signInUrl={signInUrl}
      signUpUrl={signUpUrl}
      signInFallbackRedirectUrl={CLERK_SSO_CALLBACK_PATH}
      signUpFallbackRedirectUrl={CLERK_SSO_CALLBACK_PATH}
      routerPush={(to) => guardedNavigate(to, false)}
      routerReplace={(to) => guardedNavigate(to, true)}
    >
      {children}
    </ClerkProvider>
  );
}
