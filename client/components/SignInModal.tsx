import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useOptionalAuth, useOptionalClerk } from "@/lib/clerkHooks";
import {
  X,
  Mail,
  Lock,
  User,
  Phone,
  Loader2,
  Check,
  Calendar,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CustomPhoneInput } from "@/components/ui/phone-input";
import { DateOfBirthInput } from "@/components/ui/date-of-birth-input";
import { CountrySelector } from "@/components/ui/country-selector";
import { parsePhoneNumber } from "libphonenumber-js";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  checkGuest,
  sendGuestCode,
  registerGuest,
  verifyGuestCode,
  clearError,
} from "@/store/slices/authSlice";
import ClerkOAuthButtons from "@/components/ClerkOAuthButtons";
import { isClerkEnabled } from "@/lib/clerk";
import { fetchServerClerkConfigured } from "@/lib/clerkServerConfig";
import {
  clearClerkSessionAfterFailedResume,
  clerkResumePath,
  resumeClerkGuestSession,
} from "@/utils/clerkGuestSync";
import {
  clearGuestIntentionalLogout,
  shouldSkipClerkGuestResume,
} from "@/utils/guestSessionLogout";
import { useGuestLocale } from "@/i18n/useGuestLocale";

interface SignInModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: any) => void;
  returnTo?: string;
  forceOpen?: boolean;
}

type Step = "email" | "verify" | "register";

const SignInModal: React.FC<SignInModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  returnTo,
  forceOpen = false,
}) => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { t, translateError } = useGuestLocale();
  // Safe without a Clerk key (no <ClerkProvider>): see lib/clerkHooks.ts.
  const clerk = useOptionalClerk();
  const { isLoaded: clerkLoaded, isSignedIn, getToken } = useOptionalAuth();
  const clerkResumeAttemptedRef = useRef(false);
  const { userId, userExists, hasSocialLogin, isLoading, error, user, isAuthenticated } =
    useAppSelector((state) => state.auth);

  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [socialHint, setSocialHint] = useState(false);
  const [serverClerkOk, setServerClerkOk] = useState(false);
  const googleSignInAvailable = isClerkEnabled && serverClerkOk;
  const [code, setCode] = useState(["", "", "", "", "", ""]);
  const [userInfo, setUserInfo] = useState({
    name: "",
    phone: "",
    dateOfBirth: "",
    countryCode: "US",
  });
  const [phoneError, setPhoneError] = useState("");
  const [dobError, setDobError] = useState("");

  // Clear error when modal opens
  useEffect(() => {
    if (isOpen) {
      dispatch(clearError());
    }
  }, [isOpen, dispatch]);

  useEffect(() => {
    if (!isOpen || !isClerkEnabled) {
      setServerClerkOk(false);
      return;
    }
    let cancelled = false;
    void fetchServerClerkConfigured().then((ok) => {
      if (!cancelled) setServerClerkOk(ok);
    });
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  // Handle successful authentication
  useEffect(() => {
    if (isOpen && isAuthenticated && user) {
      onSuccess(user);
    }
  }, [isOpen, isAuthenticated, user, onSuccess]);

  // Resume Clerk session when modal opens after OAuth redirect landed on sign-in
  useEffect(() => {
    if (!isOpen || !googleSignInAvailable || isAuthenticated) return;
    const intentionalLogout = shouldSkipClerkGuestResume();
    if (
      !clerkLoaded ||
      !isSignedIn ||
      clerkResumeAttemptedRef.current ||
      intentionalLogout
    ) {
      if (intentionalLogout) {
        clearGuestIntentionalLogout();
        clerkResumeAttemptedRef.current = true;
      }
      return;
    }

    clerkResumeAttemptedRef.current = true;
    const resolvedReturnTo =
      returnTo ?? `${window.location.pathname}${window.location.search}`;

    void resumeClerkGuestSession({
      dispatch,
      getToken,
      returnTo: resolvedReturnTo,
    }).then(async (resumed) => {
      if (resumed.ok) {
        const path = clerkResumePath(resumed);
        if (path) {
          navigate(path, { replace: true });
          onSuccess(user);
        }
        return;
      }
      await clearClerkSessionAfterFailedResume(clerk, "sync_failed");
      clerkResumeAttemptedRef.current = false;
    });
  }, [
    clerk,
    clerkLoaded,
    dispatch,
    getToken,
    googleSignInAvailable,
    isAuthenticated,
    isOpen,
    isSignedIn,
    navigate,
    onSuccess,
    returnTo,
    user,
  ]);

  useEffect(() => {
    if (!isOpen) {
      clerkResumeAttemptedRef.current = false;
    }
  }, [isOpen]);

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const result = await dispatch(checkGuest(email));

    if (checkGuest.fulfilled.match(result)) {
      if (result.payload.hasSocialLogin && googleSignInAvailable) {
        setSocialHint(true);
        // Still allow email OTP as an alternative; do not block submit path entirely.
      }
      if (result.payload.exists && result.payload.userId) {
        await dispatch(sendGuestCode({ userId: result.payload.userId, email }));
        setStep("verify");
      } else {
        setStep("register");
      }
    }
  };

  const handleCodeChange = (index: number, value: string) => {
    if (value.length > 1) return;
    const newCode = [...code];
    newCode[index] = value;
    setCode(newCode);

    // Auto-focus next input
    if (value && index < 5) {
      const nextInput = document.getElementById(`code-${index + 1}`);
      nextInput?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text");
    const digits = pastedData.replace(/\D/g, "").slice(0, 6);

    if (digits.length > 0) {
      const newCode = [...code];
      for (let i = 0; i < digits.length && i < 6; i++) {
        newCode[i] = digits[i];
      }
      setCode(newCode);

      // Focus the last filled input or next empty one
      const nextIndex = Math.min(digits.length, 5);
      const nextInput = document.getElementById(`code-${nextIndex}`);
      nextInput?.focus();
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();

    const codeString = code.join("");

    if (userId) {
      // User exists or was just registered - verify the code
      await dispatch(verifyGuestCode({ userId, code: codeString }));
    } else {
      // This should not happen with the new flow, but fallback
      console.error("No userId available for verification");
    }
  };

  // Validate age (must be 18+)
  const validateAge = (dateOfBirth: string): boolean => {
    if (!dateOfBirth) {
      setDobError(t("site.auth.signIn.errors.dobRequired"));
      return false;
    }

    const today = new Date();
    const birthDate = new Date(dateOfBirth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();

    if (
      monthDiff < 0 ||
      (monthDiff === 0 && today.getDate() < birthDate.getDate())
    ) {
      age--;
    }

    if (age < 18) {
      setDobError(t("site.auth.signIn.errors.mustBe18"));
      return false;
    }

    setDobError("");
    return true;
  };

  // Validate phone number
  const validatePhone = (phone: string): boolean => {
    if (!phone) {
      setPhoneError(t("site.auth.signIn.errors.phoneRequired"));
      return false;
    }

    try {
      const phoneNumber = parsePhoneNumber(phone);
      if (!phoneNumber || !phoneNumber.isValid()) {
        setPhoneError(t("site.auth.signIn.errors.phoneInvalid"));
        return false;
      }
      setPhoneError("");
      return true;
    } catch {
      setPhoneError(t("site.auth.signIn.errors.phoneInvalid"));
      return false;
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate all fields
    const isPhoneValid = validatePhone(userInfo.phone);
    const isAgeValid = validateAge(userInfo.dateOfBirth);

    if (!isPhoneValid || !isAgeValid) {
      return;
    }

    // Parse phone number to get country code and national number
    let phoneCode = "";
    let nationalNumber = "";

    try {
      const phoneNumber = parsePhoneNumber(userInfo.phone);
      if (phoneNumber) {
        phoneCode = `+${phoneNumber.countryCallingCode}`;
        nationalNumber = phoneNumber.nationalNumber;
      }
    } catch (error) {
      console.error("Error parsing phone number:", error);
    }

    // Register new user
    const registerResult = await dispatch(
      registerGuest({
        email,
        fullName: userInfo.name,
        phone: nationalNumber || userInfo.phone,
        phoneCode,
        countryCode: userInfo.countryCode,
        dateOfBirth: userInfo.dateOfBirth,
      }),
    );

    if (
      registerGuest.fulfilled.match(registerResult) &&
      registerResult.payload.userId
    ) {
      // Send verification code to new user
      const sendCodeResult = await dispatch(
        sendGuestCode({
          userId: registerResult.payload.userId,
          email,
        }),
      );

      if (sendGuestCode.fulfilled.match(sendCodeResult)) {
        // Clear any previous code and go to verify step
        setCode(["", "", "", "", "", ""]);
        setStep("verify");
      }
    }
  };

  const handleReset = () => {
    setStep("email");
    setEmail("");
    setSocialHint(false);
    setCode(["", "", "", "", "", ""]);
    setUserInfo({ name: "", phone: "", dateOfBirth: "", countryCode: "US" });
    setPhoneError("");
    setDobError("");
    dispatch(clearError());
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
          />

          {/* Modal */}
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header with gradient */}
            <div className="bg-gradient-to-r from-ocean-600 to-ocean-700 p-6 text-white">
              {!forceOpen ? (
                <button
                  onClick={onClose}
                  aria-label={t("site.auth.signIn.close")}
                  className="absolute top-4 right-4 text-white/80 hover:text-white transition-colors"
                >
                  <X className="h-6 w-6" />
                </button>
              ) : null}

              <div className="flex items-center gap-3 mb-2">
                <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                  {step === "email" && <Mail className="h-6 w-6" />}
                  {step === "verify" && <Lock className="h-6 w-6" />}
                  {step === "register" && <User className="h-6 w-6" />}
                </div>
                <div>
                  <h2 className="text-2xl font-bold">
                    {step === "email" && t("site.auth.signIn.titles.email")}
                    {step === "verify" && t("site.auth.signIn.titles.verify")}
                    {step === "register" && t("site.auth.signIn.titles.register")}
                  </h2>
                  <p className="text-white/80 text-sm">
                    {step === "email" && t("site.auth.signIn.subtitles.email")}
                    {step === "verify" && t("site.auth.signIn.subtitles.verify")}
                    {step === "register" && t("site.auth.signIn.subtitles.register")}
                  </p>
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="p-6">
              <AnimatePresence mode="wait">
                {/* Step 1: Email */}
                {step === "email" && (
                  <motion.form
                    key="email"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    onSubmit={handleEmailSubmit}
                    className="space-y-4"
                  >
                    <div>
                      <Label
                        htmlFor="email"
                        className="text-gray-700 font-medium"
                      >
                        {t("site.auth.signIn.emailLabel")}
                      </Label>
                      <Input
                        id="email"
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (socialHint) setSocialHint(false);
                        }}
                        placeholder={t("site.auth.signIn.emailPlaceholder")}
                        className="mt-2 h-12"
                        required
                        autoFocus
                      />
                    </div>

                    {(socialHint || hasSocialLogin) && googleSignInAvailable ? (
                      <div className="rounded-lg border border-primary/20 bg-primary/5 px-3 py-2.5 text-sm text-primary">
                        {t("site.auth.signIn.googleHint")}
                      </div>
                    ) : null}

                    {error && (
                      <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                        {translateError(error)}
                      </div>
                    )}

                    <Button
                      type="submit"
                      disabled={isLoading || !email}
                      className="w-full h-12 bg-gradient-to-r from-ocean-600 to-ocean-700 hover:from-ocean-700 hover:to-ocean-800 text-white font-semibold"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                          {t("site.auth.signIn.sendingCode")}
                        </>
                      ) : (
                        <>{t("site.auth.signIn.continueWithEmail")}</>
                      )}
                    </Button>

                    {googleSignInAvailable ? (
                      <>
                        <div className="relative py-1">
                          <div className="absolute inset-0 flex items-center">
                            <span className="w-full border-t border-gray-200" />
                          </div>
                          <div className="relative flex justify-center text-xs uppercase">
                            <span className="bg-white px-3 text-gray-400 tracking-wide">
                              {t("site.auth.signIn.orContinueWith")}
                            </span>
                          </div>
                        </div>
                        <ClerkOAuthButtons
                          onSuccess={() => onSuccess(user)}
                          returnTo={returnTo}
                          disabled={isLoading}
                        />
                      </>
                    ) : null}

                    <div className="p-3 bg-ocean-50 border border-ocean-200 rounded-lg">
                      <p className="text-xs text-gray-700 leading-relaxed">
                        <strong className="text-ocean-700">
                          {t("site.auth.signIn.whyCodeTitle")}
                        </strong>{" "}
                        {t("site.auth.signIn.whyCodeBody")}
                      </p>
                    </div>

                    <p className="text-center text-sm text-gray-500">
                      {t("site.auth.signIn.willSendCode")}
                    </p>
                  </motion.form>
                )}

                {/* Step 2: Verify Code */}
                {step === "verify" && (
                  <motion.form
                    key="verify"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    onSubmit={handleVerifyCode}
                    className="space-y-4"
                  >
                    <div>
                      <p className="text-gray-600 text-sm mb-4">
                        {t("site.auth.signIn.codeSentTo")} <strong>{email}</strong>
                      </p>

                      <div className="flex gap-2 justify-center">
                        {code.map((digit, index) => (
                          <input
                            key={index}
                            id={`code-${index}`}
                            type="text"
                            inputMode="numeric"
                            maxLength={1}
                            value={digit}
                            onChange={(e) =>
                              handleCodeChange(index, e.target.value)
                            }
                            onPaste={handlePaste}
                            className="w-12 h-14 text-center text-2xl font-bold border-2 border-gray-200 rounded-lg focus:border-ocean-500 focus:ring-2 focus:ring-ocean-200 transition-all"
                            autoFocus={index === 0}
                            aria-label={t("site.auth.signIn.digitLabel", { index: index + 1 })}
                          />
                        ))}
                      </div>
                    </div>

                    {error && (
                      <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                        {translateError(error)}
                      </div>
                    )}

                    <Button
                      type="submit"
                      disabled={isLoading || code.some((d) => !d)}
                      className="w-full h-12 bg-gradient-to-r from-ocean-600 to-ocean-700 hover:from-ocean-700 hover:to-ocean-800 text-white font-semibold"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                          {t("site.auth.signIn.verifying")}
                        </>
                      ) : (
                        <>{t("site.auth.signIn.verifyCode")}</>
                      )}
                    </Button>

                    <button
                      type="button"
                      onClick={handleReset}
                      className="w-full text-sm text-ocean-600 hover:text-ocean-700 font-medium"
                    >
                      {t("site.auth.signIn.useDifferentEmail")}
                    </button>
                  </motion.form>
                )}

                {/* Step 3: Register */}
                {step === "register" && (
                  <motion.form
                    key="register"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    onSubmit={handleRegister}
                    className="space-y-4"
                  >
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg flex items-center gap-2 text-blue-700 text-sm">
                      <User className="h-5 w-5" />
                      <span>{t("site.auth.signIn.welcome")}</span>
                    </div>

                    <div>
                      <Label
                        htmlFor="name"
                        className="text-gray-700 font-medium"
                      >
                        {t("site.auth.signIn.fullName")}
                      </Label>
                      <Input
                        id="name"
                        type="text"
                        value={userInfo.name}
                        onChange={(e) =>
                          setUserInfo({ ...userInfo, name: e.target.value })
                        }
                        placeholder={t("site.auth.signIn.fullNamePlaceholder")}
                        className="mt-2 h-12"
                        required
                        autoFocus
                      />
                    </div>

                    <div>
                      <Label
                        htmlFor="dateOfBirth"
                        className="text-gray-700 font-medium"
                      >
                        {t("site.auth.signIn.dateOfBirth")}
                        <span className="text-xs text-gray-500 ml-2">
                          {t("site.auth.signIn.mustBe18Hint")}
                        </span>
                      </Label>
                      <DateOfBirthInput
                        value={userInfo.dateOfBirth}
                        onChange={(date) =>
                          setUserInfo({ ...userInfo, dateOfBirth: date })
                        }
                        error={dobError}
                        className="mt-2"
                      />
                    </div>

                    <div>
                      <Label
                        htmlFor="country"
                        className="text-gray-700 font-medium"
                      >
                        {t("site.auth.signIn.country")}
                      </Label>
                      <CountrySelector
                        value={userInfo.countryCode}
                        onValueChange={(value) =>
                          setUserInfo({ ...userInfo, countryCode: value })
                        }
                        className="mt-2"
                      />
                    </div>

                    <div>
                      <Label
                        htmlFor="phone"
                        className="text-gray-700 font-medium"
                      >
                        {t("site.auth.signIn.phone")}
                      </Label>
                      <CustomPhoneInput
                        value={userInfo.phone}
                        onChange={(value) => {
                          setUserInfo({ ...userInfo, phone: value || "" });
                          if (phoneError) setPhoneError("");
                        }}
                        placeholder={t("site.auth.signIn.phonePlaceholder")}
                        defaultCountry={userInfo.countryCode as any}
                        className="mt-2"
                      />
                      {phoneError && (
                        <p className="mt-1 text-sm text-red-600">
                          {phoneError}
                        </p>
                      )}
                    </div>

                    {error && (
                      <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                        {translateError(error)}
                      </div>
                    )}

                    <Button
                      type="submit"
                      disabled={
                        isLoading ||
                        !userInfo.name ||
                        !userInfo.phone ||
                        !userInfo.dateOfBirth ||
                        !userInfo.countryCode ||
                        phoneError !== "" ||
                        dobError !== ""
                      }
                      className="w-full h-12 bg-gradient-to-r from-ocean-600 to-ocean-700 hover:from-ocean-700 hover:to-ocean-800 text-white font-semibold"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                          {t("site.auth.signIn.creatingAccount")}
                        </>
                      ) : (
                        <>{t("site.auth.signIn.completeSignup")}</>
                      )}
                    </Button>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default SignInModal;
