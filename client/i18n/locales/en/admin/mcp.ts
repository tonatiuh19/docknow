export default {
  mcp: {
    consentTitle: "Connect AI assistant",
    consentSubtitle:
      "Cursor or Claude wants to access your marina fleet data on DockNow.",
    consentAs: "Signed in as {{name}} ({{email}})",
    you: "You",
    permFleet: "View marinas, slips, and occupancy across your fleet",
    permReports: "Run host reports and visitor analytics",
    permBookings: "Read bookings, payments, and client summaries",
    permWrites:
      "Propose booking status, block-date, or email changes (confirm required)",
    permNotify:
      "Email DockNow product bugs or feature suggestions to alex@docknow.com (confirm required)",
    permPlatformElevated:
      "Platform mode: cross-marina reads/writes, support tickets, marina activation, and host role tools (confirm required)",
    permPlatformPii:
      "Platform mode may expose guest email and phone in booking and support tools — treat as confidential",
    consentNote:
      "You can revoke access anytime from the Ask AI panel → MCP connections. Writes and emails never run without an explicit CONFIRM. Directory-only marina listings do not unlock platform mode.",
    permEmail: "Send emails to guests via DockNow (confirm required)",
    allow: "Allow",
    deny: "Deny",
    invalidRequest: "This consent link is missing required OAuth parameters.",
  },
  ask: {
    loadingStatus: "Checking AI availability…",
    disabled:
      "Host AI is turned off. Set ADMIN_AI_ENABLED=1 on the server to enable Ask and MCP.",
    notProvisioned:
      "Anthropic Ask key is not configured. Set ADMIN_AI_ASK_API_KEY on the server (independent of MCP).",
    invalidKey:
      "Anthropic rejected the Ask API key. Replace ADMIN_AI_ASK_API_KEY with a valid key from console.anthropic.com.",
    billing: "Anthropic billing rejected this request. Check the API key plan.",
    modelConfig: "The configured Anthropic model is invalid.",
    chatHeading: "Marina assistant",
    edgeTag: "Ask AI",
    openPanel: "Open chat",
    closePanel: "Close chat",
    panelHint: "Fleet Q&A — stays with you on every admin page",
    emptyTitle: "Ask about your fleet",
    emptyBody:
      "Try “bookings by marina last 30 days” or “compare occupancy across my marinas”.",
    placeholder: "Ask about bookings, occupancy, payments…",
    send: "Send",
    clear: "Clear",
    thinking: "Thinking…",
    toolsUsed: "Tools: {{tools}}",
    connectionsTitle: "Connected AI apps",
    cursorHint:
      "Connect Cursor with .cursor/mcp.json pointing at https://www.docknow.com/api/mcp, then Allow on the consent screen.",
    noConnections: "No MCP clients connected yet.",
    revoke: "Revoke",
  },
} as const;
