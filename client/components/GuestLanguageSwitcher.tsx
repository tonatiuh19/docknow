import { useGuestLocale } from "@/i18n/useGuestLocale";
import type { AppLocale } from "@/i18n/localeStorage";
import { cn } from "@/lib/utils";

/** EN / ES switch for guest surfaces on dark backgrounds (navigation, auth page). */
export default function GuestLanguageSwitcher({
  className,
  compact,
}: {
  className?: string;
  compact?: boolean;
}) {
  const { t, appLocale, setGuestLocale } = useGuestLocale();
  const locales: AppLocale[] = ["en", "es"];

  if (compact) {
    return (
      <div className={cn("flex gap-0.5 rounded-lg border border-white/10 p-0.5", className)}>
        {locales.map((locale) => (
          <button
            key={locale}
            type="button"
            onClick={() => void setGuestLocale(locale)}
            aria-pressed={appLocale === locale}
            title={locale === "en" ? t("common.english") : t("common.spanish")}
            className={cn(
              "rounded-md px-2 py-1 text-[10px] font-bold uppercase transition-colors",
              appLocale === locale
                ? "bg-white/10 text-white"
                : "text-white/40 hover:bg-white/[0.06] hover:text-white/70",
            )}
          >
            {locale}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className={cn("px-2 py-1", className)}>
      <p className="mb-1.5 px-1 text-[10px] font-medium uppercase tracking-wider text-white/40">
        {t("common.language")}
      </p>
      <div className="flex gap-1 rounded-xl border border-white/[0.08] bg-white/[0.02] p-1">
        {locales.map((locale) => (
          <button
            key={locale}
            type="button"
            onClick={() => void setGuestLocale(locale)}
            aria-pressed={appLocale === locale}
            className={cn(
              "flex-1 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors",
              appLocale === locale
                ? "bg-white/10 text-white"
                : "text-white/50 hover:text-white/80",
            )}
          >
            {locale === "en" ? t("common.english") : t("common.spanish")}
          </button>
        ))}
      </div>
    </div>
  );
}
