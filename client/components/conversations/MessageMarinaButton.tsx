import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import { motion } from "framer-motion";
import { Loader2, MessageCircle, SendHorizontal } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAppLocale } from "@/i18n/useAppLocale";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { sendMarinaInquiry } from "@/store/slices/conversationsSlice";
import { CONVERSATION_BODY_MAX } from "@shared/conversations";

interface Props {
  marinaId: number;
  marinaName: string;
  /** Called when a signed-out guest taps the button. */
  onRequireSignIn: () => void;
  defaultCheckIn?: string | null;
  defaultCheckOut?: string | null;
  /** Open the message box by itself (the guest tapped this, signed in, and came back). */
  autoOpen?: boolean;
  onAutoOpened?: () => void;
}

/** "Message the marina" → pre-booking inquiry that opens the guest thread. */
export default function MessageMarinaButton({ marinaId, marinaName, onRequireSignIn, defaultCheckIn, defaultCheckOut, autoOpen, onAutoOpened }: Props) {
  const { t, appLocale } = useAppLocale();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((s) => s.auth.user);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!autoOpen || !user) return;
    setOpen(true);
    onAutoOpened?.();
  }, [autoOpen, user, onAutoOpened]);

  const formik = useFormik({
    initialValues: { body: "", checkIn: defaultCheckIn || "", checkOut: defaultCheckOut || "" },
    enableReinitialize: true,
    validationSchema: Yup.object({
      body: Yup.string().trim().required(t("conversations.guest.messageRequired")).max(CONVERSATION_BODY_MAX),
      checkOut: Yup.string().test("after", " ", function (v) {
        return !v || !this.parent.checkIn || v > this.parent.checkIn;
      }),
    }),
    onSubmit: async (values) => {
      const r = await dispatch(
        sendMarinaInquiry({
          marinaId,
          body: values.body.trim(),
          checkIn: values.checkIn || null,
          checkOut: values.checkOut || null,
          locale: appLocale,
        }),
      );
      if (sendMarinaInquiry.fulfilled.match(r)) {
        toast.success(t("conversations.guest.askSent"));
        setOpen(false);
        navigate(`/messages/${r.payload.conversationId}`);
      } else toast.error(r.payload || t("conversations.common.failed"));
    },
  });

  return (
    <>
      <motion.button
        type="button"
        whileTap={{ scale: 0.98 }}
        onClick={() => (user ? setOpen(true) : onRequireSignIn())}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-primary/20 bg-card px-4 py-3 text-sm font-semibold text-primary shadow-sm transition hover:border-primary/50 hover:bg-primary/5"
      >
        <MessageCircle className="h-4 w-4" />
        {t("conversations.guest.messageMarina")}
      </motion.button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("conversations.guest.askTitle", { marina: marinaName })}</DialogTitle>
            <DialogDescription>{t("conversations.guest.askSubtitle")}</DialogDescription>
          </DialogHeader>
          <form onSubmit={formik.handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Textarea
                name="body"
                rows={5}
                autoFocus
                value={formik.values.body}
                onChange={formik.handleChange}
                placeholder={t("conversations.guest.askPlaceholder")}
                className="rounded-2xl text-[15px]"
              />
              {formik.touched.body && formik.errors.body && <p className="text-xs text-destructive">{formik.errors.body}</p>}
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">{t("conversations.guest.askDates")}</Label>
              <div className="grid grid-cols-2 gap-2">
                <Input type="date" name="checkIn" value={formik.values.checkIn} onChange={formik.handleChange} />
                <Input
                  type="date"
                  name="checkOut"
                  min={formik.values.checkIn || undefined}
                  value={formik.values.checkOut}
                  onChange={formik.handleChange}
                  className={formik.errors.checkOut ? "border-destructive" : undefined}
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={formik.isSubmitting}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 font-semibold text-primary-foreground shadow-md transition hover:bg-primary/90 disabled:opacity-60"
            >
              {formik.isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <SendHorizontal className="h-4 w-4" />}
              {t("conversations.guest.askSend")}
            </button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
