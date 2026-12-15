import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { useFormik } from "formik";
import * as Yup from "yup";
import { BellRing, Check, Clock3, Flag, Globe2, Info, Loader2, MapPinned, Phone, ShieldCheck, Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAppLocale } from "@/i18n/useAppLocale";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { watchMarina } from "@/store/slices/marinaClaimsSlice";
import { fetchMarinaOnboardingInvite } from "@/store/slices/marinaOnboardingInviteSlice";
import ClaimMarinaDialog from "@/components/marina/ClaimMarinaDialog";

interface DirectoryListingCardProps {
  marinaId: number;
  marinaName: string;
  claimStatus?: "unclaimed" | "claimed";
  phone?: string | null;
  website?: string | null;
  googleRating?: number | null;
  googleMapsUrl?: string | null;
}

/**
 * Sidebar card for directory listings (not bookable on DockNow yet): contact facts, guest
 * "notify me when bookable", and the owner "Claim this marina" entry point.
 */
export default function DirectoryListingCard({
  marinaId,
  marinaName,
  claimStatus = "unclaimed",
  phone,
  website,
  googleRating,
  googleMapsUrl,
}: DirectoryListingCardProps) {
  const { t, appLocale } = useAppLocale();
  const dispatch = useAppDispatch();
  const submitting = useAppSelector((s) => s.marinaClaims.submitting);
  const [claimOpen, setClaimOpen] = useState(false);
  // ?claim=<token>: a link DockNow's assistant texted — open the claim form prefilled.
  const [searchParams] = useSearchParams();
  const claimToken = searchParams.get("claim");
  const { invite, status: inviteStatus, token: loadedInviteToken } = useAppSelector((s) => s.marinaOnboardingInvite);
  const autoOpenedRef = useRef<string | null>(null);
  useEffect(() => {
    if (claimToken && loadedInviteToken !== claimToken) void dispatch(fetchMarinaOnboardingInvite(claimToken));
  }, [dispatch, claimToken, loadedInviteToken]);
  const claimInvite =
    claimToken && inviteStatus === "ready" && invite?.kind === "claim" && loadedInviteToken === claimToken ? invite : null;
  useEffect(() => {
    if (!claimToken || autoOpenedRef.current === claimToken || claimStatus === "claimed") return;
    if (claimInvite || inviteStatus === "invalid") {
      autoOpenedRef.current = claimToken;
      setClaimOpen(true);
    }
  }, [claimToken, claimInvite, inviteStatus, claimStatus]);
  const [watching, setWatching] = useState(false);
  const claimed = claimStatus === "claimed";

  const notify = useFormik({
    initialValues: { email: "" },
    validationSchema: Yup.object({ email: Yup.string().trim().email(t("claims.dialog.invalidEmail")).required(t("claims.dialog.required")) }),
    onSubmit: async ({ email }) => {
      const r = await dispatch(watchMarina({ marinaId, email: email.trim(), locale: appLocale }));
      if (watchMarina.rejected.match(r)) toast.error(r.payload || t("conversations.common.failed"));
      else setWatching(true);
    },
  });

  return (
    <div className="space-y-4">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
      >
        <div className="flex min-w-0 gap-3 bg-gradient-to-br from-primary/10 to-accent/10 p-5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            {claimed ? <Clock3 className="h-5 w-5" /> : <Info className="h-5 w-5" />}
          </span>
          <div className="min-w-0">
            <h3 className="font-bold text-foreground">{t(claimed ? "claims.directory.comingSoon" : "claims.directory.notBookable")}</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {t(claimed ? "claims.directory.comingSoonBody" : "claims.directory.notBookableBody")}
            </p>
            {googleRating != null && (
              <p className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-foreground">
                <Star className="h-4 w-4 fill-current text-primary" />
                {t("claims.directory.googleRating", { rating: googleRating.toFixed(1) })}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-2 p-5 pt-4">
          {phone && (
            <Button asChild className="h-auto min-h-10 w-full whitespace-normal py-2 text-center leading-tight">
              <a href={`tel:${phone.replace(/[^\d+]/g, "")}`}>
                <Phone className="mr-2 h-4 w-4" /> {t("claims.directory.call")}
              </a>
            </Button>
          )}
          {/* Wraps instead of overflowing: long (e.g. Spanish) labels stack on narrow sidebars and phones. */}
          <div className="flex flex-wrap gap-2">
            {website && (
              <Button asChild variant="outline" className="h-auto min-h-10 min-w-0 flex-1 basis-[9.5rem] whitespace-normal py-2 text-center leading-tight">
                <a href={website} target="_blank" rel="noopener noreferrer">
                  <Globe2 className="mr-2 h-4 w-4" /> {t("claims.directory.website")}
                </a>
              </Button>
            )}
            {googleMapsUrl && (
              <Button asChild variant="outline" className="h-auto min-h-10 min-w-0 flex-1 basis-[9.5rem] whitespace-normal py-2 text-center leading-tight">
                <a href={googleMapsUrl} target="_blank" rel="noopener noreferrer">
                  <MapPinned className="mr-2 h-4 w-4" /> {t("claims.directory.googleMaps")}
                </a>
              </Button>
            )}
          </div>

          {/* Guests: notify me when bookable */}
          <div className="mt-3 rounded-xl border border-dashed border-border p-4">
            <p className="flex items-center gap-1.5 text-sm font-semibold">
              <BellRing className="h-4 w-4 text-primary" /> {t("claims.directory.notifyTitle")}
            </p>
            {watching ? (
              <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
                <Check className="h-4 w-4 text-primary" /> {t("claims.directory.notifyDone")}
              </p>
            ) : (
              <form onSubmit={notify.handleSubmit} className="mt-2 space-y-1.5">
                <p className="text-xs text-muted-foreground">{t("claims.directory.notifyBody")}</p>
                <div className="flex min-w-0 flex-wrap gap-2">
                  <Input
                    type="email"
                    autoComplete="email"
                    placeholder={t("claims.directory.notifyPlaceholder")}
                    className="h-9 min-w-0 flex-1 basis-[11rem]"
                    {...notify.getFieldProps("email")}
                  />
                  <Button type="submit" size="sm" variant="secondary" disabled={submitting} className="h-9 flex-1 basis-auto">
                    {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : t("claims.directory.notifyCta")}
                  </Button>
                </div>
                {notify.touched.email && notify.errors.email && <p className="text-xs text-destructive">{notify.errors.email}</p>}
              </form>
            )}
          </div>
        </div>
      </motion.div>

      {/* Owners: claim (or dispute) */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08 }}
        className="rounded-2xl border border-primary/30 bg-primary/5 p-5"
      >
        {claimed ? (
          <button
            type="button"
            onClick={() => setClaimOpen(true)}
            className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <Flag className="h-4 w-4" /> {t("claims.directory.reportCta")}
          </button>
        ) : (
          <>
            <p className="flex items-center gap-1.5 font-semibold text-foreground">
              <ShieldCheck className="h-5 w-5 text-primary" /> {t("claims.directory.ownerTitle")}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{t("claims.directory.ownerBody")}</p>
            <motion.div whileTap={{ scale: 0.98 }} className="mt-3">
              <Button className="w-full" onClick={() => setClaimOpen(true)}>
                {t("claims.directory.claimCta")}
              </Button>
            </motion.div>
          </>
        )}
      </motion.div>

      <ClaimMarinaDialog
        marinaId={marinaId}
        marinaName={marinaName}
        dispute={claimed}
        open={claimOpen}
        onOpenChange={setClaimOpen}
        prefill={
          claimInvite
            ? { fullName: claimInvite.contact_name, email: claimInvite.contact_email || "", phone: claimInvite.contact_phone || "" }
            : null
        }
        inviteToken={claimInvite ? claimToken : null}
      />
    </div>
  );
}
