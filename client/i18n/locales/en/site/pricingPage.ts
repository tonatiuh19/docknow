export default {
  metaTitle: "Pricing — DockNow",
  metaDescription:
    "Transparent pricing for boaters and marina operators. See exactly what you pay — no surprises.",
  badge: "Simple, Transparent Pricing",
  heroTitle: "No Surprises.",
  heroTitleAccent: "Ever.",
  heroSubtitle:
    "Whether you're booking a slip or listing a marina, our pricing is straightforward, fair, and shown upfront — every time.",
  tabGuests: "For Boaters & Guests",
  tabMarinas: "For Marinas & Ports",
  guestTitle: "No Subscription Needed",
  guestBody:
    "Creating a DockNow account is completely free. You only pay when you book — and the total price, including a small service fee, is shown transparently before you confirm.",
  serviceFeeTitle: "Service Fee",
  serviceFeeBody:
    "A small percentage of the booking total, displayed clearly on the checkout screen. This covers platform costs, payment processing, and 24/7 support.",
  secureCheckoutTitle: "Secure Checkout",
  secureCheckoutBody:
    "Payments are handled by Stripe. Your card details are never stored on DockNow servers, and every transaction is encrypted end-to-end.",
  guestAccount: "Guest Account",
  free: "Free",
  guestFeatures: {
    noFees: "No subscription or account fees",
    transparentFee: "Transparent service fee shown at checkout",
    securePayments: "Secure Stripe payments — no card stored without consent",
    instantConfirmation: "Instant booking confirmation & email receipt",
    freeCancellation: "Free cancellation within booking policy window",
    support: "24/7 customer support",
  },
  browseSlips: "Browse Available Slips",
  exampleTitle: "Example Booking",
  exampleSubtitle: "A {{nights}}-night slip at {{rate}}/night",
  exampleLine: "{{nights}} nights × {{rate}}",
  exampleServiceFee: "Service fee",
  exampleShownAtCheckout: "shown at checkout",
  exampleYouSee: "You see before paying",
  exampleFullTotal: "Full total shown",
  marinaTitle: "Start Free, Scale When You're Ready",
  marinaSubtitle:
    "No upfront fees. List your venue, accept your first bookings, and upgrade as your needs grow.",
  mostPopular: "Most Popular",
  tiers: {
    starter: {
      name: "Starter",
      tagline: "For smaller venues just getting started",
      price: "Free",
      period: "to list",
      cta: "Get Started Free",
      features: {
        slips: "List up to 10 slips",
        calendar: "Basic booking calendar",
        messaging: "Standard guest messaging",
        fee: "5% transaction fee per booking",
        support: "Email support",
      },
    },
    professional: {
      name: "Professional",
      tagline: "For marinas ready to scale",
      price: "Contact Us",
      period: "for pricing",
      cta: "Talk to Sales",
      features: {
        slips: "Unlimited slip listings",
        calendar: "Advanced calendar & price rules",
        precheckin: "Pre-check-in custom flows",
        identity: "Guest Identity Verification",
        fee: "Reduced transaction fee",
        analytics: "Analytics & revenue reports",
        support: "Priority support",
      },
    },
    enterprise: {
      name: "Enterprise",
      tagline: "For large multi-marina operators",
      price: "Custom",
      period: "negotiated",
      cta: "Contact Sales",
      features: {
        everything: "Everything in Professional",
        dashboard: "Multi-marina dashboard",
        manager: "Dedicated account manager",
        api: "API access & integrations",
        branding: "Custom branding options",
        discounts: "Volume-based fee discounts",
        sla: "SLA-backed uptime guarantee",
      },
    },
  },
  enterpriseTitle: "Need a Custom Enterprise Quote?",
  enterpriseBody:
    "For large marina operators with 50+ slips, multi-venue management, or API integration needs — we'll build a solution around you.",
  contactSales: "Contact Sales",
  faqTitle: "Frequently Asked Questions",
  faqs: {
    money: {
      q: "How does DockNow make money?",
      a: "DockNow charges a small service fee to guests at checkout, plus a per-transaction fee to marina operators. There are no monthly subscription fees on the Starter plan.",
    },
    payouts: {
      q: "When do marinas receive their payouts?",
      a: "Payments are processed via Stripe. Funds are released to the marina after the guest checks in, typically within 2–5 business days depending on your bank.",
    },
    hidden: {
      q: "Are there any hidden fees for guests?",
      a: "Never. The full price — including the service fee — is shown clearly before you confirm a booking. No surprises at checkout.",
    },
    cancelListing: {
      q: "Can I cancel my listing at any time?",
      a: "Yes. Marina operators can deactivate their listings at any time from the host dashboard. There are no long-term contracts on the Starter plan.",
    },
    guestCancels: {
      q: "What happens if a guest cancels?",
      a: "Refund policies are set per marina. DockNow processes the refund automatically in accordance with the marina's stated policy at the time of booking.",
    },
  },
};
