import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import { Trans } from "react-i18next";
import { useFormik } from "formik";
import * as Yup from "yup";
import { parsePhoneNumber } from "libphonenumber-js";
import { ArrowLeft, ArrowRight, Check, KeyRound, Loader2, Mail, MailCheck, RotateCw, Sparkles, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { CustomPhoneInput } from "@/components/ui/phone-input";
import ClerkOAuthButtons from "@/components/ClerkOAuthButtons";
import { isClerkEnabled } from "@/lib/clerk";
import { fetchServerClerkConfigured } from "@/lib/clerkServerConfig";
import { useGuestLocale } from "@/i18n/useGuestLocale";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  checkGuest,
  clearError,
  completeGuestProfile,
  completeSignup,
  resetAuthFlow,
  sendGuestCode,
  startSignup,
  verifyGuestCode,
  verifySignupCode,
} from "@/store/slices/authSlice";
import { cn } from "@/lib/utils";
import i18n from "@/i18n";

export type AuthIntent = "signin" | "signup";
type Step = "email" | "code" | "profile" | "success";
/** signin = existing account (code → signed in); signup = new account (code → profile → signed in). */
type Mode = "signin" | "signup";

const RESEND_SECONDS = 60;
const SUCCESS_HOLD_MS = 900;

interface AuthFlowProps {
  intent?: AuthIntent;
  returnTo?: string;
  /** Called once the guest signed in through this flow (after a short "welcome aboard" moment). */
  onAuthenticated: () => void;
  /** Google sign-in finished in place (it already navigated where it needs to, e.g. profile completion). */
  onGoogleSignedIn?: () => void;
  /**
   * Signed-in guest missing name/phone (new Google sign-up, `/sign-in?complete=1`): open straight on the
   * "Almost there" step, prefilled, and save with POST /api/auth/complete-profile.
   */
  completeProfile?: boolean;
}

/** Google first (fastest), then email; reserves its height while availability is checked. */
function GoogleSection({ returnTo, disabled, onDone }: { returnTo?: string; disabled: boolean; onDone: () => void }) {
  const { t } = useGuestLocale();
  const [available, setAvailable] = useState<boolean | null>(isClerkEnabled ? null : false);
  useEffect(() => {
    if (!isClerkEnabled) return;
    let alive = true;
    void fetchServerClerkConfigured().then((ok) => alive && setAvailable(ok));
    return () => {
      alive = false;
    };
  }, []);
  if (available === false) return null;
  return (
    <div className="space-y-4">
      {available === null ? (
        <div role="status" aria-label={t("site.auth.flow.googleLoading")} className="h-11 w-full rounded-xl skeleton-shimmer" />
      ) : (
        <ClerkOAuthButtons returnTo={returnTo} disabled={disabled} onSuccess={onDone} />
      )}
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center">
          <span className="bg-card px-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {t("site.auth.flow.orWithEmail")}
          </span>
        </div>
      </div>
    </div>
  );
}

function FieldError({ children }: { children?: ReactNode }) {
  return (
    <AnimatePresence initial={false}>
      {children ? (
        <motion.p
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          className="pt-1.5 text-xs font-medium text-destructive"
        >
          {children}
        </motion.p>
      ) : null}
    </AnimatePresence>
  );
}

function ErrorBanner({ message, action }: { message: string | null; action?: ReactNode }) {
  return (
    <AnimatePresence initial={false}>
      {message ? (
        <motion.div
          role="alert"
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          className="flex items-start justify-between gap-3 rounded-xl border border-destructive/20 bg-destructive/5 px-3.5 py-3 text-sm text-destructive"
        >
          <span>{message}</span>
          {action}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

const legalLinks = {
  terms: <Link to="/terms" target="_blank" className="font-semibold text-primary hover:underline" />,
  privacy: <Link to="/privacy" target="_blank" className="font-semibold text-primary hover:underline" />,
};

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/**
 * Guest sign in / sign up for the /sign-in and /sign-up pages.
 * One path for everyone: email → 6-digit code → (new guests only) name + phone. Accounts are created
 * only after the email is verified (verify-first sign-up API); existing guests keep the classic endpoints.
 */
export default function AuthFlow({ intent = "signin", returnTo, onAuthenticated, onGoogleSignedIn, completeProfile = false }: AuthFlowProps) {
  const { t, appLocale } = useGuestLocale();
  const dispatch = useAppDispatch();
  const { userId, hasSocialLogin, isLoading, error, isAuthenticated, user } = useAppSelector((s) => s.auth);

  const [step, setStep] = useState<Step>(completeProfile ? "profile" : "email");
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [resendLeft, setResendLeft] = useState(0);
  const [resentFlash, setResentFlash] = useState(false);
  const shake = useAnimationControls();
  const otpRef = useRef<HTMLInputElement>(null);
  const doneRef = useRef(false);

  // Fresh start every time the flow mounts (modal reopened, page revisited).
  useEffect(() => {
    dispatch(resetAuthFlow());
  }, [dispatch]);

  // Resend countdown.
  useEffect(() => {
    if (resendLeft <= 0) return;
    const id = window.setTimeout(() => setResendLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [resendLeft]);

  // Signed in by this flow (code or profile step): celebrate briefly, then hand back.
  // Google sessions are handled by onGoogleSignedIn: they choose their own destination.
  useEffect(() => {
    // Completing a profile: already signed in, success comes from the save itself.
    if (completeProfile || !isAuthenticated || doneRef.current || (step !== "code" && step !== "profile")) return;
    doneRef.current = true;
    setStep("success");
  }, [completeProfile, isAuthenticated, step]);

  // Hand back after the success moment. Its own effect (keyed on the step only): scheduling it next to
  // setStep("success") let the step change's cleanup cancel the timer, leaving "Taking you back…" stuck.
  const onAuthenticatedRef = useRef(onAuthenticated);
  onAuthenticatedRef.current = onAuthenticated;
  useEffect(() => {
    if (step !== "success") return;
    const id = window.setTimeout(() => onAuthenticatedRef.current(), SUCCESS_HOLD_MS);
    return () => window.clearTimeout(id);
  }, [step]);

  // Wrong code: shake, clear, refocus.
  useEffect(() => {
    if (step !== "code" || !error) return;
    void shake.start({ x: [0, -10, 10, -7, 7, -3, 0], transition: { duration: 0.45 } });
    setCode("");
    otpRef.current?.focus();
  }, [error, step, shake]);

  const cooldownMessage = i18n.t("errors.codes.cooldown");

  /** Email a code for the current mode; a "wait a minute" answer still means a valid code is on its way. */
  const sendCode = useCallback(
    async (target: string, nextMode: Mode, knownUserId?: number | null) => {
      const result =
        nextMode === "signin" && knownUserId
          ? await dispatch(sendGuestCode({ userId: knownUserId, email: target }))
          : await dispatch(startSignup(target));
      const ok = result.meta.requestStatus === "fulfilled";
      if (ok || result.payload === cooldownMessage) {
        if (!ok) dispatch(clearError());
        setResendLeft(RESEND_SECONDS);
        return true;
      }
      return false;
    },
    [dispatch, cooldownMessage],
  );

  const emailForm = useFormik({
    initialValues: { email: "" },
    validationSchema: Yup.object({
      email: Yup.string()
        .trim()
        .required(t("site.auth.flow.validation.emailRequired"))
        .email(t("site.auth.flow.validation.emailInvalid")),
    }),
    validateOnBlur: true,
    validateOnChange: false,
    onSubmit: async ({ email: raw }) => {
      const target = raw.trim().toLowerCase();
      const checked = await dispatch(checkGuest(target));
      if (!checkGuest.fulfilled.match(checked)) return;
      const exists = Boolean(checked.payload.exists && checked.payload.userId);
      const nextMode: Mode = exists ? "signin" : "signup";
      if (await sendCode(target, nextMode, checked.payload.userId)) {
        setEmail(target);
        setMode(nextMode);
        setCode("");
        setStep("code");
      }
    },
  });

  const submitCode = useCallback(
    async (value: string) => {
      if (value.length !== 6 || isLoading) return;
      if (mode === "signin" && userId) {
        await dispatch(verifyGuestCode({ userId, code: value }));
      } else {
        const res = await dispatch(verifySignupCode({ email, code: value }));
        if (verifySignupCode.fulfilled.match(res)) setStep("profile");
      }
    },
    [dispatch, email, isLoading, mode, userId],
  );

  const resend = async () => {
    if (resendLeft > 0 || isLoading) return;
    dispatch(clearError());
    if (await sendCode(email, mode, userId)) {
      setCode("");
      setResentFlash(true);
      window.setTimeout(() => setResentFlash(false), 2500);
      otpRef.current?.focus();
    }
  };

  const backToEmail = () => {
    dispatch(resetAuthFlow());
    setStep("email");
    setCode("");
    setResendLeft(0);
  };

  const defaultCountry = appLocale.startsWith("es") ? "MX" : "US";
  const profileForm = useFormik({
    initialValues: { fullName: completeProfile ? String(user?.full_name || "").trim() : "", phone: "", adult: false },
    validationSchema: Yup.object({
      fullName: Yup.string()
        .trim()
        .required(t("site.auth.flow.validation.nameRequired"))
        .min(2, t("site.auth.flow.validation.nameShort")),
      phone: Yup.string()
        .required(t("site.auth.flow.validation.phoneRequired"))
        .test("valid-phone", t("site.auth.flow.validation.phoneInvalid"), (v) => {
          try {
            return !!v && parsePhoneNumber(v).isValid();
          } catch {
            return false;
          }
        }),
      adult: Yup.boolean().oneOf([true], t("site.auth.flow.validation.adultRequired")),
    }),
    validateOnChange: false,
    onSubmit: async (values) => {
      const parsed = parsePhoneNumber(values.phone);
      const profile = {
        fullName: values.fullName.trim(),
        phone: parsed.nationalNumber,
        phoneCode: `+${parsed.countryCallingCode}`,
        // The phone's country: one less field, and the two can no longer disagree.
        countryCode: parsed.country || defaultCountry,
        adultConfirmed: values.adult,
      };
      if (completeProfile) {
        const res = await dispatch(completeGuestProfile(profile));
        if (completeGuestProfile.fulfilled.match(res) && !doneRef.current) {
          doneRef.current = true;
          setStep("success");
        }
        return;
      }
      await dispatch(completeSignup(profile));
    },
  });

  const signupExpired = !!error && error === i18n.t("errors.codes.signup_expired");
  const firstName = String(user?.full_name || "").trim().split(/\s+/)[0] || "";

  const progress = useMemo(() => {
    if (step === "email") return { step: 1, total: mode === "signup" ? 3 : 2 };
    if (step === "code") return { step: 2, total: mode === "signup" ? 3 : 2 };
    if (step === "profile") return { step: 3, total: 3 };
    return null;
  }, [step, mode]);

  const title =
    step === "email"
      ? t(intent === "signup" ? "site.auth.flow.titles.signup" : "site.auth.flow.titles.signin")
      : t(`site.auth.flow.titles.${step}`);
  const subtitle =
    step === "email"
      ? t(intent === "signup" ? "site.auth.flow.subtitles.signup" : "site.auth.flow.subtitles.signin")
      : step === "code"
        ? t("site.auth.flow.subtitles.code", { email })
        : step === "profile" && completeProfile
          ? t("site.auth.flow.subtitles.complete")
          : t(`site.auth.flow.subtitles.${step}`);
  const StepIcon = step === "email" ? Mail : step === "code" ? KeyRound : step === "profile" ? User : Check;

  const slide = {
    initial: { opacity: 0, x: 24 },
    animate: { opacity: 1, x: 0, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } },
    exit: { opacity: 0, x: -24, transition: { duration: 0.2 } },
  };

  return (
    <div className="w-full space-y-7">
      {/* Progress: a filling tide line */}
      {progress && step !== "email" && !completeProfile && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <button
              type="button"
              onClick={backToEmail}
              className="flex items-center gap-1 rounded-md transition-colors hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t("site.auth.page.back")}
            </button>
            <span>{t("site.auth.flow.stepOf", progress)}</span>
          </div>
          <div className="h-1 overflow-hidden rounded-full bg-muted">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-ocean-400 to-primary"
              initial={false}
              animate={{ width: `${(progress.step / progress.total) * 100}%` }}
              transition={{ type: "spring", stiffness: 120, damping: 20 }}
            />
          </div>
        </div>
      )}

      {/* Title */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={`${step}-${intent}`} {...slide} className="flex items-start gap-3.5">
          <span
            className={cn(
              "flex shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary",
              "h-12 w-12",
              step === "success" && "bg-primary text-primary-foreground",
            )}
          >
            <StepIcon className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-[1.75rem]">
              {step === "success" && firstName ? t("site.auth.flow.welcomeName", { name: firstName }) : title}
            </h1>
            <p className="mt-1 break-words text-sm text-muted-foreground">{subtitle}</p>
          </div>
        </motion.div>
      </AnimatePresence>

      <AnimatePresence mode="wait" initial={false}>
        {step === "email" && (
          <motion.div key="email" {...slide} className="space-y-5">
            <GoogleSection returnTo={returnTo} disabled={isLoading} onDone={() => onGoogleSignedIn?.()} />

            <form onSubmit={emailForm.handleSubmit} noValidate className="space-y-4">
              <div>
                <Label htmlFor="auth-email" className="text-sm font-semibold text-foreground">
                  {t("site.auth.flow.emailLabel")}
                </Label>
                <div className="relative mt-2">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="auth-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    autoFocus
                    placeholder={t("site.auth.flow.emailPlaceholder")}
                    aria-invalid={!!emailForm.errors.email}
                    className="h-12 rounded-xl pl-10 text-base sm:text-sm"
                    {...emailForm.getFieldProps("email")}
                    onChange={(e) => {
                      emailForm.handleChange(e);
                      if (error) dispatch(clearError());
                    }}
                  />
                </div>
                <FieldError>{emailForm.touched.email && emailForm.errors.email}</FieldError>
              </div>

              <ErrorBanner message={error} />

              <Button type="submit" disabled={isLoading} className="group h-12 w-full rounded-xl text-base font-semibold shadow-lg shadow-primary/20">
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {t("site.auth.flow.sending")}
                  </>
                ) : (
                  <>
                    {t("site.auth.flow.continue")}
                    <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </>
                )}
              </Button>

              <p className="flex items-center justify-center gap-2 text-center text-xs text-muted-foreground">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-primary" />
                {t("site.auth.flow.noPassword")}
              </p>
            </form>

            <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
              <Trans i18nKey="site.auth.flow.legal" components={legalLinks} />
            </p>
          </motion.div>
        )}

        {step === "code" && (
          <motion.form
            key="code"
            {...slide}
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              void submitCode(code);
            }}
          >
            <div className="flex items-center justify-between gap-3 rounded-xl bg-muted/60 px-3.5 py-2.5 text-sm">
              <span className="flex min-w-0 items-center gap-2 text-foreground">
                <MailCheck className="h-4 w-4 shrink-0 text-primary" />
                <span className="truncate font-medium">{email}</span>
              </span>
              <button type="button" onClick={backToEmail} className="shrink-0 text-xs font-semibold text-primary hover:underline">
                {t("site.auth.flow.change")}
              </button>
            </div>

            {mode === "signup" ? (
              <p className="text-xs text-muted-foreground">{t("site.auth.flow.newAccountHint")}</p>
            ) : hasSocialLogin && isClerkEnabled ? (
              <p className="rounded-xl border border-primary/20 bg-primary/5 px-3.5 py-3 text-xs text-primary">
                {t("site.auth.flow.googleHint")}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">{t("site.auth.flow.existingAccountHint")}</p>
            )}

            <motion.div animate={shake} className="flex justify-center">
              <InputOTP
                ref={otpRef}
                maxLength={6}
                value={code}
                onChange={(v) => {
                  setCode(v.replace(/\D/g, ""));
                  if (error) dispatch(clearError());
                }}
                onComplete={(v: string) => void submitCode(v)}
                inputMode="numeric"
                pattern="^[0-9]*$"
                autoComplete="one-time-code"
                autoFocus
                disabled={isLoading}
                aria-label={t("site.auth.flow.codeLabel")}
                containerClassName="gap-2"
              >
                <InputOTPGroup className="gap-1.5 sm:gap-2.5">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <InputOTPSlot
                      key={i}
                      index={i}
                      className={cn(
                        "h-14 w-11 rounded-xl border-2 border-l-2 text-2xl font-bold text-foreground first:rounded-l-xl last:rounded-r-xl sm:w-12",
                        error ? "border-destructive/50" : "border-input",
                      )}
                    />
                  ))}
                </InputOTPGroup>
              </InputOTP>
            </motion.div>

            <ErrorBanner message={error} />

            <Button type="submit" disabled={isLoading || code.length !== 6} className="h-12 w-full rounded-xl text-base font-semibold">
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t("site.auth.flow.verifying")}
                </>
              ) : (
                t("site.auth.flow.verify")
              )}
            </Button>

            <div className="flex flex-col items-center gap-2 text-center">
              <AnimatePresence mode="wait" initial={false}>
                {resentFlash ? (
                  <motion.span
                    key="sent"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="flex items-center gap-1.5 text-sm font-semibold text-primary"
                  >
                    <Check className="h-4 w-4" />
                    {t("site.auth.flow.resent")}
                  </motion.span>
                ) : (
                  <motion.button
                    key="resend"
                    type="button"
                    onClick={() => void resend()}
                    disabled={resendLeft > 0 || isLoading}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex items-center gap-1.5 text-sm font-semibold text-primary transition-opacity hover:underline disabled:cursor-default disabled:text-muted-foreground disabled:no-underline"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                    {resendLeft > 0 ? t("site.auth.flow.resendIn", { time: mmss(resendLeft) }) : t("site.auth.flow.resend")}
                  </motion.button>
                )}
              </AnimatePresence>
              <p className="max-w-xs text-xs text-muted-foreground">{t("site.auth.flow.codeHelp")}</p>
            </div>
          </motion.form>
        )}

        {step === "profile" && (
          <motion.form key="profile" {...slide} onSubmit={profileForm.handleSubmit} noValidate className="space-y-4">
            <div>
              <Label htmlFor="auth-name" className="text-sm font-semibold text-foreground">
                {t("site.auth.flow.fullName")}
              </Label>
              <div className="relative mt-2">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="auth-name"
                  autoComplete="name"
                  autoFocus
                  placeholder={t("site.auth.flow.fullNamePlaceholder")}
                  aria-invalid={!!profileForm.errors.fullName}
                  className="h-12 rounded-xl pl-10 text-base sm:text-sm"
                  {...profileForm.getFieldProps("fullName")}
                />
              </div>
              <FieldError>{profileForm.touched.fullName && profileForm.errors.fullName}</FieldError>
            </div>

            <div>
              <Label htmlFor="auth-phone" className="text-sm font-semibold text-foreground">
                {t("site.auth.flow.phone")}
              </Label>
              <CustomPhoneInput
                value={profileForm.values.phone}
                onChange={(v) => {
                  void profileForm.setFieldValue("phone", v || "", false);
                }}
                defaultCountry={defaultCountry}
                id="auth-phone"
                aria-invalid={profileForm.submitCount > 0 && !!profileForm.errors.phone}
                placeholder={t("site.auth.flow.phonePlaceholder")}
                className="mt-2"
              />
              <p className="pt-1.5 text-xs text-muted-foreground">{t("site.auth.flow.phoneHelp")}</p>
              <FieldError>{profileForm.submitCount > 0 && profileForm.errors.phone}</FieldError>
            </div>

            <div>
              <label htmlFor="auth-adult" className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3.5 transition-colors hover:border-primary/30">
                <Checkbox
                  id="auth-adult"
                  checked={profileForm.values.adult}
                  onCheckedChange={(v) => void profileForm.setFieldValue("adult", v === true, false)}
                  className="mt-0.5"
                />
                <span className="text-sm leading-snug text-foreground">
                  <Trans i18nKey="site.auth.flow.adult" components={legalLinks} />
                </span>
              </label>
              <FieldError>{profileForm.submitCount > 0 && profileForm.errors.adult}</FieldError>
            </div>

            <ErrorBanner
              message={error}
              action={
                signupExpired ? (
                  <button type="button" onClick={backToEmail} className="shrink-0 text-xs font-bold underline">
                    {t("site.auth.flow.startAgain")}
                  </button>
                ) : undefined
              }
            />

            <Button type="submit" disabled={isLoading} className="h-12 w-full rounded-xl text-base font-semibold shadow-lg shadow-primary/20">
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t("site.auth.flow.creating")}
                </>
              ) : (
                t("site.auth.flow.createAccount")
              )}
            </Button>
          </motion.form>
        )}

        {step === "success" && (
          <motion.div key="success" {...slide} className="flex flex-col items-center py-6">
            {/* Check mark rising out of a filling wave */}
            <div className="relative h-24 w-24 overflow-hidden rounded-full bg-primary/10 ring-4 ring-primary/15">
              <motion.div
                className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-primary to-ocean-400"
                initial={{ height: "0%" }}
                animate={{ height: "100%" }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              />
              <motion.div
                className="absolute inset-0 flex items-center justify-center text-primary-foreground"
                initial={{ scale: 0, rotate: -30 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: 0.35, type: "spring", stiffness: 300, damping: 16 }}
              >
                <Check className="h-10 w-10" strokeWidth={3} />
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
