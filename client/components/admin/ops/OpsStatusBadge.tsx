import { cn } from "@/lib/utils";

/** Visual tone families mapped to design tokens only. */
export type OpsTone = "primary" | "success" | "neutral" | "warning" | "danger" | "muted";

const TONE_CLASSES: Record<OpsTone, string> = {
  primary: "border-primary/30 bg-primary/10 text-primary",
  success: "border-primary/20 bg-accent/15 text-primary",
  neutral: "border-border bg-secondary text-foreground",
  warning: "border-primary/40 bg-background text-primary",
  danger: "border-destructive/30 bg-destructive/10 text-destructive",
  muted: "border-border bg-muted text-muted-foreground",
};

/** Status → tone for every ops entity (requests, invoices, contracts, …). */
const STATUS_TONE: Record<string, OpsTone> = {
  // requests
  pending: "warning",
  confirmed: "success",
  waitlisted: "primary",
  declined: "danger",
  expired: "muted",
  // invoices
  draft: "neutral",
  scheduled: "primary",
  sent: "primary",
  accepted: "success",
  partially_paid: "warning",
  paid: "success",
  void: "muted",
  overdue: "danger",
  // contracts
  booked: "primary",
  active: "success",
  ended: "muted",
  cancelled: "danger",
  // vessels
  in_marina: "success",
  away: "neutral",
  temporary_exit: "warning",
  departed: "muted",
  unknown: "muted",
  // staff absences
  approved: "success",
  rejected: "danger",
  // documents
  requested: "warning",
  received: "primary",
};

export function opsToneFor(status: string): OpsTone {
  return STATUS_TONE[status] || "neutral";
}

export default function OpsStatusBadge({
  status,
  label,
  tone,
  className,
  pulse = false,
}: {
  status: string;
  label: string;
  tone?: OpsTone;
  className?: string;
  pulse?: boolean;
}) {
  const resolved = tone || opsToneFor(status);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
        TONE_CLASSES[resolved],
        className,
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full bg-current",
          pulse && "animate-pulse",
        )}
      />
      {label}
    </span>
  );
}
