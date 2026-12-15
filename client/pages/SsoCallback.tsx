import { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import {
  useAuth,
  useClerk,
  useSession,
  useSignIn,
  useSignUp,
} from "@clerk/clerk-react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { CloudOff, Compass } from "lucide-react";
import OceanScene from "@/components/auth/OceanScene";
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
import { useGuestLocale } from "@/i18n/useGuestLocale";

const CALLBACK_WAIT_MS = 25_000;

function SsoCallbackInner() {
  const [params] = useSearchParams();
  const returnTo = useMemo(
    () => resolveSsoReturnTo(params.get("returnTo")),
    [params],
  );
  const navigate = useNavigate();
  const { t, translateError } = useGuestLocale();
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
  const [statusMessage, setStatusMessage] = useState(() => t("site.auth.sso.completing"));

  const hasClerkSession = Boolean(session?.id || isSignedIn || clerk.session?.id);

  useEffect(() => {
    if (!clerk.loaded || !signInLoaded || !signUpLoaded || callbackHandledRef.current) {
      return;
    }
    callbackHandledRef.current = true;

    setStatusMessage(t("site.auth.sso.verifyingGoogle"));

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
        setStatusMessage(t("site.auth.sso.syncing"));
        const resumed = await resumeClerkGuestSession({
          dispatch,
          getToken,
          returnTo,
        });
        if (resumed.ok) {
          const path = clerkResumePath(resumed);
          if (!path) {
            clearSsoOAuthStarted();
            setError(t("site.auth.sso.failed"));
            return;
          }
          setStatusMessage(t("site.auth.sso.almostThere"));
          await new Promise((r) => setTimeout(r, 250));
          clearSsoOAuthStarted();
          navigate(path, { replace: true });
          return;
        }
        clearSsoOAuthStarted();
        setError(clerkResumeError(resumed) || t("site.auth.sso.failed"));
      } catch (err) {
        console.error("[sso-callback] sync failed", err);
        clearSsoOAuthStarted();
        setError(t("site.auth.sso.failed"));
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
        setError(t("site.auth.sso.timedOut"));
      }
    }, CALLBACK_WAIT_MS);
    return () => window.clearTimeout(timer);
  }, [clerkCallbackReady, error, hasClerkSession, isLoaded]);

  const clerkMissing = !!error && error.includes("Clerk is not configured");
  return (
    <SsoStage>
      <div id="clerk-captcha" className="pointer-events-none absolute opacity-0" />
      <AnimatePresence mode="wait">
        {error ? (
          <motion.div
            key="error"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center gap-4"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/15 text-destructive">
              <CloudOff className="h-6 w-6" />
            </span>
            <p role="alert" className="text-sm leading-relaxed text-white/85">
              {clerkMissing ? t("site.auth.sso.googleUnavailable") : translateError(error)}
            </p>
            <Link
              to="/sign-in"
              className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-navy-900 transition-transform hover:scale-[1.03]"
            >
              {t("site.auth.sso.backToSignIn")}
            </Link>
          </motion.div>
        ) : (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -8 }}
            className="flex flex-col items-center gap-5"
          >
            {/* Sonar ping around a compass while Google + DockNow sync */}
            <span className="relative flex h-16 w-16 items-center justify-center">
              {[0, 1].map((i) => (
                <motion.span
                  key={i}
                  className="absolute inset-0 rounded-full border border-ocean-300/60"
                  initial={{ scale: 0.6, opacity: 0.8 }}
                  animate={{ scale: 1.8, opacity: 0 }}
                  transition={{ duration: 2.2, repeat: Infinity, delay: i * 1.1, ease: "easeOut" }}
                />
              ))}
              <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-ocean-400/20 text-ocean-100 ring-1 ring-white/20">
                <Compass className="h-6 w-6 animate-[spin_6s_linear_infinite] motion-reduce:animate-none" />
              </span>
            </span>
            <AnimatePresence mode="wait">
              <motion.p
                key={statusMessage}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                aria-live="polite"
                className="text-sm font-medium text-white/85"
              >
                {statusMessage}
              </motion.p>
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </SsoStage>
  );
}

/** Full-screen night sea with a glass card: same world as /sign-in so the Google round-trip feels continuous. */
function SsoStage({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden px-6">
        <OceanScene variant="panel" />
        <div className="relative z-10 flex w-full max-w-sm flex-col items-center gap-6 rounded-3xl bg-navy-950/40 px-8 py-10 text-center ring-1 ring-white/10 backdrop-blur-xl">
          <DockNowLogo className="h-10 w-20" />
          {children}
        </div>
      </div>
    </MotionConfig>
  );
}

export default function SsoCallback() {
  if (!isClerkEnabled) {
    return <Navigate to="/discover" replace />;
  }
  return <SsoCallbackInner />;
}
