export default {
  hostAssignsSlip:
    "Esta marina asigna el muelle después de la reserva. Puede asignar un slip desde el panel de detalle más tarde.",
  electricityDisclaimer:
    "La electricidad se factura por separado a ${{rate}}/kWh después de su estadía.",
  ivaLine: "{{label}} ({{rate}}%)",
  quoteLoading: "Calculando cotización…",
  quoteError: "No se pudo cargar la cotización",
  perFootReserve:
    "La tarifa depende de la eslora y la duración — verá el total exacto antes de confirmar.",
  completeDimensionsTitle: "Complete las dimensiones de la embarcación",
  completeDimensionsBody:
    "Esta marina requiere manga y calado para calcular su tarifa.",
  lengthLabel: "Eslora",
  beamLabel: "Manga",
  draftLabel: "Calado",
  saveDimensions: "Guardar dimensiones",
  tierEditorTitle: "Tarifas por pie",
  tierLengthMin: "Pie mín",
  tierLengthMax: "Pie máx",
  tierDurationMin: "Noches mín",
  tierDurationMax: "Noches máx",
  tierRate: "$/pie/noche",
  addTier: "Agregar nivel",
  removeTier: "Eliminar",
  revisePricingTitle: "Revisar cotización",
  revisePricingDescription:
    "Actualice las dimensiones verificadas para recalcular la tarifa. El huésped debe aceptar cualquier cambio antes del cobro.",
  revisePricingNote: "Nota al huésped (opcional)",
  revisePricingSubmit: "Recotizar y solicitar aprobación",
  revisePricingPending:
    "Esperando aprobación del huésped — ${{previous}} → ${{current}}",
  revisionBannerTitle: "Cotización actualizada",
  revisionBannerBody:
    "{{marina}} revisó su total a ${{current}} (antes ${{previous}}). Acepte para continuar o rechace para restaurar la cotización anterior.",
  revisionAccept: "Aceptar nuevo total",
  revisionDecline: "Rechazar y restaurar",
  revisionAccepted: "Aceptó la cotización revisada.",
  revisionDeclined: "Se restauró la cotización anterior.",
  manualBookingBeam: "Manga (m)",
  manualBookingDraft: "Calado (m)",
} as const;
