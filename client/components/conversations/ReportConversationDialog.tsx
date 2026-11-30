import { useFormik } from "formik";
import * as Yup from "yup";
import { Flag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAppLocale } from "@/i18n/useAppLocale";
import { cn } from "@/lib/utils";
import { useAppDispatch } from "@/store/hooks";
import { reportConversation } from "@/store/slices/conversationsSlice";
import { CONVERSATION_REPORT_REASONS, type ConversationReportReason } from "@shared/conversations";

interface ReportConversationDialogProps {
  conversationId: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Guest → DockNow report (spam, scam, harassment…). Reviewed by platform admins. */
export default function ReportConversationDialog({ conversationId, open, onOpenChange }: ReportConversationDialogProps) {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const formik = useFormik<{ reason: ConversationReportReason | ""; details: string }>({
    initialValues: { reason: "", details: "" },
    validationSchema: Yup.object({
      reason: Yup.string().oneOf(CONVERSATION_REPORT_REASONS).required(t("conversations.guest.reportReasonRequired")),
      details: Yup.string().max(1000),
    }),
    onSubmit: async (values, helpers) => {
      const r = await dispatch(
        reportConversation({ conversationId, reason: values.reason as ConversationReportReason, details: values.details.trim() || undefined }),
      );
      if (reportConversation.fulfilled.match(r)) {
        toast.success(t("conversations.guest.reportSent"));
        helpers.resetForm();
        onOpenChange(false);
      } else toast.error(r.payload || t("conversations.common.failed"));
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Flag className="h-4 w-4 text-destructive" />
            {t("conversations.guest.reportTitle")}
          </DialogTitle>
          <DialogDescription>{t("conversations.guest.reportBody")}</DialogDescription>
        </DialogHeader>
        <form id="report-conversation" onSubmit={formik.handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>{t("conversations.guest.reportReason")}</Label>
            <div className="flex flex-wrap gap-2">
              {CONVERSATION_REPORT_REASONS.map((reason) => (
                <button
                  key={reason}
                  type="button"
                  onClick={() => formik.setFieldValue("reason", reason)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                    formik.values.reason === reason
                      ? "border-destructive bg-destructive text-destructive-foreground"
                      : "border-border bg-card text-foreground hover:bg-muted",
                  )}
                >
                  {t(`conversations.guest.reasons.${reason}`)}
                </button>
              ))}
            </div>
            {formik.submitCount > 0 && formik.errors.reason && <p className="text-xs text-destructive">{formik.errors.reason}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="report-details">{t("conversations.guest.reportDetails")}</Label>
            <Textarea
              id="report-details"
              name="details"
              rows={3}
              maxLength={1000}
              placeholder={t("conversations.guest.reportDetailsPlaceholder")}
              value={formik.values.details}
              onChange={formik.handleChange}
            />
          </div>
        </form>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form="report-conversation" variant="destructive" disabled={formik.isSubmitting}>
            {t("conversations.guest.reportSend")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
