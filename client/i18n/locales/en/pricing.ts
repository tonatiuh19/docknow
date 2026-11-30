export default {
  hostAssignsSlip:
    "This marina assigns the muelle after booking. You can assign a slip from the booking detail panel later.",
  electricityDisclaimer:
    "Electricity billed separately at ${{rate}}/kWh after your stay.",
  ivaLine: "{{label}} ({{rate}}%)",
  quoteLoading: "Calculating quote…",
  quoteError: "Unable to load quote",
  perFootReserve:
    "Rate depends on vessel length and stay duration — you'll see the exact total before confirming.",
  completeDimensionsTitle: "Complete vessel dimensions",
  completeDimensionsBody:
    "This marina requires beam and draft to calculate your rate.",
  lengthLabel: "Length",
  beamLabel: "Beam",
  draftLabel: "Draft",
  saveDimensions: "Save dimensions",
  tierEditorTitle: "Per-foot rate tiers",
  tierLengthMin: "Min ft",
  tierLengthMax: "Max ft",
  tierDurationMin: "Min nights",
  tierDurationMax: "Max nights",
  tierRate: "$/ft/night",
  addTier: "Add tier",
  removeTier: "Remove",
  revisePricingTitle: "Revise quote",
  revisePricingDescription:
    "Update verified dimensions to re-calculate the tiered rate. The guest must accept any total change before you can charge.",
  revisePricingNote: "Note to guest (optional)",
  revisePricingSubmit: "Re-quote & request approval",
  revisePricingPending:
    "Awaiting guest approval — ${{previous}} → ${{current}}",
  revisionBannerTitle: "Updated marina quote",
  revisionBannerBody:
    "{{marina}} revised your total to ${{current}} (was ${{previous}}). Accept to proceed or decline to restore the previous quote.",
  revisionAccept: "Accept new total",
  revisionDecline: "Decline & restore",
  revisionAccepted: "You accepted the revised total.",
  revisionDeclined: "Previous quote restored.",
  manualBookingBeam: "Beam (m)",
  manualBookingDraft: "Draft (m)",
} as const;
