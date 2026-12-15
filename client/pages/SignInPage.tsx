import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { MotionConfig, motion } from "framer-motion";
import { Anchor, ArrowLeft, FileCheck2, ShieldCheck } from "lucide-react";
import MetaHelmet from "@/components/MetaHelmet";
import DockNowLogo from "@/components/DockNowLogo";
import GuestLanguageSwitcher from "@/components/GuestLanguageSwitcher";
import OceanScene from "@/components/auth/OceanScene";
import AuthFlow, { type AuthIntent } from "@/components/auth/AuthFlow";
import { isClerkEnabled } from "@/lib/clerk";
import { fetchServerClerkConfigured } from "@/lib/clerkServerConfig";
import { useClerkGuestResume } from "@/hooks/useClerkGuestResume";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { checkAuthStatus } from "@/store/slices/authSlice";
import { useGuestLocale } from "@/i18n/useGuestLocale";
import { guestNeedsAuthProfile, normalizeSsoReturnTo } from "@shared/clerkAuth";
import { takePendingAuthAction, type SignInRouteState } from "@/lib/authReturn";

const PERKS = [
  { icon: Anchor, key: "book" },
  { icon: FileCheck2, key: "fmm" },
  { icon: ShieldCheck, key: "secure" },
] as const;

/** Headline, perks and stat over the ocean (desktop left column). */
function BrandPanel() {
  const { t } = useGuestLocale();
  return (
    <div className="relative z-10 flex h-full flex-col justify-between p-10 xl:p-14">
      <Link to="/" className="w-fit">
        <DockNowLogo className="h-12 w-24" />
      </Link>
      <div className="max-w-lg pb-24">
        <motion.h2
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="text-4xl font-bold leading-tight tracking-tight text-white xl:text-5xl"
        >
          {t("site.auth.page.headline")}
          <span className="block bg-gradient-to-r from-ocean-200 to-ocean-400 bg-clip-text text-transparent">
            {t("site.auth.page.headlineAccent")}
          </span>
        </motion.h2>
        <motion.p
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.6 }}
          className="mt-4 text-lg leading-relaxed text-white/70"
        >
          {t("site.auth.page.body")}
        </motion.p>
        <ul className="mt-8 space-y-3">
          {PERKS.map(({ icon: Icon, key }, i) => (
            <motion.li
              key={key}
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 + i * 0.1, duration: 0.5 }}
              className="flex items-center gap-3 rounded-2xl bg-white/[0.06] px-4 py-3 text-sm font-medium text-white/90 ring-1 ring-white/10 backdrop-blur-md"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ocean-400/20 text-ocean-200">
                <Icon className="h-4 w-4" />
              </span>
              {t(`site.auth.page.perks.${key}`)}
            </motion.li>
          ))}
        </ul>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-navy-950/40 px-3.5 py-1.5 text-xs font-semibold text-ocean-100 ring-1 ring-white/10 backdrop-blur"
        >
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ocean-300 opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-ocean-300" />
          </span>
          {t("site.auth.page.stat")}
        </motion.p>
      </div>
    </div>
  );
}

/** Soft swell along the bottom of the form side: ties the light panel to the sea without competing. */
function FormSideWaves() {
  return (
    <svg aria-hidden viewBox="0 0 1200 120" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-24 w-full">
      <path d="M0 60 Q 150 20 300 60 T 600 60 T 900 60 T 1200 60 V120 H0 Z" className="fill-primary/[0.05]" />
      <path d="M0 85 Q 200 55 400 85 T 800 85 T 1200 85 V120 H0 Z" className="fill-primary/[0.07]" />
    </svg>
  );
}

/**
 * /sign-in and /sign-up: full-screen, split. Left: live ocean scene with the pitch (desktop);
 * phones get the scene as a header with the form sheet sliding over it.
 */
export default function SignInPage({ intent = "signin" }: { intent?: AuthIntent }) {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const { t } = useGuestLocale();
  const [params] = useSearchParams();
  const returnTo = normalizeSsoReturnTo(params.get("returnTo")) || "/discover";
  const { isAuthenticated, user } = useAppSelector((s) => s.auth);
  // Google sign-up missing name/phone: the "Almost there" step before going back.
  const needsProfileNow = params.get("complete") === "1" && isAuthenticated && guestNeedsAuthProfile(user);
  // Latched: saving the profile clears "needs", but the step must stay up for its success moment.
  const [completing, setCompleting] = useState(false);
  useEffect(() => {
    if (needsProfileNow) setCompleting(true);
  }, [needsProfileNow]);
  const completeProfile = completing || needsProfileNow;
  // Already signed in when arriving (valid saved session): go straight on. Sign-ins that happen
  // here hand back through AuthFlow after its "welcome aboard" moment instead.
  const hadSessionRef = useRef(typeof window !== "undefined" && !!window.localStorage.getItem("authToken"));
  const [googleReady, setGoogleReady] = useState(false);
  // Opened from inside the app for exactly this returnTo: the previous history entry *is* that page.
  const cameFromApp = (location.state as SignInRouteState | null)?.authReturnTo === returnTo;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, []);

  // This page has no navbar (which normally restores the session), so check the saved token here.
  useEffect(() => {
    if (hadSessionRef.current && !isAuthenticated) void dispatch(checkAuthStatus());
    // Mount only: later sign-ins come from AuthFlow.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Back to where the guest was: a real "back" when we came from there (no duplicate history entry). */
  const leave = useCallback(() => {
    if (cameFromApp && (window.history.state?.idx ?? 0) > 0) navigate(-1);
    else navigate(returnTo, { replace: true });
  }, [cameFromApp, navigate, returnTo]);

  // ?complete=1 but nothing missing (or not signed in after all): nothing to do here.
  const wantsComplete = params.get("complete") === "1";
  useEffect(() => {
    if (!isAuthenticated) return;
    if (completeProfile) return;
    if (hadSessionRef.current || wantsComplete) leave();
  }, [isAuthenticated, completeProfile, wantsComplete, leave]);

  // Leaving without signing in (Back, browser back): forget the action that was waiting for it.
  // A Google redirect unloads the page without unmounting, so its pending action survives.
  const authedRef = useRef(isAuthenticated);
  authedRef.current = isAuthenticated;
  useEffect(
    () => () => {
      if (!authedRef.current) takePendingAuthAction(returnTo);
    },
    [returnTo],
  );

  useEffect(() => {
    if (!isClerkEnabled) return;
    let alive = true;
    void fetchServerClerkConfigured().then((ok) => alive && setGoogleReady(ok));
    return () => {
      alive = false;
    };
  }, []);

  useClerkGuestResume({ active: !isAuthenticated, enabled: googleReady, returnTo });

  const goBack = () => {
    // react-router keeps the history index: go back inside the site, else home.
    if ((window.history.state?.idx ?? 0) > 0) navigate(-1);
    else navigate("/");
  };

  return (
    <MotionConfig reducedMotion="user">
      <MetaHelmet
        title={intent === "signup" ? t("site.auth.page.signUpMetaTitle") : t("site.auth.signIn.metaTitle")}
        noindex
      />
      <div className="min-h-[100dvh] bg-background lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        {/* Ocean: desktop column */}
        <aside className="relative hidden overflow-hidden lg:block lg:min-h-[100dvh]">
          <OceanScene variant="panel" />
          <BrandPanel />
        </aside>

        {/* Ocean: phone header */}
        <div className="relative h-56 overflow-hidden sm:h-64 lg:hidden">
          <OceanScene variant="header" />
          <div className="relative z-10 flex items-center justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))]">
            <button
              type="button"
              onClick={goBack}
              aria-label={t("site.auth.page.back")}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition-colors hover:bg-white/20"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <Link to="/">
              <DockNowLogo className="h-10 w-20" />
            </Link>
            <GuestLanguageSwitcher compact />
          </div>
          <p className="relative z-10 mt-5 px-6 text-center text-lg font-semibold leading-snug text-white/90">
            {t("site.auth.page.headline")}{" "}
            <span className="text-ocean-200">{t("site.auth.page.headlineAccent")}</span>
          </p>
        </div>

        {/* Form side */}
        <main className="relative -mt-8 flex min-h-[calc(100dvh-12rem)] flex-col overflow-hidden rounded-t-[2rem] bg-background lg:mt-0 lg:min-h-[100dvh] lg:rounded-none">
          <div className="hidden items-center justify-between px-10 pt-8 lg:flex">
            <button
              type="button"
              onClick={goBack}
              className="flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" />
              {t("site.auth.page.back")}
            </button>
            <div className="rounded-xl bg-navy-900 p-0.5">
              <GuestLanguageSwitcher compact className="border-none" />
            </div>
          </div>

          <div className="relative z-10 flex flex-1 items-center justify-center px-5 pb-28 pt-8 sm:px-8 lg:pb-32">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="w-full max-w-[420px] rounded-3xl bg-card sm:border sm:border-border sm:p-8 sm:shadow-xl sm:shadow-primary/5"
            >
              <AuthFlow key={completeProfile ? "complete" : "flow"} intent={intent} returnTo={returnTo} onAuthenticated={leave} completeProfile={completeProfile} />
            </motion.div>
          </div>
          <FormSideWaves />
        </main>
      </div>
    </MotionConfig>
  );
}
