export default {
  metaTitle: "Admin Payments",
  metaDescription:
    "Track revenue, payouts, and payment transaction status for managed marinas in DockNow admin.",
  pageTitle: "Payments & Revenue",
  pageDescription: "Track your earnings and payouts",
  stats: {
    totalEarnings: "Total Earnings",
    pendingPayout: "Pending Payout",
    totalTransactions: "Total Transactions",
  },
  exportReport: "Export Report",
  paymentTransactions: "Payment Transactions",
  stripeLabel: "Stripe",
  columns: {
    date: "Date",
    guest: "Guest",
    marina: "Marina",
    booking: "Booking",
    method: "Method",
    stripeStatus: "Stripe Status",
    amount: "Amount",
  },
  bookingBadge: "#{{id}}",
  refunded: "Refunded",
  emptyMessage: "No transactions yet",
  notAvailable: "N/A",
} as const;
