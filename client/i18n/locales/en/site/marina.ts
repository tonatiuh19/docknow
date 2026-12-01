/** Guest marina detail page (/discover/:slug). */
export default {
  meta: {
    description_one:
      "Book at {{name}} in {{city}}. {{count}} slip from {{price}}/night.",
    description_other:
      "Book at {{name}} in {{city}}. {{count}} slips from {{price}}/night.",
    keywords: "{{name}}, {{city}} marina, boat slip, dock rental",
  },
  shareText: "Check out {{name}} on DockNow",
  notFound: {
    title: "Marina not found",
    body: "This marina doesn't exist or has been removed.",
    cta: "Browse Marinas",
  },
  unknownCity: "Unknown city",
  nav: {
    home: "DockNow home",
    back: "Back",
    backTo: "Back to {{name}}",
    share: "Share",
    save: "Save",
  },
  booking: {
    assignedByMarina: "Assigned by marina",
    notApplicable: "N/A",
  },
  gallery: {
    morePhotos_one: "+{{count}} more",
    morePhotos_other: "+{{count}} more",
    showAll: "Show all photos",
    close: "Close gallery",
    previous: "Previous photo",
    next: "Next photo",
  },
  featured: "Featured",
  reviews_one: "{{count}} review",
  reviews_other: "{{count}} reviews",
  slips_one: "{{count}} slip",
  slips_other: "{{count}} slips",
  availableCount_one: "{{count}} available",
  availableCount_other: "{{count}} available",
  nights_one: "{{count}} night",
  nights_other: "{{count}} nights",
  about: "About this marina",
  availableServices: "Available services",
  pricePerNight: "{{price}} / night",
  services: {
    slip: {
      label: "Marina Slip",
      description: "Standard boat slip reservation at the marina dock.",
    },
    dry_stack: {
      label: "Dry Stack",
      description:
        "Forklift-based dry storage — your boat is stacked ashore and launched on demand.",
    },
    shipyard_maintenance: {
      label: "Shipyard Maintenance",
      description:
        "Haul-out, bottom paint, engine service, and full shipyard work.",
    },
  },
  amenities: {
    title: "What this place offers",
    showLess: "Show less",
    showAll_one: "Show {{count}} amenity",
    showAll_other: "Show all {{count}} amenities",
  },
  vessel: {
    title: "Vessel requirements",
    maxLength: "Max length",
    maxDraft: "Max draft",
  },
  whereYoullBe: "Where you'll be",
  mapTitle: "Marina location",
  mapUnavailable: "Map unavailable",
  widget: {
    fromPrice: "from {{price}}",
    perNight: "/ night",
    serviceType: "Service type",
    fromPerNight: "from {{price}} /night",
    pricePerNightShort: "{{price}} /night",
    selectDates: "Select dates",
    selectDatesAndSlip: "Select dates & slip",
    selectYourDates: "Select your dates",
    perFootNote:
      "Rate based on your boat length and stay duration. Final price (+ IVA) is calculated after you select your vessel.",
    electricityNote: "Electricity billed separately at {{rate}}/kWh after your stay.",
    priceTimesNights_one: "{{price}} × {{count}} night",
    priceTimesNights_other: "{{price}} × {{count}} nights",
    serviceFee: "Service fee",
    total: "Total",
    loading: "Loading…",
    reserve: "Reserve",
    notChargedYet: "You won't be charged yet",
    selectDatesHint: "Select your dates above to see pricing",
    chooseSlipHint: "Choose an available slip above to continue",
    selectServiceHint: "Select a service type above to get started",
  },
  trust: {
    payments: "Payments secured by DockNow Protection",
    cancellation: "Free cancellation within 48 hours",
    verified: "DockNow verified marina",
  },
  mobile: {
    fromPerNight: "From {{price}} / night",
    checkAvailability: "Check availability",
  },
};
