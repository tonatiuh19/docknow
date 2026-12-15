/** AI-first support chat (floating bubble + /support page), shared by guests and hosts. */
export default {
  launcher: {
    open: "Chat with {{persona}} from DockNow",
    close: "Close chat",
  },
  header: {
    title: "{{persona}} · DockNow",
    subtitle: "AI assistant · a person can step in anytime",
    teamTitle: "DockNow support team",
    teamSubtitle: "A person from our team is on this chat",
    history: "Your conversations",
    newChat: "New conversation",
    expand: "Open full page",
    close: "Close",
  },
  history: {
    title: "Your conversations",
    empty: "No conversations yet",
    untitled: "New conversation",
    status: {
      active: "Open",
      handed_off: "With the team",
      closed: "Closed",
    },
  },
  empty: {
    greeting: "Hi! I'm {{persona}}.",
    greetingNamed: "Hi {{name}}! I'm {{persona}}.",
    guestIntro:
      "Ask me anything about marinas, your trips or your account. I'll check the details for you.",
    hostIntro:
      "Ask me anything about running your marina on DockNow: setup, your numbers, or something that isn't working.",
    visitorHint: "Sign in so I can look up your bookings.",
  },
  suggestions: {
    guest: {
      findMarina: {
        label: "Find a marina",
        prompt: "Help me find a marina for my boat.",
      },
      myBooking: {
        label: "My reservation",
        prompt: "What's the status of my reservation?",
      },
      change: {
        label: "Change or cancel",
        prompt: "I need to change or cancel a booking.",
      },
      human: {
        label: "Talk to a person",
        prompt: "I'd like to talk to a person from the DockNow team.",
      },
    },
    host: {
      setup: {
        label: "Set up my marina",
        prompt: "What should I set up first so guests can book my marina?",
      },
      pricing: {
        label: "Pricing per foot",
        prompt: "How do I set up per-foot pricing tiers?",
      },
      occupancy: {
        label: "This week's bookings",
        prompt: "Give me a quick summary of this week's bookings.",
      },
      human: {
        label: "Talk to DockNow",
        prompt: "I'd like to talk to a person from the DockNow team.",
      },
    },
  },
  status: {
    typing: "{{persona}} is typing…",
    acting: "On it…",
  },
  tools: {
    default: "Looking that up…",
    search_marinas: "Searching marinas…",
    get_marina: "Reading the marina's details…",
    check_availability: "Checking availability…",
    get_policy: "Reading our policies…",
    list_my_bookings: "Looking at your bookings…",
    get_booking: "Opening your booking…",
    list_my_boats: "Checking your boats…",
    get_price_quote: "Working out your price…",
    list_my_support_tickets: "Checking your tickets…",
    message_marina: "Preparing your message…",
    request_booking_cancellation: "Preparing the request…",
    escalate_to_team: "Bringing in the team…",
    list_marinas: "Checking your marinas…",
    marina_snapshot: "Checking your marina…",
    bookings_summary: "Adding up your bookings…",
    list_bookings: "Looking at bookings…",
    dashboard_stats: "Reading your dashboard…",
    query_report: "Running the report…",
  },
  staff: {
    badge: "DockNow team",
  },
  handoff: {
    title: "A person from the DockNow team is on it",
    body: "Ticket {{ticket}}. They'll reply here and by email.",
    backToAssistant: "Back to {{persona}}",
  },
  action: {
    messageTitle: "Send this message to {{marina}}?",
    cancelTitle: "Ask the marina to cancel booking #{{id}}?",
    aboutBooking: "About booking #{{id}}",
    dates: "{{from}} → {{to}}",
    total: "Total",
    reason: "Reason",
    refundNote:
      "The marina reviews the request. Any refund follows their cancellation policy.",
    confirm: "Confirm",
    decline: "Not now",
    confirmed: "Done",
    declined: "Cancelled",
    expired: "Expired, ask again if you still need it",
    failed: "Couldn't complete this",
    openConversation: "Open conversation",
  },
  composer: {
    label: "Message",
    placeholder: "Message {{persona}}…",
    placeholderTeam: "Write to the DockNow team…",
    send: "Send",
    disclaimer:
      "{{persona}} is an AI assistant and can make mistakes. Never share card numbers here.",
  },
  signIn: "Sign in",
  errors: {
    support_chat_failed: "Something went wrong. Please try again.",
    support_ai_unavailable: "I can't reply right now. Please try again in a moment.",
    support_ai_busy: "We're very busy right now. Please try again in a minute.",
    support_ai_timeout: "That took too long. Try asking in a simpler way.",
    support_rate_limited: "You're sending messages quickly. Please wait a few minutes.",
    support_chat_full: "This conversation is full. Start a new one with the + button.",
    support_ai_disabled: "Chat support is unavailable right now. Our help center is still open.",
    support_message_too_long: "That message is too long. Please shorten it.",
    support_message_required: "Write a message first.",
    support_action_not_found: "That request is no longer available.",
    support_chat_not_found: "We couldn't find that conversation.",
    session_expired: "Your session expired. Please sign in again.",
    support_identity_required: "Please reload the page and try again.",
    invalid_action_decision: "Something went wrong. Please try again.",
  },
  page: {
    metaTitle: "Support: chat with DockNow",
    metaDescription:
      "Get help with marinas, bookings, payments and your DockNow account, any time. Our AI concierge answers right away, and a person from the team steps in when needed.",
    eyebrow: "Support, any time",
    heading: "How can we help?",
    sub: "Chat with {{persona}}, our AI concierge: answers about your bookings, marinas and our policies in seconds, and a person from the team can step in anytime.",
    faq: "Browse the help center",
    backToAdmin: "Back to the admin panel",
    points: {
      bookings: {
        title: "Your bookings, instantly",
        body: "Status, dates, prices, arrival documents and FMM, straight from your account.",
      },
      marinas: {
        title: "Marinas and availability",
        body: "Find a slip, compare marinas, and message the marina without leaving the chat.",
      },
      team: {
        title: "A real team behind it",
        body: "When something needs a person, {{persona}} brings in the DockNow team. They reply here and by email.",
      },
      safe: {
        title: "Nothing happens without you",
        body: "Messages and cancellation requests only go out after you tap Confirm.",
      },
    },
  },
};
