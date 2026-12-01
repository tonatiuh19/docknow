export default {
  metaTitle: "Partner API — DockNow for Marinas & CRMs",
  metaDescription:
    "Integrate DockNow marina availability into your CRM or marina management system. Request sandbox and production API tokens via email.",
  sections: {
    overview: "Overview",
    authentication: "Authentication",
    environments: "Environments",
    requestAccess: "Request Access",
    conventions: "Conventions",
    endpoints: "Endpoints",
    examples: "Examples",
    errors: "Errors & Limits",
  },
  params: {
    city: "Exact city name",
    state: "State or province code",
    checkIn: "Arrival date (YYYY-MM-DD)",
    checkOut: "Departure date (YYYY-MM-DD)",
    searchTerm: "Free-text search on name, description, city",
    minPrice: "Minimum price per day",
    maxPrice: "Maximum price per day",
    businessTypeId: "Filter by business type ID",
    limit: "Page size (default 20)",
    offset: "Pagination offset (default 0)",
    slug: "Marina URL slug (e.g. golden-gate-harbor)",
    marinaId: "DockNow marina ID",
    boatLength: "Required slip length (meters)",
    boatWidth: "Required slip width (meters)",
    boatDraft: "Required slip depth (meters)",
    popularLimit: "Max results (default 8)",
  },
  endpointDocs: {
    search: {
      title: "Search marinas",
      description:
        "Search and filter bookable marinas by location, dates, amenities, boat dimensions, and more. Use checkIn/checkOut to restrict results to venues with availability in that range.",
    },
    filters: {
      title: "Filter metadata",
      description:
        "Returns all filter options for building search UIs: locations, amenity types, price range, marina features, and more.",
    },
    details: {
      title: "Marina details",
      description:
        "Full marina profile by URL slug — slips summary, images, amenities, service pricing, and contact info.",
    },
    availability: {
      title: "Availability calendar",
      description:
        "Booked dates, blocked dates, and available slips for a marina. Provide checkIn and checkOut together to compute slip availability for a stay.",
    },
    slips: {
      title: "Available slips",
      description:
        "Slips that fit the requested boat dimensions and are free for the entire date range.",
    },
    popular: {
      title: "Popular destinations",
      description:
        "Top cities ranked by marina count and average rating — useful for discovery widgets.",
    },
    health: {
      title: "Health check",
      description:
        "Verify API reachability and uptime from your monitoring stack.",
    },
  },
  returns: "Returns {{shape}}",
  copyCode: "Copy code",
  copied: "Copied",
  copy: "Copy",
  mailSubject: "DockNow Partner API — Token Request",
  mailBody:
    "Hello DockNow Integrations Team,\n\nI would like to request API access for our marina / CRM integration.\n\nOrganization name:\nMarina name(s) on DockNow:\nTechnical contact name:\nTechnical contact email:\nUse case (availability sync, booking widget, PMS integration, etc.):\nEstimated API call volume (per day):\n\nPlease issue a sandbox (test) token first. We will request production access after UAT.\n\nThank you.",
  heroTitle: "Partner API",
  heroSubtitle:
    "Sell DockNow slip availability from your CRM, marina website, or property management system. Access is token-based — request a sandbox key to test, then a production key when you are ready to go live.",
  requestToken: "Request API Token",
  browseEndpoints: "Browse Endpoints",
  onThisPage: "On this page",
  overviewP1:
    "The DockNow Partner API lets marinas and authorized CRM / PMS vendors expose real-time slip availability and marina catalog data to their own channels while inventory and bookings remain authoritative on DockNow.",
  overviewP2:
    "Typical integration flows include embedding search on your website, syncing availability into a marina office CRM, and powering custom booking widgets that hand off checkout to DockNow when a guest is ready to pay.",
  features: {
    tokenTitle: "Token access",
    tokenText: "Per-marina API keys scoped to your venues only.",
    restTitle: "REST + JSON",
    restText: "Standard HTTPS GET endpoints with predictable envelopes.",
    sandboxTitle: "Sandbox first",
    sandboxText: "Test against sandbox data before production go-live.",
  },
  authIntroBefore: "Every partner request must include your API token in the",
  authIntroAfter: "header:",
  headerLabel: "Header",
  authNote:
    "Tokens are issued per marina organization. A token only returns data for marinas linked to your account. Do not expose tokens in client-side browser code — call the API from your server or secure backend.",
  bookingCreation: "Booking creation",
  bookingCreationNote:
    "(payment intents, guest auth, confirmations) uses separate user-scoped JWT flows documented for end-user apps. Partner tokens are read-focused for catalog and availability. Contact us if you need write/booking scopes.",
  env: {
    sandbox: "Sandbox",
    production: "Production",
  },
  baseUrl: "Base URL",
  tokenPrefix: "Token prefix",
  sandboxNote:
    "Sandbox tokens access test marinas and synthetic availability. No charges or live bookings are created.",
  productionNote:
    "Production tokens serve live inventory. Only request after completing sandbox UAT and signing the partner agreement.",
  localDevBefore: "Local development via this app uses",
  localDevAfter: "(same routes, proxied through Vite).",
  steps: {
    s1Title: "Email integrations",
    s1Body:
      "Send a request to {{email}} from your marina or company domain. Include marina name, technical contact, and integration use case.",
    s2Title: "Receive sandbox token",
    s2Body:
      "We provision a dn_test_ token tied to your marina IDs within 1–2 business days. Use it against the sandbox base URL.",
    s3Title: "Complete UAT",
    s3Body:
      "Validate search, availability, and slip endpoints against your CRM. Share any issues with our integrations team.",
    s4Title: "Production token",
    s4Body:
      "After UAT sign-off and partner terms, we issue a dn_live_ token for the production environment.",
  },
  emailButton: "Email {{email}}",
  conv: {
    jsonBefore: "All responses are JSON with",
    jsonMiddle1: ". On success, payload is in",
    jsonMiddle2: "; on failure,",
    jsonAfter: "contains a human-readable message.",
    dates: "Dates use ISO 8601 calendar dates:",
    dimensionsBefore: "Boat and slip dimensions are in",
    meters: "meters",
    acceptBefore: "Use",
    acceptAfter: "on every request.",
  },
  successEnvelope: "Success envelope",
  partnerToken: "Partner token",
  noAuth: "No auth",
  pathParameters: "Path parameters",
  queryParameters: "Query parameters",
  colName: "Name",
  colRequired: "Required",
  colDescription: "Description",
  yes: "Yes",
  no: "No",
  response: "Response:",
  exampleCurl: "cURL — availability",
  exampleJs: "JavaScript — marina search",
  exampleResponse: "Sample availability response",
  errorsTitle: "Errors & Rate Limits",
  colMeaning: "Meaning",
  httpCodes: {
    c200: "Success",
    c400: "Invalid or missing parameters",
    c401: "Missing, invalid, or revoked API token",
    c403: "Token valid but not authorized for this marina",
    c404: "Resource not found",
    c429: "Rate limit exceeded — back off and retry",
    c500: "Server error — retry with exponential backoff",
  },
  rateBefore: "Production tokens are limited to",
  rateProd: "120 requests per minute",
  rateMiddle: "per token by default. Sandbox tokens allow",
  rateSandbox: "30 requests per minute",
  rateAfter:
    ". Contact integrations if you need higher throughput for bulk sync jobs.",
  ctaTitle: "Ready to integrate?",
  ctaBody:
    "Email us to receive your sandbox token and marina ID mapping. Our team helps marinas and CRM vendors go live on DockNow availability.",
} as const;
