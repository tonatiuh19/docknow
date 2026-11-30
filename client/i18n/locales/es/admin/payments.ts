export default {
  metaTitle: "Pagos de administración",
  metaDescription:
    "Siga ingresos, pagos y estado de transacciones de marinas administradas en DockNow.",
  pageTitle: "Pagos e ingresos",
  pageDescription: "Siga sus ganancias y pagos",
  stats: {
    totalEarnings: "Ingresos totales",
    pendingPayout: "Pago pendiente",
    totalTransactions: "Transacciones totales",
  },
  exportReport: "Exportar reporte",
  paymentTransactions: "Transacciones de pago",
  stripeLabel: "Stripe",
  columns: {
    date: "Fecha",
    guest: "Huésped",
    marina: "Marina",
    booking: "Reserva",
    method: "Método",
    stripeStatus: "Estado Stripe",
    amount: "Monto",
  },
  bookingBadge: "#{{id}}",
  refunded: "Reembolsado",
  emptyMessage: "Aún no hay transacciones",
  notAvailable: "N/D",
} as const;
