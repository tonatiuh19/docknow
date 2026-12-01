import { useEffect } from "react";
import i18n from "@/i18n";
import { normalizeAppLocale } from "@/i18n/localeStorage";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { saveGuestLocale } from "@/store/slices/authSlice";

/**
 * Keeps the signed-in guest's saved language (users.preferred_locale) in sync with the site language,
 * so guest emails arrive in the language they browse in. Saves once after sign-in and on every EN/ES switch.
 */
export default function GuestLocaleSync() {
  const dispatch = useAppDispatch();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    const save = (lng?: string) => void dispatch(saveGuestLocale(normalizeAppLocale(lng || i18n.language)));
    save();
    i18n.on("languageChanged", save);
    return () => {
      i18n.off("languageChanged", save);
    };
  }, [dispatch, isAuthenticated]);

  return null;
}
