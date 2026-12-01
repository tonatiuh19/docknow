import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import Layout from "@/components/Layout";
import MetaHelmet from "@/components/MetaHelmet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  requestDeactivationCode,
  confirmDeactivation,
} from "@/store/slices/profileSlice";
import { logout } from "@/store/slices/authSlice";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Loader2,
  Mail,
  ShieldOff,
  Trash2,
} from "lucide-react";
import { useGuestLocale } from "@/i18n/useGuestLocale";

const PHRASE = "delete my docknow account";
/** The confirmation phrase may be typed in English or in the site language (shown in the site language). */
const PHRASE_ES = "eliminar mi cuenta de docknow";
const isConfirmPhrase = (value: string) => [PHRASE, PHRASE_ES].includes(value.trim().toLowerCase());

const DELETION_REASONS = [
  "noLongerUse",
  "tooExpensive",
  "betterService",
  "privacy",
  "tooManyAccounts",
  "technical",
  "other",
] as const;

type Step = 1 | 2 | 3 | 4;

export default function DeleteAccount() {
  const { t, appLocale } = useGuestLocale();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { isRequestingDeactivation, isConfirmingDeactivation } = useAppSelector(
    (state) => state.profile,
  );
  const { user } = useAppSelector((state) => state.auth);

  const [step, setStep] = useState<Step>(1);
  const [email, setEmail] = useState(user?.email ?? "");
  const [reason, setReason] = useState("");
  const [phrase, setPhrase] = useState("");
  const [code, setCode] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState("");

  const codeRefs = useRef<(HTMLInputElement | null)[]>([]);

  // ─── Step 1: Send OTP ────────────────────────────────────────────────────────
  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email.trim()) {
      setError(t("site.account.deleteAccount.errors.emailRequired"));
      return;
    }
    const result = await dispatch(
      requestDeactivationCode(email.trim().toLowerCase()),
    );
    if (requestDeactivationCode.fulfilled.match(result)) {
      setStep(2);
    } else {
      setError(
        (result.payload as string) || t("site.account.deleteAccount.errors.generic"),
      );
    }
  };

  // ─── Step 2: Reason + phrase → advance to code entry ────────────────────────
  const handlePhraseConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!reason) {
      setError(t("site.account.deleteAccount.errors.reasonRequired"));
      return;
    }
    if (!isConfirmPhrase(phrase)) {
      setError(t("site.account.deleteAccount.errors.phraseMismatch"));
      return;
    }
    setStep(3);
  };

  // ─── OTP input helpers ───────────────────────────────────────────────────────
  const handleCodeChange = (index: number, value: string) => {
    if (value.length > 1) return;
    const newCode = [...code];
    newCode[index] = value;
    setCode(newCode);
    if (value && index < 5) {
      codeRefs.current[index + 1]?.focus();
    }
  };

  const handleCodeKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (e.key === "Backspace" && !code[index] && index > 0) {
      codeRefs.current[index - 1]?.focus();
    }
  };

  const handleCodePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const digits = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);
    if (!digits.length) return;
    const newCode = [...code];
    for (let i = 0; i < digits.length && i < 6; i++) newCode[i] = digits[i];
    setCode(newCode);
    const nextIndex = Math.min(digits.length, 5);
    codeRefs.current[nextIndex]?.focus();
  };

  // ─── Step 3: Confirm deactivation ───────────────────────────────────────────
  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const codeStr = code.join("");
    if (codeStr.length < 6) {
      setError(t("site.account.deleteAccount.errors.codeIncomplete"));
      return;
    }
    const result = await dispatch(
      confirmDeactivation({ email: email.trim().toLowerCase(), code: codeStr }),
    );
    if (confirmDeactivation.fulfilled.match(result)) {
      localStorage.removeItem("authToken");
      if (user) dispatch(logout());
      setStep(4);
      setTimeout(() => navigate("/"), 4000);
    } else {
      setError(
        (result.payload as string) ||
          t("site.account.deleteAccount.errors.codeInvalid"),
      );
      setCode(["", "", "", "", "", ""]);
      codeRefs.current[0]?.focus();
    }
  };

  const stepVariants = {
    hidden: { opacity: 0, x: 20 },
    visible: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -20 },
  };

  // ─── Step 4: Success ─────────────────────────────────────────────────────────
  if (step === 4) {
    return (
      <Layout>
        <MetaHelmet
          title={t("site.account.deleteAccount.deletedMetaTitle")}
          description={t("site.account.deleteAccount.deletedMetaDescription")}
        />
        <div className="min-h-screen bg-navy-950 flex items-center justify-center px-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-w-md w-full text-center"
          >
            <div className="w-20 h-20 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-10 h-10 text-red-400" />
            </div>
            <h1 className="text-3xl font-bold text-white mb-3">
              {t("site.account.deleteAccount.deactivatedTitle")}
            </h1>
            <p className="text-slate-400 leading-relaxed mb-8">
              {t("site.account.deleteAccount.deactivatedBody")}
            </p>
            <div className="flex gap-2 justify-center">
              {[0, 150, 300].map((delay) => (
                <div
                  key={delay}
                  className="w-2 h-2 rounded-full bg-red-400 animate-bounce"
                  style={{ animationDelay: `${delay}ms` }}
                />
              ))}
            </div>
          </motion.div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <MetaHelmet
        title={t("site.account.deleteAccount.metaTitle")}
        description={t("site.account.deleteAccount.metaDescription")}
      />
      <div className="min-h-screen bg-navy-950 pt-24 pb-20 px-6">
        <div className="max-w-lg mx-auto">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-10"
          >
            <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto mb-4">
              <ShieldOff className="w-7 h-7 text-red-400" />
            </div>
            <h1 className="text-2xl font-bold text-white mb-1">
              {t("site.account.deleteAccount.title")}
            </h1>
            <p className="text-slate-500 text-sm">
              {t("site.account.deleteAccount.subtitle")}
            </p>
          </motion.div>

          {/* Step indicator */}
          <div className="flex items-center justify-center gap-2 mb-10">
            {[1, 2, 3].map((s) => (
              <div key={s} className="flex items-center gap-2">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                    step > s
                      ? "bg-red-500 text-white"
                      : step === s
                        ? "bg-red-500/20 border border-red-500/50 text-red-400"
                        : "bg-slate-800 border border-slate-700 text-slate-600"
                  }`}
                >
                  {step > s ? <CheckCircle2 className="w-3.5 h-3.5" /> : s}
                </div>
                {s < 3 && (
                  <div
                    className={`w-10 h-px transition-colors ${step > s ? "bg-red-500" : "bg-slate-800"}`}
                  />
                )}
              </div>
            ))}
          </div>

          {/* Error banner */}
          <AnimatePresence>
            {error && (
              <motion.div
                key="error"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 mb-6"
              >
                <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-red-300">{error}</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Step 1: Email ── */}
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step1"
                variants={stepVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
              >
                <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-7">
                  <p className="text-slate-400 text-sm mb-6 leading-relaxed">
                    {t("site.account.deleteAccount.emailIntro")}
                  </p>
                  <form onSubmit={handleRequestCode} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                        {t("site.account.deleteAccount.emailLabel")}
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
                        <Input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder={t("site.account.deleteAccount.emailPlaceholder")}
                          className="pl-10 bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-600 focus:border-red-500/50 focus:ring-red-500/20 rounded-xl"
                          required
                        />
                      </div>
                    </div>
                    <Button
                      type="submit"
                      disabled={isRequestingDeactivation}
                      className="w-full bg-red-600 hover:bg-red-500 text-white font-semibold rounded-xl h-11 disabled:opacity-50"
                    >
                      {isRequestingDeactivation ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          {t("site.account.deleteAccount.checking")}
                        </>
                      ) : (
                        <>
                          {t("site.account.deleteAccount.continue")}
                          <ChevronRight className="w-4 h-4 ml-1" />
                        </>
                      )}
                    </Button>
                  </form>
                </div>
              </motion.div>
            )}

            {/* ── Step 2: Reason + Phrase ── */}
            {step === 2 && (
              <motion.div
                key="step2"
                variants={stepVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
              >
                <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-7">
                  <form onSubmit={handlePhraseConfirm} className="space-y-6">
                    {/* Reason */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                        {t("site.account.deleteAccount.reasonLabel")}
                      </label>
                      <select
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        className="w-full bg-slate-800 border border-slate-700 text-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-red-500/50 focus:ring-1 focus:ring-red-500/20"
                        required
                      >
                        <option value="" disabled>
                          {t("site.account.deleteAccount.reasonPlaceholder")}
                        </option>
                        {DELETION_REASONS.map((r) => (
                          <option key={r} value={r}>
                            {t(`site.account.deleteAccount.reasons.${r}`)}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Confirmation phrase */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                        {t("site.account.deleteAccount.phraseLabel")}
                      </label>
                      <div className="p-3 rounded-lg bg-slate-800/80 border border-red-500/20 mb-3 text-center">
                        <span className="font-mono text-red-300 text-sm tracking-wide select-none">
                          {appLocale === "es" ? PHRASE_ES : PHRASE}
                        </span>
                      </div>
                      <Input
                        type="text"
                        value={phrase}
                        onChange={(e) => setPhrase(e.target.value)}
                        placeholder={t("site.account.deleteAccount.phrasePlaceholder")}
                        autoComplete="off"
                        autoCorrect="off"
                        autoCapitalize="off"
                        spellCheck={false}
                        className={`bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-600 font-mono rounded-xl tracking-wide transition-colors ${
                          phrase && isConfirmPhrase(phrase)
                            ? "border-green-500/50 focus:border-green-500/70"
                            : phrase
                              ? "border-red-500/30"
                              : ""
                        }`}
                      />
                      {phrase && isConfirmPhrase(phrase) && (
                        <p className="text-green-400 text-xs mt-1.5 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> {t("site.account.deleteAccount.phraseConfirmed")}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setStep(1)}
                        className="border-slate-700 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl"
                        aria-label={t("site.account.deleteAccount.back")}
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </Button>
                      <Button
                        type="submit"
                        disabled={
                          phrase.trim().toLowerCase() !== PHRASE || !reason
                        }
                        className="flex-1 bg-red-600 hover:bg-red-500 text-white font-semibold rounded-xl h-11 disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        {t("site.account.deleteAccount.sendCode")}
                        <Mail className="w-4 h-4 ml-2" />
                      </Button>
                    </div>
                  </form>
                </div>
              </motion.div>
            )}

            {/* ── Step 3: OTP Code ── */}
            {step === 3 && (
              <motion.div
                key="step3"
                variants={stepVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
              >
                <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-7">
                  <p className="text-slate-400 text-sm mb-2 leading-relaxed">
                    {t("site.account.deleteAccount.codeSentTo")}
                  </p>
                  <p className="text-white font-semibold mb-6">{email}</p>

                  <form onSubmit={handleConfirm} className="space-y-6">
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4">
                        {t("site.account.deleteAccount.codeLabel")}
                      </label>
                      <div
                        className="flex gap-2 justify-center"
                        onPaste={handleCodePaste}
                      >
                        {code.map((digit, i) => (
                          <input
                            key={i}
                            ref={(el) => {
                              codeRefs.current[i] = el;
                            }}
                            id={`del-code-${i}`}
                            type="text"
                            inputMode="numeric"
                            maxLength={1}
                            aria-label={t("site.account.deleteAccount.digitAria", { position: i + 1 })}
                            value={digit}
                            onChange={(e) =>
                              handleCodeChange(
                                i,
                                e.target.value.replace(/\D/, ""),
                              )
                            }
                            onKeyDown={(e) => handleCodeKeyDown(i, e)}
                            className="w-11 h-14 text-center text-xl font-bold bg-slate-800 border border-slate-700 text-white rounded-xl focus:outline-none focus:border-red-500/60 focus:ring-2 focus:ring-red-500/20 transition-all caret-transparent"
                          />
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setStep(2);
                          setCode(["", "", "", "", "", ""]);
                          setError("");
                        }}
                        className="border-slate-700 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl"
                        aria-label={t("site.account.deleteAccount.back")}
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </Button>
                      <Button
                        type="submit"
                        disabled={
                          code.join("").length < 6 || isConfirmingDeactivation
                        }
                        className="flex-1 bg-red-600 hover:bg-red-500 text-white font-semibold rounded-xl h-11 disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        {isConfirmingDeactivation ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            {t("site.account.deleteAccount.deactivating")}
                          </>
                        ) : (
                          <>
                            <Trash2 className="w-4 h-4 mr-2" />
                            {t("site.account.deleteAccount.deleteButton")}
                          </>
                        )}
                      </Button>
                    </div>

                    <p className="text-center text-xs text-slate-600">
                      {t("site.account.deleteAccount.noCode")}{" "}
                      <button
                        type="button"
                        onClick={() => {
                          setCode(["", "", "", "", "", ""]);
                          setError("");
                          dispatch(
                            requestDeactivationCode(email.trim().toLowerCase()),
                          );
                        }}
                        className="text-slate-400 hover:text-slate-200 underline transition-colors"
                      >
                        {t("site.account.deleteAccount.resend")}
                      </button>
                    </p>
                  </form>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </Layout>
  );
}
