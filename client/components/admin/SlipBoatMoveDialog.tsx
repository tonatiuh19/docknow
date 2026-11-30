import { ArrowRight, Ship } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { useAppLocale } from "@/i18n/useAppLocale";
import { cn } from "@/lib/utils";
import type { BoatFitResult } from "@shared/slipBoatHull";

export interface SlipBoatMoveDetails {
  boatName: string;
  fromSlip: string;
  toSlip: string;
  checkIn: string;
  checkOut: string;
  fit: BoatFitResult;
  targetOccupied: boolean;
}

interface SlipBoatMoveDialogProps {
  details: SlipBoatMoveDetails | null;
  submitting?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

const FIT_BADGE: Record<BoatFitResult, string> = {
  fit: "bg-accent/15 text-primary border-primary/30",
  tight: "bg-secondary text-foreground border-border",
  nofit: "bg-destructive/10 text-destructive border-destructive/30",
  unknown: "bg-muted text-muted-foreground border-border",
};

/** Confirm reassigning a booking to another berth after a map drag. */
export default function SlipBoatMoveDialog({
  details,
  submitting = false,
  onConfirm,
  onCancel,
}: SlipBoatMoveDialogProps) {
  const { t, formatAdminDate } = useAppLocale();
  return (
    <AlertDialog
      open={Boolean(details)}
      onOpenChange={(open) => {
        if (!open && !submitting) onCancel();
      }}
    >
      <AlertDialogContent className="max-w-md">
        {details ? (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2">
                <Ship className="h-5 w-5 text-primary" />
                {t("admin.slips.boats.moveTitle", { boat: details.boatName })}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {t("admin.slips.boats.moveBody", {
                  from: details.fromSlip,
                  to: details.toSlip,
                  checkIn: formatAdminDate(details.checkIn),
                  checkOut: formatAdminDate(details.checkOut),
                })}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="flex items-center justify-center gap-3 rounded-xl border border-border bg-muted/40 py-4">
              <span className="rounded-lg border border-border bg-card px-3 py-1.5 text-sm font-semibold">
                {details.fromSlip}
              </span>
              <ArrowRight className="h-4 w-4 animate-pulse text-primary" />
              <span className="rounded-lg border border-primary bg-card px-3 py-1.5 text-sm font-semibold text-primary">
                {details.toSlip}
              </span>
            </div>
            <div className="space-y-2">
              <Badge
                variant="outline"
                className={cn("text-xs", FIT_BADGE[details.fit])}
              >
                {t(`admin.slips.boats.fit.${details.fit}`)}
              </Badge>
              {details.targetOccupied ? (
                <p className="text-xs text-destructive">
                  {t("admin.slips.boats.moveOccupied", { to: details.toSlip })}
                </p>
              ) : null}
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={submitting}>
                {t("admin.slips.boats.moveCancel")}
              </AlertDialogCancel>
              <AlertDialogAction
                disabled={submitting || details.fit === "nofit"}
                onClick={(event) => {
                  event.preventDefault();
                  onConfirm();
                }}
              >
                {t("admin.slips.boats.moveConfirm")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </>
        ) : null}
      </AlertDialogContent>
    </AlertDialog>
  );
}
