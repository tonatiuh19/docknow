import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useFormik } from "formik";
import * as Yup from "yup";
import { BadgeCheck, CheckCircle2, Loader2, Mail, PhoneCall, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAppLocale } from "@/i18n/useAppLocale";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { resendMarinaClaimCode, resetClaimFlow, startMarinaClaim, verifyMarinaClaim } from "@/store/slices/marinaClaimsSlice";
import { CLAIM_CODE_LENGTH } from "@shared/marinaClaims";

interface ClaimMarinaDialogProps {
  marinaId: number;
  marinaName: string;
  /** Claimed already → this becomes "Report incorrect owner". */
  dispute?: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Prefill from an onboarding link DockNow's assistant texted. */
  prefill?: { fullName?: string; email?: string; phone?: string } | null;
  /** That link's token (sent with the claim for attribution). */
  inviteToken?: string | null;
}

const STEPS = ["details", "code", "submitted"] as const;

/** Claim a directory listing: details → 6-digit email code → "DockNow will call the listed phone". */
export default function ClaimMarinaDialog({
  marinaId,
  marinaName,
  dispute = false,
  open,
  onOpenChange,
  prefill = null,
  inviteToken = null,
}: ClaimMarinaDialogProps) {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const flow = useAppSelector((s) => s.marinaClaims.flow[marinaId]);
  const submitting = useAppSelector((s) => s.marinaClaims.submitting);
  const step = flow?.step || "details";
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");

  // A finished claim starts fresh next time the dialog opens.
  useEffect(() => {
    if (!open && flow?.step === "submitted") dispatch(resetClaimFlow({ marinaId }));
    if (!open) setCode("");
  }, [open, flow?.step, dispatch, marinaId]);

  const form = useFormik({
    initialValues: {
      fullName: prefill?.fullName || "",
      email: prefill?.email || "",
      phone: prefill?.phone || "",
      jobTitle: "",
      message: "",
      attest: false,
    },
    enableReinitialize: true,
    validationSchema: Yup.object({
      fullName: Yup.string().trim().max(255).required(t("claims.dialog.required")),
      email: Yup.string().trim().email(t("claims.dialog.invalidEmail")).max(255).required(t("claims.dialog.required")),
      phone: Yup.string().trim().max(40),
      jobTitle: Yup.string().trim().max(120).required(t("claims.dialog.required")),
      message: Yup.string().trim().max(2000),
      attest: Yup.boolean().oneOf([true], t("claims.dialog.attestRequired")),
    }),
    onSubmit: async ({ attest: _attest, ...values }) => {
      setEmail(values.email.trim());
      const r = await dispatch(
        startMarinaClaim({ marinaId, ...values, ...(inviteToken ? { onboarding_invite: inviteToken } : {}) }),
      );
      if (startMarinaClaim.rejected.match(r)) toast.error(r.payload || t("conversations.common.failed"));
    },
  });

  const verify = async () => {
    if (!flow?.claimId) return;
    if (code.length !== CLAIM_CODE_LENGTH) return void toast.error(t("claims.dialog.codeLength"));
    const r = await dispatch(verifyMarinaClaim({ marinaId, claimId: flow.claimId, code }));
    if (verifyMarinaClaim.rejected.match(r)) toast.error(r.payload || t("conversations.common.failed"));
  };

  const resend = async () => {
    if (!flow?.claimId) return;
    const r = await dispatch(resendMarinaClaimCode({ marinaId, claimId: flow.claimId }));
    if (resendMarinaClaimCode.rejected.match(r)) toast.error(r.payload || t("conversations.common.failed"));
    else toast.success(t("claims.dialog.resent"));
  };

  const field = (name: "fullName" | "email" | "phone" | "jobTitle") =>
    form.touched[name] && form.errors[name] ? <p className="text-xs text-destructive">{form.errors[name]}</p> : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 pr-6">
            <ShieldCheck className="h-5 w-5 shrink-0 text-primary" />
            {t(dispute ? "claims.dialog.disputeTitle" : "claims.dialog.title", { marina: marinaName })}
          </DialogTitle>
          <DialogDescription>{t("claims.dialog.subtitle")}</DialogDescription>
        </DialogHeader>

        {/* Stepper */}
        <ol className="flex items-center gap-2 text-xs font-medium">
          {STEPS.map((s, i) => {
            const idx = STEPS.indexOf(step);
            const done = i < idx;
            const active = i === idx;
            return (
              <li key={s} className="flex flex-1 items-center gap-2">
                <span
                  className={cn(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] transition-colors",
                    done || active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                  )}
                >
                  {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : i + 1}
                </span>
                <span className={cn("hidden truncate sm:inline", active ? "text-foreground" : "text-muted-foreground")}>
                  {t(`claims.dialog.steps.${s}`)}
                </span>
                {i < STEPS.length - 1 && <span className={cn("h-px flex-1", done ? "bg-primary" : "bg-border")} />}
              </li>
            );
          })}
        </ol>

        <AnimatePresence mode="wait">
          {step === "details" && (
            <motion.form
              key="details"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              onSubmit={form.handleSubmit}
              className="space-y-3"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="claim-name">{t("claims.dialog.fullName")}</Label>
                  <Input id="claim-name" autoComplete="name" {...form.getFieldProps("fullName")} />
                  {field("fullName")}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="claim-role">{t("claims.dialog.jobTitle")}</Label>
                  <Input id="claim-role" placeholder={t("claims.dialog.jobTitlePlaceholder")} {...form.getFieldProps("jobTitle")} />
                  {field("jobTitle")}
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="claim-email">{t("claims.dialog.email")}</Label>
                <Input id="claim-email" type="email" autoComplete="email" {...form.getFieldProps("email")} />
                {field("email") || <p className="text-xs text-muted-foreground">{t("claims.dialog.emailHint")}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="claim-phone">{t("claims.dialog.phone")}</Label>
                <Input id="claim-phone" type="tel" autoComplete="tel" {...form.getFieldProps("phone")} />
                {field("phone")}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="claim-message">{t("claims.dialog.message")}</Label>
                <Textarea id="claim-message" rows={3} maxLength={2000} {...form.getFieldProps("message")} />
              </div>
              <label className="flex items-start gap-2.5 rounded-xl bg-muted/60 p-3 text-sm">
                <Checkbox
                  checked={form.values.attest}
                  onCheckedChange={(v) => form.setFieldValue("attest", v === true)}
                  className="mt-0.5"
                />
                <span>{t("claims.dialog.attest")}</span>
              </label>
              {form.submitCount > 0 && form.errors.attest && <p className="text-xs text-destructive">{form.errors.attest}</p>}
              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Mail className="mr-2 h-4 w-4" />}
                {t("claims.dialog.continue")}
              </Button>
            </motion.form>
          )}

          {step === "code" && (
            <motion.div
              key="code"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              className="space-y-4 text-center"
            >
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Mail className="h-7 w-7" />
              </span>
              <div>
                <p className="font-semibold">{t("claims.dialog.codeTitle")}</p>
                <p className="mt-1 text-sm text-muted-foreground">{t("claims.dialog.codeBody", { email: email || form.values.email })}</p>
              </div>
              <div className="flex justify-center">
                <InputOTP maxLength={CLAIM_CODE_LENGTH} value={code} onChange={setCode} onComplete={() => void verify()} autoFocus>
                  <InputOTPGroup>
                    {Array.from({ length: CLAIM_CODE_LENGTH }).map((_, i) => (
                      <InputOTPSlot key={i} index={i} />
                    ))}
                  </InputOTPGroup>
                </InputOTP>
              </div>
              <Button className="w-full" onClick={() => void verify()} disabled={submitting || code.length !== CLAIM_CODE_LENGTH}>
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {t("claims.dialog.verify")}
              </Button>
              <button type="button" onClick={() => void resend()} className="text-sm font-medium text-primary hover:underline">
                {t("claims.dialog.resend")}
              </button>
            </motion.div>
          )}

          {step === "submitted" && (
            <motion.div
              key="submitted"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-4 text-center"
            >
              <motion.span
                initial={{ scale: 0.6, rotate: -12 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 260, damping: 16 }}
                className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-primary text-primary-foreground shadow-lg"
              >
                <PhoneCall className="h-8 w-8" />
              </motion.span>
              <div>
                <p className="text-lg font-semibold">{t("claims.dialog.submittedTitle")}</p>
                <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">{t("claims.dialog.submittedBody")}</p>
              </div>
              {flow?.emailDomainMatch && (
                <p className="inline-flex items-center gap-1.5 rounded-full bg-accent/10 px-3 py-1 text-xs font-medium text-foreground">
                  <BadgeCheck className="h-3.5 w-3.5 text-primary" />
                  {t("claims.dialog.domainMatch")}
                </p>
              )}
              <Button variant="outline" className="w-full" onClick={() => onOpenChange(false)}>
                {t("claims.dialog.close")}
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
}
