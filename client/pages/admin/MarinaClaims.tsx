import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useFormik } from "formik";
import * as Yup from "yup";
import {
  BadgeCheck,
  Check,
  ExternalLink,
  Globe2,
  Loader2,
  Mail,
  Phone,
  PhoneCall,
  PhoneOff,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import AdminLayout from "@/components/admin/AdminLayout";
import MetaHelmet from "@/components/MetaHelmet";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAppLocale } from "@/i18n/useAppLocale";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchMarinaClaims, reviewMarinaClaim, type ClaimReviewFilter } from "@/store/slices/marinaClaimsSlice";
import type { MarinaClaim } from "@shared/marinaClaims";

const FILTERS: ClaimReviewFilter[] = ["pending_review", "approved", "rejected", "email_pending", "all"];

type NoteDialog = { claim: MarinaClaim; action: "phone-check" | "reject"; confirmed?: boolean } | null;

function EvidencePill({ ok, icon: Icon, label }: { ok: boolean; icon: typeof Check; label: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold",
        ok ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground",
      )}
    >
      <Icon className="h-3 w-3" /> {label}
    </span>
  );
}

/** DockNow staff (hosts.is_platform_admin): verify owners claiming directory listings. */
export default function AdminMarinaClaims() {
  const { t, appLocale } = useAppLocale();
  const dispatch = useAppDispatch();
  const host = useAppSelector((s) => s.hostAuth.host);
  const { claims, counts, loading, error, acting } = useAppSelector((s) => s.marinaClaims.review);
  const [filter, setFilter] = useState<ClaimReviewFilter>("pending_review");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [noteDialog, setNoteDialog] = useState<NoteDialog>(null);
  const isPlatformAdmin = !!host?.is_platform_admin;

  useEffect(() => {
    const id = window.setTimeout(() => setQuery(search.trim()), 300);
    return () => window.clearTimeout(id);
  }, [search]);

  const load = useCallback(
    (silent = false) => {
      if (isPlatformAdmin) void dispatch(fetchMarinaClaims({ status: filter, q: query, silent }));
    },
    [dispatch, filter, query, isPlatformAdmin],
  );
  useEffect(() => load(), [load]);

  const act = async (claim: MarinaClaim, action: "phone-check" | "approve" | "reject", extra: { confirmed?: boolean; note?: string } = {}) => {
    const r = await dispatch(reviewMarinaClaim({ claimId: claim.id, action, ...extra }));
    if (reviewMarinaClaim.rejected.match(r)) return void toast.error(r.payload || t("conversations.common.failed"));
    toast.success(t(action === "approve" ? "claims.review.approved" : action === "reject" ? "claims.review.rejected" : "claims.review.saved"));
    if (action !== "phone-check") load(true);
  };

  const noteForm = useFormik({
    initialValues: { note: "" },
    enableReinitialize: true,
    validationSchema: Yup.object({ note: Yup.string().max(1000) }),
    onSubmit: async ({ note }) => {
      if (!noteDialog) return;
      await act(noteDialog.claim, noteDialog.action, { confirmed: noteDialog.confirmed, note: note.trim() || undefined });
      setNoteDialog(null);
      noteForm.resetForm();
    },
  });

  const fmt = (iso: string | null) =>
    iso ? new Intl.DateTimeFormat(appLocale, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(iso)) : "";

  if (host && !isPlatformAdmin) {
    return (
      <AdminLayout>
        <div className="flex h-[60vh] flex-col items-center justify-center gap-3 text-center">
          <ShieldAlert className="h-10 w-10 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">{t("claims.review.platformOnly")}</p>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <MetaHelmet title={t("claims.review.title")} />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{t("claims.review.title")}</h1>
            <p className="text-sm text-muted-foreground">{t("claims.review.subtitle")}</p>
          </div>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("claims.review.search")} className="h-10 rounded-full pl-9" />
        </div>
      </div>

      <div className="-mx-1 mb-4 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
        {FILTERS.map((f) => {
          const n = f === "all" || f === "email_pending" ? undefined : counts[f];
          return (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition",
                filter === f ? "bg-primary text-primary-foreground shadow" : "bg-muted text-muted-foreground hover:text-foreground",
              )}
            >
              {t(`claims.review.filters.${f}`)}
              {!!n && (
                <span
                  className={cn(
                    "rounded-full px-1.5 text-[10px]",
                    filter === f ? "bg-primary-foreground/20" : f === "pending_review" ? "bg-destructive text-destructive-foreground" : "bg-background",
                  )}
                >
                  {n}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {error && <p className="mb-3 text-sm text-destructive">{error}</p>}

      {loading && !claims.length ? (
        <div className="grid gap-3 lg:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-56 rounded-2xl" />
          ))}
        </div>
      ) : !claims.length ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-border py-16 text-center">
          <ShieldCheck className="h-10 w-10 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">{t("claims.review.empty")}</p>
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {claims.map((c, i) => {
            const inReview = c.status === "pending_review";
            const canApprove = inReview && !!c.emailVerifiedAt && !!c.phoneVerifiedAt;
            const busy = acting === c.id;
            return (
              <motion.article
                key={c.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i, 8) * 0.03 }}
                className="flex flex-col rounded-2xl border border-border bg-card p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{c.marinaName}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {[c.marinaCity, c.marinaState].filter(Boolean).join(", ")} · {fmt(c.createdAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    {c.kind === "ownership_dispute" && (
                      <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-[11px] font-semibold text-destructive">
                        {t("claims.review.dispute")}
                      </span>
                    )}
                    {c.marinaSlug && (
                      <Link to={`/discover/${c.marinaSlug}`} target="_blank" className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                        {t("claims.review.viewListing")} <ExternalLink className="h-3 w-3" />
                      </Link>
                    )}
                  </div>
                </div>

                {/* Listed phone: the number DockNow calls */}
                <div className="mt-3 rounded-xl bg-secondary p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{t("claims.review.listedPhone")}</p>
                  {c.marinaPhone ? (
                    <a href={`tel:${c.marinaPhone.replace(/[^\d+]/g, "")}`} className="mt-0.5 flex items-center gap-1.5 text-lg font-bold text-primary">
                      <Phone className="h-4 w-4" /> {c.marinaPhone}
                    </a>
                  ) : (
                    <p className="mt-0.5 text-sm text-destructive">{t("claims.review.noListedPhone")}</p>
                  )}
                  {c.marinaWebsite && (
                    <a href={c.marinaWebsite} target="_blank" rel="noopener noreferrer" className="mt-1 flex items-center gap-1 truncate text-xs text-muted-foreground hover:text-foreground">
                      <Globe2 className="h-3 w-3 shrink-0" /> {c.marinaWebsite.replace(/^https?:\/\//, "")}
                    </a>
                  )}
                  {inReview && <p className="mt-1.5 text-xs text-muted-foreground">{t("claims.review.callStep")}</p>}
                </div>

                {/* Claimant */}
                <div className="mt-3 space-y-0.5 text-sm">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{t("claims.review.claimant")}</p>
                  <p className="font-medium">
                    {c.fullName}
                    {c.jobTitle && <span className="font-normal text-muted-foreground"> · {c.jobTitle}</span>}
                  </p>
                  <p className="flex items-center gap-1.5 text-muted-foreground">
                    <Mail className="h-3.5 w-3.5" /> {c.email}
                  </p>
                  {c.phone && (
                    <p className="flex items-center gap-1.5 text-muted-foreground">
                      <Phone className="h-3.5 w-3.5" /> {c.phone}
                    </p>
                  )}
                  {c.message && <p className="mt-1 line-clamp-3 rounded-lg bg-muted/60 p-2 text-xs">“{c.message}”</p>}
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  <EvidencePill ok={!!c.emailVerifiedAt} icon={Mail} label={t("claims.review.emailVerified")} />
                  {c.emailDomainMatch && <EvidencePill ok icon={BadgeCheck} label={t("claims.review.emailDomainMatch")} />}
                  <EvidencePill
                    ok={!!c.phoneVerifiedAt}
                    icon={c.phoneVerifiedAt ? PhoneCall : PhoneOff}
                    label={t(c.phoneVerifiedAt ? "claims.review.phoneVerified" : "claims.review.phoneNotVerified")}
                  />
                </div>
                {c.phoneCheckNote && <p className="mt-1.5 text-xs text-muted-foreground">📞 {c.phoneCheckNote}</p>}
                {c.otherPendingClaims > 0 && (
                  <p className="mt-1.5 text-xs font-medium text-destructive">{t("claims.review.otherPending", { count: c.otherPendingClaims })}</p>
                )}
                {c.reviewNote && !inReview && <p className="mt-1.5 text-xs text-muted-foreground">{c.reviewNote}</p>}

                {inReview && (
                  <div className="mt-auto flex flex-wrap gap-2 pt-4">
                    <Button size="sm" variant="outline" disabled={busy} onClick={() => setNoteDialog({ claim: c, action: "phone-check", confirmed: true })}>
                      <PhoneCall className="mr-1.5 h-4 w-4" /> {t("claims.review.markCalled")}
                    </Button>
                    {c.phoneVerifiedAt && (
                      <Button size="sm" variant="ghost" disabled={busy} onClick={() => setNoteDialog({ claim: c, action: "phone-check", confirmed: false })}>
                        <PhoneOff className="mr-1.5 h-4 w-4" /> {t("claims.review.markNotConfirmed")}
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" disabled={busy} onClick={() => setNoteDialog({ claim: c, action: "reject" })}>
                      <X className="mr-1.5 h-4 w-4" /> {t("claims.review.reject")}
                    </Button>
                    <Button size="sm" className="ml-auto" disabled={!canApprove || busy} title={canApprove ? undefined : t("claims.review.approveHint")} onClick={() => void act(c, "approve")}>
                      {busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <ShieldCheck className="mr-1.5 h-4 w-4" />}
                      {t("claims.review.approve")}
                    </Button>
                  </div>
                )}
              </motion.article>
            );
          })}
        </div>
      )}

      <Dialog open={!!noteDialog} onOpenChange={(o) => !o && setNoteDialog(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {noteDialog?.action === "reject"
                ? t("claims.review.reject")
                : t(noteDialog?.confirmed ? "claims.review.markCalled" : "claims.review.markNotConfirmed")}
              {noteDialog && ` · ${noteDialog.claim.marinaName}`}
            </DialogTitle>
          </DialogHeader>
          <form id="claim-note" onSubmit={noteForm.handleSubmit} className="space-y-1.5">
            <Label htmlFor="claim-note-text">{t(noteDialog?.action === "reject" ? "claims.review.rejectNote" : "claims.review.callNote")}</Label>
            <Textarea id="claim-note-text" rows={3} maxLength={1000} {...noteForm.getFieldProps("note")} />
          </form>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setNoteDialog(null)}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" form="claim-note" variant={noteDialog?.action === "reject" ? "destructive" : "default"} disabled={noteForm.isSubmitting}>
              {t(noteDialog?.action === "reject" ? "claims.review.reject" : "claims.review.saved")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
