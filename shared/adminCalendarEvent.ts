export type AdminCalendarEventMeta = {
  type: "booking" | "blocked";
  guestName?: string;
  marinaName?: string;
  slipNumber?: string | null;
  boatName?: string | null;
  boatLength?: number | null;
  boatType?: string | null;
  totalDays?: number;
  status?: string;
  isCheckIn?: boolean;
  isCheckOut?: boolean;
  blockReason?: string;
  blockTime?: string;
};

export function formatAdminCalendarEventMeta(
  event: AdminCalendarEventMeta,
  density: "compact" | "comfortable",
): string {
  if (event.type === "blocked") {
    return event.slipNumber
      ? `Blocked · Slip ${event.slipNumber}`
      : event.blockReason || "Blocked";
  }

  const parts: string[] = [];

  if (event.boatLength != null && Number(event.boatLength) > 0) {
    parts.push(`${Number(event.boatLength)}m`);
  }
  if (event.boatType && density === "comfortable") {
    parts.push(event.boatType);
  }
  if (event.slipNumber) {
    parts.push(
      density === "compact" ? event.slipNumber : `Slip ${event.slipNumber}`,
    );
  } else if (event.boatName && density === "comfortable") {
    parts.push(event.boatName);
  }
  if (event.totalDays && density === "comfortable") {
    parts.push(`${event.totalDays}n`);
  }
  if (event.isCheckIn) {
    parts.unshift("Arrival");
  } else if (event.isCheckOut) {
    parts.unshift("Depart");
  }

  return parts.length > 0 ? parts.join(" · ") : event.marinaName || "Booking";
}

export function formatAdminCalendarEventTooltip(
  event: AdminCalendarEventMeta & { label?: string },
): string {
  if (event.type === "blocked") {
    return [event.blockReason, event.blockTime].filter(Boolean).join(" · ");
  }
  return [
    event.guestName,
    event.boatLength != null ? `${event.boatLength}m` : null,
    event.boatType,
    event.boatName,
    event.slipNumber ? `Slip ${event.slipNumber}` : null,
    event.totalDays ? `${event.totalDays} nights` : null,
    event.status?.replace(/_/g, " "),
  ]
    .filter(Boolean)
    .join(" · ");
}

