import { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import {
  useAuth,
  useClerk,
  useSession,
  useSignIn,
  useSignUp,
} from "@clerk/clerk-react";
import { AuthVerifySkeleton } from "@/components/ui/page-skeletons";
import DockNowLogo from "@/components/DockNowLogo";
import { isClerkEnabled } from "@/lib/clerk";
import { clerkOAuthCallbackParams } from "@/utils/clerkOAuthRouting";
import {
  clerkResumeError,
  clerkResumePath,
  resumeClerkGuestSession,
} from "@/utils/clerkGuestSync";
import { resolveSsoReturnTo } from "@/utils/ssoReturnStorage";
import { clearSsoOAuthStarted } from "@/utils/guestSsoUx";
import { useAppDispatch } from "@/store/hooks";

const CALLBACK_WAIT_MS = 25_000;

function SsoCallbackInner() {
  const [params] = useSearchParams();
  const returnTo = useMemo(
    () => resolveSsoReturnTo(params.get("returnTo")),
    [params],
  );
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const clerk = useClerk();
  const oauthCallbackParams = useMemo(() => clerkOAuthCallbackParams(), []);
  const { isLoaded, isSignedIn, getToken, userId } = useAuth();
  const { session } = useSession();
  const { signIn, setActive: setActiveFromSignIn, isLoaded: signInLoaded } =
    useSignIn();
  const { signUp, setActive: setActiveFromSignUp, isLoaded: signUpLoaded } =
    useSignUp();
  const callbackHandledRef = useRef(false);
  const syncStartedRef = useRef(false);
  const [clerkCallbackReady, setClerkCallbackReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState("Completing sign-in…");

  const hasClerkSession = Boolean(session?.id || isSignedIn || clerk.session?.id);

  useEffect(() => {
    if (!clerk.loaded || !signInLoaded || !signUpLoaded || callbackHandledRef.current) {
      return;
    }
    callbackHandledRef.current = true;

    setStatusMessage("Verifying Google sign-in…");

    void (async () => {
      try {
        await clerk.handleRedirectCallback(oauthCallbackParams);
      } catch (err) {
        console.warn("[sso-callback] handleRedirectCallback", err);
      }

      try {
        if (
          signIn?.status === "complete" &&
          signIn.createdSessionId &&
          setActiveFromSignIn
        ) {
          await setActiveFromSignIn({ session: signIn.createdSessionId });
        } else if (
          signUp?.status === "complete" &&
          signUp.createdSessionId &&
          setActiveFromSignUp
        ) {
          await setActiveFromSignUp({ session: signUp.createdSessionId });
        } else if (
          (signUp as { isTransferable?: boolean }).isTransferable &&
          signIn
        ) {
          await signIn.create({ transfer: true });
          if (
            signIn.status === "complete" &&
            signIn.createdSessionId &&
            setActiveFromSignIn
          ) {
            await setActiveFromSignIn({ session: signIn.createdSessionId });
          }
        } else if (
          (signIn as { isTransferable?: boolean }).isTransferable &&
          signUp
        ) {
          await signUp.create({ transfer: true });
          if (
            signUp.status === "complete" &&
            signUp.createdSessionId &&
            setActiveFromSignUp
          ) {
            await setActiveFromSignUp({ session: signUp.createdSessionId });
          }
        } else {
          const signInExisting = (signIn as { existingSession?: { sessionId?: string } })
            ?.existingSession;
          const signUpExisting = (signUp as { existingSession?: { sessionId?: string } })
            ?.existingSession;
          if (signInExisting?.sessionId && setActiveFromSignIn) {
            await setActiveFromSignIn({ session: signInExisting.sessionId });
          } else if (signUpExisting?.sessionId && setActiveFromSignUp) {
            await setActiveFromSignUp({ session: signUpExisting.sessionId });
          }
        }
      } catch (err) {
        console.error("[sso-callback] session activation failed", err);
      } finally {
        setClerkCallbackReady(true);
      }
    })();
  }, [
    clerk,
    oauthCallbackParams,
    setActiveFromSignIn,
    setActiveFromSignUp,
    signIn,
    signInLoaded,
    signUp,
    signUpLoaded,
  ]);

  useEffect(() => {
    if (!isLoaded || syncStartedRef.current || error) return;
    if (!clerkCallbackReady || !hasClerkSession) return;

    syncStartedRef.current = true;

    void (async () => {
      try {
        setStatusMessage("Syncing your DockNow account…");
        const resumed = await resumeClerkGuestSession({
          dispatch,
          getToken,
          returnTo,
        });
        if (resumed.ok) {
          const path = clerkResumePath(resumed);
          if (!path) {
            clearSsoOAuthStarted();
            setError("Sign-in failed. Please try again.");
            return;
          }
          setStatusMessage("Almost there…");
          await new Promise((r) => setTimeout(r, 250));
          clearSsoOAuthStarted();
          navigate(path, { replace: true });
          return;
        }
        clearSsoOAuthStarted();
        setError(clerkResumeError(resumed) || "Sign-in failed. Please try again.");
      } catch (err) {
        console.error("[sso-callback] sync failed", err);
        clearSsoOAuthStarted();
        setError("Sign-in failed. Please try again.");
      }
    })();
  }, [
    clerkCallbackReady,
    dispatch,
    error,
    getToken,
    hasClerkSession,
    isLoaded,
    navigate,
    returnTo,
    userId,
  ]);

  useEffect(() => {
    if (!isLoaded || hasClerkSession || error || !clerkCallbackReady) return;
    const timer = window.setTimeout(() => {
      if (!syncStartedRef.current) {
        setError("Sign-in timed out. Please try again.");
      }
    }, CALLBACK_WAIT_MS);
    return () => window.clearTimeout(timer);
  }, [clerkCallbackReady, error, hasClerkSession, isLoaded]);

  if (error) {
    const clerkMissing = error.includes("Clerk is not configured");
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center">
        <DockNowLogo className="h-10 w-20" />
        <p className="max-w-sm text-sm text-destructive">
          {clerkMissing
            ? "Google sign-in is temporarily unavailable. Please sign in with email instead."
            : error}
        </p>
        <Link to="/sign-in" className="text-sm font-medium text-primary hover:underline">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-background">
      <div id="clerk-captcha" className="absolute opacity-0 pointer-events-none" />
      <AuthVerifySkeleton />
      <p className="sr-only">{statusMessage}</p>
    </div>
  );
}

export default function SsoCallback() {
  if (!isClerkEnabled) {
    return <Navigate to="/discover" replace />;
  }
  return <SsoCallbackInner />;
}
