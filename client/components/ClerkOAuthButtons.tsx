import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth, useClerk, useSignIn } from "@clerk/clerk-react";
import { Loader2 } from "lucide-react";
import {
  getClerkOAuthProviders,
  type ClerkOAuthProviderConfig,
} from "@/config/clerkOAuthProviders";
import type { ClerkOAuthStrategy } from "@shared/clerkAuth";
import { isClerkEnabled } from "@/lib/clerk";
import {
  clerkOAuthStartParams,
} from "@/utils/clerkOAuthRouting";
import {
  clearClerkSessionAfterFailedResume,
  clerkResumeError,
  isClerkAlreadySignedInError,
  resumeClerkGuestSession,
} from "@/utils/clerkGuestSync";
import { stashSsoReturnTo } from "@/utils/ssoReturnStorage";
import { clearGuestIntentionalLogout } from "@/utils/guestSessionLogout";
import { markSsoOAuthStarted } from "@/utils/guestSsoUx";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useGuestLocale } from "@/i18n/useGuestLocale";

interface ClerkOAuthButtonsProps {
  onSuccess?: () => void;
  disabled?: boolean;
  returnTo?: string;
  compact?: boolean;
}

function OAuthButtonGrid({
  providers,
  loading,
  disabled,
  onSelect,
  compact,
}: {
  providers: ClerkOAuthProviderConfig[];
  loading: string | null;
  disabled?: boolean;
  onSelect: (provider: ClerkOAuthProviderConfig) => void;
  compact?: boolean;
}) {
  const { t } = useGuestLocale();
  return (
    <div className={compact ? "grid grid-cols-1 gap-2" : "grid grid-cols-1 gap-2"}>
      {providers.map((provider) => {
        const Icon = provider.Icon;
        return (
          <button
            key={provider.id}
            type="button"
            disabled={!!loading || disabled}
            onClick={() => onSelect(provider)}
            className="flex h-11 items-center justify-center gap-2.5 rounded-xl border border-border bg-card text-sm font-semibold text-foreground transition-all hover:border-primary/30 hover:bg-primary/5 disabled:opacity-50"
          >
            {loading === provider.id ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Icon className="h-4 w-4" />
            )}
            {t("site.auth.continueWith", { provider: provider.label })}
          </button>
        );
      })}
    </div>
  );
}

function ClerkOAuthButtonsInner({
  onSuccess,
  disabled,
  returnTo,
  compact,
}: ClerkOAuthButtonsProps) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const clerk = useClerk();
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const { isLoaded: authLoaded, isSignedIn, getToken } = useAuth();
  const { isLoaded, signIn } = useSignIn();
  const [loading, setLoading] = useState<string | null>(null);
  const [resumeError, setResumeError] = useState<string | null>(null);
  const providers = getClerkOAuthProviders();

  if (!isLoaded || providers.length === 0 || isAuthenticated) return null;

  const tryResumeExistingClerkSession = async (
    resolvedReturnTo: string,
  ): Promise<boolean> => {
    if (!authLoaded || !isSignedIn || isAuthenticated) return false;
    const resumed = await resumeClerkGuestSession({
      dispatch,
      getToken,
      returnTo: resolvedReturnTo,
    });
    if (!resumed.ok) {
      const message = clerkResumeError(resumed) ?? "sync_failed";
      setResumeError(message);
      await clearClerkSessionAfterFailedResume(clerk, message);
      return false;
    }
    navigate(resumed.path, { replace: true });
    onSuccess?.();
    return true;
  };

  const handleOAuth = async (
    provider: ClerkOAuthProviderConfig,
    strategy: ClerkOAuthStrategy,
  ) => {
    if (!signIn || disabled || loading) return;
    setLoading(provider.id);
    setResumeError(null);
    const startParams = clerkOAuthStartParams();
    try {
      const resolvedReturnTo =
        returnTo ?? `${window.location.pathname}${window.location.search}`;
      stashSsoReturnTo(resolvedReturnTo);
      clearGuestIntentionalLogout();
      markSsoOAuthStarted();

      if (await tryResumeExistingClerkSession(resolvedReturnTo)) {
        return;
      }

      await signIn.authenticateWithRedirect({
        strategy,
        ...startParams,
      });
    } catch (err) {
      if (isClerkAlreadySignedInError(err)) {
        const resolvedReturnTo =
          returnTo ?? `${window.location.pathname}${window.location.search}`;
        await clearClerkSessionAfterFailedResume(clerk, "already_signed_in");
        if (await tryResumeExistingClerkSession(resolvedReturnTo)) {
          return;
        }
        try {
          await signIn.authenticateWithRedirect({
            strategy,
            ...startParams,
          });
          return;
        } catch {
          /* fall through */
        }
      }
      setResumeError("Google sign-in failed. Please try again.");
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="space-y-2">
      {resumeError ? (
        <p className="text-center text-xs text-destructive">{resumeError}</p>
      ) : null}
      <OAuthButtonGrid
        providers={providers}
        loading={loading}
        disabled={disabled}
        compact={compact}
        onSelect={(provider) => void handleOAuth(provider, provider.strategy)}
      />
    </div>
  );
}

export default function ClerkOAuthButtons(props: ClerkOAuthButtonsProps) {
  if (!isClerkEnabled) return null;
  return <ClerkOAuthButtonsInner {...props} />;
}
