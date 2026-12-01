import { useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@clerk/clerk-react";
import SignInModal from "@/components/SignInModal";
import Layout from "@/components/Layout";
import MetaHelmet from "@/components/MetaHelmet";
import { isClerkEnabled } from "@/lib/clerk";
import { resumeClerkGuestSession } from "@/utils/clerkGuestSync";
import {
  clearGuestIntentionalLogout,
  shouldSkipClerkGuestResume,
} from "@/utils/guestSessionLogout";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useGuestLocale } from "@/i18n/useGuestLocale";

export default function SignInPage() {
  const navigate = useNavigate();
  const { t } = useGuestLocale();
  const dispatch = useAppDispatch();
  const [params] = useSearchParams();
  const returnTo = params.get("returnTo") || "/discover";
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const { isLoaded: clerkLoaded, isSignedIn, getToken } = useAuth();
  const clerkResumeAttemptedRef = useRef(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      navigate(returnTo, { replace: true });
    }
  }, [isAuthenticated, navigate, returnTo]);

  useEffect(() => {
    const intentionalLogout = shouldSkipClerkGuestResume();
    if (
      !isClerkEnabled ||
      !clerkLoaded ||
      !isSignedIn ||
      isAuthenticated ||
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
    void resumeClerkGuestSession({
      dispatch,
      getToken,
      returnTo,
    }).then((resumed) => {
      if (resumed.ok) {
        navigate(resumed.path, { replace: true });
      }
    });
  }, [clerkLoaded, dispatch, getToken, isAuthenticated, isSignedIn, navigate, returnTo]);

  return (
    <Layout>
      <MetaHelmet title={t("site.auth.signIn.metaTitle")} noindex />
      <div className="min-h-[60vh]" />
      <SignInModal
        isOpen
        onClose={() => navigate("/discover", { replace: true })}
        onSuccess={() => navigate(returnTo, { replace: true })}
        returnTo={returnTo}
        forceOpen
      />
    </Layout>
  );
}
