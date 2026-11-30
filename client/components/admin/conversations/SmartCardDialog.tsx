import { useEffect, useState } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import { ClipboardList, CreditCard, FileText, KeyRound, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAppLocale } from "@/i18n/useAppLocale";
import { cn } from "@/lib/utils";
import { ConversationCardView } from "@/components/conversations/MessageBubble";
import type { ConversationCard, ConversationCardType, ConversationVariableValues } from "@shared/conversations";
import type { ConversationContext } from "@/store/slices/conversationsSlice";

const TYPES: { type: ConversationCardType; icon: typeof MapPin }[] = [
  { type: "booking_summary", icon: ClipboardList },
  { type: "berth", icon: MapPin },
  { type: "payment_link", icon: CreditCard },
  { type: "document_request", icon: FileText },
  { type: "check_in", icon: KeyRound },
];

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  context: ConversationContext | null;
  variables: ConversationVariableValues | null;
  money: (v: number, code?: string) => string;
  onSend: (card: ConversationCard) => void;
}

export default function SmartCardDialog({ open, onOpenChange, context, variables, money, onSend }: Props) {
  const { t, appLocale } = useAppLocale();
  const [type, setType] = useState<ConversationCardType>("booking_summary");
  const b = context?.booking;
  const fmt = (iso: string | null) =>
    iso ? new Intl.DateTimeFormat(appLocale, { month: "short", day: "numeric" }).format(new Date(`${iso}T12:00:00`)) : "—";

  const formik = useFormik({
    initialValues: { url: "", amount: "", docs: "" },
    validationSchema: Yup.object({
      url:
        type === "payment_link"
          ? Yup.string().url(t("admin.conv.cards.urlInvalid")).required(t("admin.conv.cards.urlInvalid"))
          : Yup.string(),
      docs: type === "document_request" ? Yup.string().trim().required(t("admin.conv.cards.docsRequired")) : Yup.string(),
    }),
    onSubmit: () => {
      onSend(build());
      onOpenChange(false);
    },
  });

  useEffect(() => {
    if (open) formik.resetForm();
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const build = (): ConversationCard => {
    const L = (k: string) => t(`conversations.cards.${k}`);
    switch (type) {
      case "booking_summary":
        return {
          type,
          fields: [
            { label: L("dates"), value: `${fmt(b?.checkIn || null)} → ${fmt(b?.checkOut || null)}` },
            { label: L("nights"), value: String(b?.nights ?? variables?.nights ?? "—") },
            { label: L("boat"), value: b?.boatName || "—" },
            { label: L("berthLabel"), value: b?.berth || "—" },
            { label: L("total"), value: b ? money(b.total, b.currency) : "—" },
          ],
          url: `${origin}/reservations`,
          cta: L("viewBooking"),
        };
      case "berth":
        return {
          type,
          title: b?.berth ? `${L("berthLabel")} ${b.berth}` : undefined,
          fields: [
            { label: L("berthLabel"), value: b?.berth || "—" },
            { label: L("dates"), value: `${fmt(b?.checkIn || null)} → ${fmt(b?.checkOut || null)}` },
          ],
          lat: b?.marinaLat ?? null,
          lng: b?.marinaLng ?? null,
        };
      case "payment_link":
        return {
          type,
          fields: formik.values.amount ? [{ label: L("amount"), value: formik.values.amount }] : [],
          url: formik.values.url,
        };
      case "document_request":
        return {
          type,
          fields: [{ label: L("documentsNeeded"), value: formik.values.docs.trim() }],
          url: `${origin}/reservations`,
        };
      case "check_in":
        return {
          type,
          fields: [{ label: L("check_in"), value: variables?.arrival_instructions || "" }],
          lat: b?.marinaLat ?? null,
          lng: b?.marinaLng ?? null,
          cta: L("openMap"),
        };
    }
  };

  const checkInBlocked = type === "check_in" && !variables?.arrival_instructions;
  const needsBooking = (type === "booking_summary" || type === "berth") && !b;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("conversations.composer.cards")}</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-5 gap-1.5">
          {TYPES.map(({ type: ty, icon: Icon }) => (
            <button
              key={ty}
              type="button"
              onClick={() => setType(ty)}
              className={cn(
                "flex flex-col items-center gap-1 rounded-xl border p-2 text-[10px] font-medium leading-tight transition",
                type === ty ? "border-primary bg-primary/10 text-foreground" : "border-border text-muted-foreground hover:bg-muted",
              )}
            >
              <Icon className="h-5 w-5" />
              <span className="text-center">{t(`conversations.cards.${ty}`)}</span>
            </button>
          ))}
        </div>
        <form id="smart-card" onSubmit={formik.handleSubmit} className="space-y-3">
          {type === "payment_link" && (
            <>
              <div className="space-y-1.5">
                <Label>{t("conversations.cards.paymentUrl")}</Label>
                <Input name="url" value={formik.values.url} onChange={formik.handleChange} placeholder="https://" />
                {formik.touched.url && formik.errors.url && <p className="text-xs text-destructive">{formik.errors.url}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>{t("conversations.cards.amount")}</Label>
                <Input name="amount" value={formik.values.amount} onChange={formik.handleChange} />
              </div>
            </>
          )}
          {type === "document_request" && (
            <div className="space-y-1.5">
              <Label>{t("conversations.cards.documentsNeeded")}</Label>
              <Textarea
                name="docs"
                rows={3}
                value={formik.values.docs}
                onChange={formik.handleChange}
                placeholder={t("conversations.cards.documentsHint")}
              />
              {formik.touched.docs && formik.errors.docs && <p className="text-xs text-destructive">{formik.errors.docs}</p>}
            </div>
          )}
          {checkInBlocked && <p className="rounded-xl bg-muted p-3 text-xs text-muted-foreground">{t("conversations.cards.noArrival")}</p>}
          {needsBooking && <p className="rounded-xl bg-muted p-3 text-xs text-muted-foreground">{t("admin.conv.cards.needsBooking")}</p>}
          {!checkInBlocked && !needsBooking && (
            <div className="flex justify-center rounded-2xl bg-secondary/60 p-4">
              <ConversationCardView card={build()} mine />
            </div>
          )}
        </form>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form="smart-card" disabled={checkInBlocked || needsBooking}>
            {t("conversations.cards.add")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
