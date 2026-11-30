export interface HostDashboardBooking {
  id: number;
  total_amount: number;
  status: string;
  created_at: string;
  check_in_date?: string;
  check_out_date?: string;
  marina_name: string;
  guest_name: string;
  slip_number?: string | null;
  boat_name?: string | null;
  booking_origin?: string | null;
  pre_checkout_completed?: number | boolean;
}

export interface HostDashboardArrival {
  id: number;
  check_in_date: string;
  check_out_date: string;
  status: string;
  marina_name: string;
  guest_name: string;
  slip_number?: string | null;
  boat_name?: string | null;
  pre_checkout_completed?: number | boolean;
}

export interface HostDashboardActionItem {
  id: string;
  type: "approval" | "arrival" | "documents" | "support" | "pre_checkout";
  title: string;
  description: string;
  link: string;
  priority: "high" | "medium" | "low";
  count?: number;
}

export interface HostDashboardMarinaSnapshot {
  id: number;
  name: string;
  total_slips: number;
  available_slips: number;
  occupied_slips: number;
  total_revenue: number;
  pending_bookings: number;
}

export interface HostDashboardStats {
  totalBookings: number;
  totalRevenue: number;
  activeBookings: number;
  totalMarinas: number;
  recentBookings: HostDashboardBooking[];
  bookingsByStatus: { status: string; count: number }[];
  pendingApprovalCount: number;
  arrivalsToday: number;
  departuresToday: number;
  arrivalsThisWeek: number;
  occupancyRate: number;
  availableSlips: number;
  totalSlips: number;
  openSupportTickets: number;
  pendingDocumentReviews: number;
  unreadNotifications: number;
  revenueThisMonth: number;
  revenueLastMonth: number;
  bookingsThisMonth: number;
  totalClients: number;
  upcomingArrivals: HostDashboardArrival[];
  actionItems: HostDashboardActionItem[];
  marinaSnapshots: HostDashboardMarinaSnapshot[];
  revenueByMonth: { month: string; revenue: number; bookings: number }[];
}

export function formatDashboardCurrency(value: number | null | undefined): string {
  const amount = Number(value || 0);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDashboardPercent(value: number | null | undefined): string {
  const pct = Math.round(Number(value || 0));
  return `${pct}%`;
}

export function revenueChangePercent(
  current: number,
  previous: number,
): number | null {
  if (!previous) return current > 0 ? 100 : null;
  return Math.round(((current - previous) / previous) * 100);
}

export function statusCount(
  rows: { status: string; count: number }[] | undefined,
  status: string,
): number {
  return rows?.find((row) => row.status === status)?.count ?? 0;
}

export function bookingStatusTone(status: string): string {
  switch (status) {
    case "confirmed":
    case "completed":
      return "bg-primary/10 text-primary border-primary/20";
    case "pending":
    case "pending_approval":
      return "bg-secondary text-secondary-foreground border-border";
    case "cancelled":
      return "bg-muted text-muted-foreground border-border";
    default:
      return "bg-muted text-muted-foreground border-border";
  }
}

export function formatDashboardDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}
