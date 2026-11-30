import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Anchor,
  BookOpen,
  Check,
  ChevronRight,
  Code2,
  Copy,
  KeyRound,
  Mail,
  Server,
  Shield,
  Zap,
} from "lucide-react";
import Layout from "@/components/Layout";
import MetaHelmet from "@/components/MetaHelmet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const API_CONTACT_EMAIL = "integrations@docknow.com";

const apiBaseUrl =
  typeof import.meta !== "undefined" && import.meta.env?.VITE_API_URL
    ? import.meta.env.VITE_API_URL.replace(/\/$/, "")
    : typeof window !== "undefined"
      ? `${window.location.origin}/api`
      : "https://docknow.com/api";

const PROD_BASE = "https://api.docknow.com";
const SANDBOX_BASE = "https://sandbox-api.docknow.com";

type Env = "sandbox" | "production";

const SECTIONS = [
  { id: "overview", label: "Overview" },
  { id: "authentication", label: "Authentication" },
  { id: "environments", label: "Environments" },
  { id: "request-access", label: "Request Access" },
  { id: "conventions", label: "Conventions" },
  { id: "endpoints", label: "Endpoints" },
  { id: "examples", label: "Examples" },
  { id: "errors", label: "Errors & Limits" },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

interface EndpointDoc {
  method: "GET" | "POST";
  path: string;
  title: string;
  description: string;
  auth: "partner" | "public";
  query?: Array<{ name: string; required?: boolean; description: string }>;
  pathParams?: Array<{ name: string; description: string }>;
  responseNote?: string;
}

const PARTNER_ENDPOINTS: EndpointDoc[] = [
  {
    method: "GET",
    path: "/marinas/search",
    title: "Search marinas",
    description:
      "Search and filter bookable marinas by location, dates, amenities, boat dimensions, and more. Use checkIn/checkOut to restrict results to venues with availability in that range.",
    auth: "partner",
    query: [
      { name: "city", description: "Exact city name" },
      { name: "state", description: "State or province code" },
      { name: "checkIn", description: "Arrival date (YYYY-MM-DD)" },
      { name: "checkOut", description: "Departure date (YYYY-MM-DD)" },
      {
        name: "searchTerm",
        description: "Free-text search on name, description, city",
      },
      { name: "minPrice", description: "Minimum price per day" },
      { name: "maxPrice", description: "Maximum price per day" },
      { name: "businessTypeId", description: "Filter by business type ID" },
      { name: "limit", description: "Page size (default 20)" },
      { name: "offset", description: "Pagination offset (default 0)" },
    ],
    responseNote: "Returns { marinas[], pagination: { total, limit, offset } }",
  },
  {
    method: "GET",
    path: "/marinas/filters",
    title: "Filter metadata",
    description:
      "Returns all filter options for building search UIs: locations, amenity types, price range, marina features, and more.",
    auth: "partner",
  },
  {
    method: "GET",
    path: "/marinas/{slug}",
    title: "Marina details",
    description:
      "Full marina profile by URL slug — slips summary, images, amenities, service pricing, and contact info.",
    auth: "partner",
    pathParams: [
      {
        name: "slug",
        description: "Marina URL slug (e.g. golden-gate-harbor)",
      },
    ],
  },
  {
    method: "GET",
    path: "/marinas/availability",
    title: "Availability calendar",
    description:
      "Booked dates, blocked dates, and available slips for a marina. Provide checkIn and checkOut together to compute slip availability for a stay.",
    auth: "partner",
    query: [
      { name: "marinaId", required: true, description: "DockNow marina ID" },
      { name: "checkIn", description: "Arrival date (YYYY-MM-DD)" },
      { name: "checkOut", description: "Departure date (YYYY-MM-DD)" },
    ],
    responseNote: "Returns { bookedDates[], blockedDates[], availableSlips[] }",
  },
  {
    method: "GET",
    path: "/slips/available",
    title: "Available slips",
    description:
      "Slips that fit the requested boat dimensions and are free for the entire date range.",
    auth: "partner",
    query: [
      { name: "marinaId", required: true, description: "DockNow marina ID" },
      {
        name: "checkIn",
        required: true,
        description: "Arrival date (YYYY-MM-DD)",
      },
      {
        name: "checkOut",
        required: true,
        description: "Departure date (YYYY-MM-DD)",
      },
      { name: "boatLength", description: "Required slip length (meters)" },
      { name: "boatWidth", description: "Required slip width (meters)" },
      { name: "boatDraft", description: "Required slip depth (meters)" },
    ],
    responseNote: "Returns { slips[], availableCount }",
  },
  {
    method: "GET",
    path: "/marinas/popular-destinations",
    title: "Popular destinations",
    description:
      "Top cities ranked by marina count and average rating — useful for discovery widgets.",
    auth: "public",
    query: [{ name: "limit", description: "Max results (default 8)" }],
  },
  {
    method: "GET",
    path: "/health",
    title: "Health check",
    description:
      "Verify API reachability and uptime from your monitoring stack.",
    auth: "public",
  },
];

function CodeBlock({ code, label }: { code: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  const copy = useCallback(async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [code]);

  return (
    <div className="relative group rounded-xl border border-white/10 bg-navy-950 overflow-hidden">
      {label && (
        <div className="flex items-center justify-between px-4 py-2 border-b border-white/10 bg-navy-900/80">
          <span className="text-xs font-medium text-navy-300 uppercase tracking-wide">
            {label}
          </span>
          <button
            type="button"
            onClick={copy}
            className="flex items-center gap-1.5 text-xs text-navy-400 hover:text-white transition-colors"
            aria-label="Copy code"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copy
              </>
            )}
          </button>
        </div>
      )}
      {!label && (
        <button
          type="button"
          onClick={copy}
          className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 flex items-center gap-1 text-xs text-navy-400 hover:text-white transition-all"
          aria-label="Copy code"
        >
          {copied ? (
            <Check className="w-3.5 h-3.5" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
        </button>
      )}
      <pre className="p-4 overflow-x-auto text-sm leading-relaxed text-sky-100/90 font-mono">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function MethodBadge({ method }: { method: "GET" | "POST" }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 px-2 py-0.5 rounded-md text-xs font-bold font-mono",
        method === "GET"
          ? "bg-emerald-500/20 text-emerald-400"
          : "bg-sky-500/20 text-sky-400",
      )}
    >
      {method}
    </span>
  );
}

const ApiDevelopers = () => {
  const [activeSection, setActiveSection] = useState<SectionId>("overview");
  const [env, setEnv] = useState<Env>("sandbox");

  const baseUrl = env === "sandbox" ? SANDBOX_BASE : PROD_BASE;
  const tokenPrefix = env === "sandbox" ? "dn_test_" : "dn_live_";

  const mailtoRequest = useMemo(() => {
    const subject = encodeURIComponent("DockNow Partner API — Token Request");
    const body = encodeURIComponent(
      `Hello DockNow Integrations Team,

I would like to request API access for our marina / CRM integration.

Organization name:
Marina name(s) on DockNow:
Technical contact name:
Technical contact email:
Use case (availability sync, booking widget, PMS integration, etc.):
Estimated API call volume (per day):

Please issue a sandbox (test) token first. We will request production access after UAT.

Thank you.`,
    );
    return `mailto:${API_CONTACT_EMAIL}?subject=${subject}&body=${body}`;
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target.id) {
          setActiveSection(visible.target.id as SectionId);
        }
      },
      { rootMargin: "-20% 0px -60% 0px", threshold: [0, 0.25, 0.5] },
    );

    SECTIONS.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const scrollTo = (id: SectionId) => {
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
    setActiveSection(id);
  };

  const curlAvailability = `curl -s -G "${baseUrl}/marinas/availability" \\
  -H "Authorization: Bearer ${tokenPrefix}YOUR_TOKEN" \\
  -H "Accept: application/json" \\
  --data-urlencode "marinaId=42" \\
  --data-urlencode "checkIn=2026-07-01" \\
  --data-urlencode "checkOut=2026-07-05"`;

  const fetchSearch = `const response = await fetch(
  \`${baseUrl}/marinas/search?city=Newport+Beach&limit=10\`,
  {
    headers: {
      Authorization: "Bearer ${tokenPrefix}YOUR_TOKEN",
      Accept: "application/json",
    },
  },
);

const { success, data, error } = await response.json();
if (!success) throw new Error(error ?? "Request failed");

console.log(data.marinas, data.pagination);`;

  return (
    <Layout>
      <MetaHelmet
        title="Partner API — DockNow for Marinas & CRMs"
        description="Integrate DockNow marina availability into your CRM or marina management system. Request sandbox and production API tokens via email."
      />

      {/* Hero */}
      <section className="relative bg-gradient-to-br from-navy-950 via-navy-900 to-ocean-950 pt-28 pb-16 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-ocean-500/10 via-transparent to-transparent pointer-events-none" />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-16 h-16 bg-ocean-500/20 rounded-2xl flex items-center justify-center mx-auto mb-6"
          >
            <Code2 className="w-8 h-8 text-ocean-400" />
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="text-4xl md:text-5xl font-bold text-white mb-4"
          >
            Partner API
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-navy-200 text-lg max-w-2xl mx-auto mb-8"
          >
            Sell DockNow slip availability from your CRM, marina website, or
            property management system. Access is token-based — request a
            sandbox key to test, then a production key when you are ready to go
            live.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="flex flex-col sm:flex-row gap-3 justify-center"
          >
            <Button
              asChild
              size="lg"
              className="bg-ocean-500 hover:bg-ocean-400 text-white rounded-xl shadow-lg shadow-ocean-500/20"
            >
              <a href={mailtoRequest}>
                <Mail className="w-4 h-4 mr-2" />
                Request API Token
              </a>
            </Button>
            <Button
              type="button"
              size="lg"
              variant="outline"
              className="border-white/20 hover:bg-white/10 rounded-xl"
              onClick={() => scrollTo("endpoints")}
            >
              Browse Endpoints
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </motion.div>
        </div>
      </section>

      <div className="bg-navy-950 min-h-screen">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 flex flex-col lg:flex-row gap-10">
          {/* Sidebar nav */}
          <nav className="lg:w-56 shrink-0">
            <div className="lg:sticky lg:top-28 space-y-1">
              <p className="text-xs font-semibold text-navy-400 uppercase tracking-wider mb-3 px-2">
                On this page
              </p>
              {SECTIONS.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => scrollTo(id)}
                  className={cn(
                    "w-full text-left px-3 py-2 rounded-lg text-sm transition-colors",
                    activeSection === id
                      ? "bg-ocean-500/20 text-ocean-300 font-medium"
                      : "text-navy-300 hover:text-white hover:bg-navy-900/60",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </nav>

          {/* Main content */}
          <div className="flex-1 min-w-0 space-y-16 pb-20">
            {/* Overview */}
            <section id="overview" className="scroll-mt-28">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <Anchor className="w-6 h-6 text-ocean-400" />
                Overview
              </h2>
              <div className="space-y-4 text-navy-200 leading-relaxed">
                <p>
                  The DockNow Partner API lets marinas and authorized CRM / PMS
                  vendors expose real-time slip availability and marina catalog
                  data to their own channels while inventory and bookings remain
                  authoritative on DockNow.
                </p>
                <p>
                  Typical integration flows include embedding search on your
                  website, syncing availability into a marina office CRM, and
                  powering custom booking widgets that hand off checkout to
                  DockNow when a guest is ready to pay.
                </p>
              </div>
              <div className="grid sm:grid-cols-3 gap-4 mt-8">
                {[
                  {
                    icon: KeyRound,
                    title: "Token access",
                    text: "Per-marina API keys scoped to your venues only.",
                  },
                  {
                    icon: Server,
                    title: "REST + JSON",
                    text: "Standard HTTPS GET endpoints with predictable envelopes.",
                  },
                  {
                    icon: Shield,
                    title: "Sandbox first",
                    text: "Test against sandbox data before production go-live.",
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="p-5 rounded-2xl border border-white/10 bg-navy-900/40"
                  >
                    <item.icon className="w-5 h-5 text-ocean-400 mb-3" />
                    <h3 className="text-white font-semibold mb-1">
                      {item.title}
                    </h3>
                    <p className="text-sm text-navy-300">{item.text}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Authentication */}
            <section id="authentication" className="scroll-mt-28">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <KeyRound className="w-6 h-6 text-ocean-400" />
                Authentication
              </h2>
              <div className="space-y-4 text-navy-200 leading-relaxed">
                <p>
                  Every partner request must include your API token in the{" "}
                  <code className="text-sky-300 bg-navy-900 px-1.5 py-0.5 rounded text-sm">
                    Authorization
                  </code>{" "}
                  header:
                </p>
              </div>
              <CodeBlock
                label="Header"
                code={`Authorization: Bearer ${tokenPrefix}<your_token>`}
              />
              <p className="text-navy-300 text-sm mt-4">
                Tokens are issued per marina organization. A token only returns
                data for marinas linked to your account. Do not expose tokens in
                client-side browser code — call the API from your server or
                secure backend.
              </p>
              <div className="mt-6 p-4 rounded-xl border border-amber-500/30 bg-amber-500/5">
                <p className="text-sm text-amber-200/90">
                  <strong className="text-amber-300">Booking creation</strong>{" "}
                  (payment intents, guest auth, confirmations) uses separate
                  user-scoped JWT flows documented for end-user apps. Partner
                  tokens are read-focused for catalog and availability. Contact
                  us if you need write/booking scopes.
                </p>
              </div>
            </section>

            {/* Environments */}
            <section id="environments" className="scroll-mt-28">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <Zap className="w-6 h-6 text-ocean-400" />
                Environments
              </h2>
              <div className="inline-flex bg-navy-900/60 border border-white/10 rounded-2xl p-1 mb-6">
                {(["sandbox", "production"] as const).map((e) => (
                  <button
                    key={e}
                    type="button"
                    onClick={() => setEnv(e)}
                    className={cn(
                      "px-5 py-2 rounded-xl text-sm font-medium capitalize transition-all",
                      env === e
                        ? "bg-ocean-500 text-white shadow-lg shadow-ocean-500/30"
                        : "text-navy-200 hover:text-white",
                    )}
                  >
                    {e}
                  </button>
                ))}
              </div>
              <div className="rounded-2xl border border-white/10 bg-navy-900/40 p-6 space-y-4">
                <div>
                  <p className="text-xs text-navy-400 uppercase tracking-wide mb-1">
                    Base URL
                  </p>
                  <p className="font-mono text-sky-300 text-lg">{baseUrl}</p>
                </div>
                <div>
                  <p className="text-xs text-navy-400 uppercase tracking-wide mb-1">
                    Token prefix
                  </p>
                  <p className="font-mono text-sky-300">{tokenPrefix}…</p>
                </div>
                <p className="text-sm text-navy-300">
                  {env === "sandbox"
                    ? "Sandbox tokens access test marinas and synthetic availability. No charges or live bookings are created."
                    : "Production tokens serve live inventory. Only request after completing sandbox UAT and signing the partner agreement."}
                </p>
              </div>
              <p className="text-sm text-navy-400 mt-4">
                Local development via this app uses{" "}
                <code className="text-navy-300">{apiBaseUrl}</code> (same
                routes, proxied through Vite).
              </p>
            </section>

            {/* Request access */}
            <section id="request-access" className="scroll-mt-28">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <Mail className="w-6 h-6 text-ocean-400" />
                Request Access
              </h2>
              <div className="rounded-2xl border border-ocean-500/30 bg-gradient-to-br from-ocean-500/10 to-transparent p-6 md:p-8">
                <ol className="space-y-6">
                  {[
                    {
                      step: "1",
                      title: "Email integrations",
                      body: `Send a request to ${API_CONTACT_EMAIL} from your marina or company domain. Include marina name, technical contact, and integration use case.`,
                    },
                    {
                      step: "2",
                      title: "Receive sandbox token",
                      body: "We provision a dn_test_ token tied to your marina IDs within 1–2 business days. Use it against the sandbox base URL.",
                    },
                    {
                      step: "3",
                      title: "Complete UAT",
                      body: "Validate search, availability, and slip endpoints against your CRM. Share any issues with our integrations team.",
                    },
                    {
                      step: "4",
                      title: "Production token",
                      body: "After UAT sign-off and partner terms, we issue a dn_live_ token for the production environment.",
                    },
                  ].map((item) => (
                    <li key={item.step} className="flex gap-4">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ocean-500 text-white text-sm font-bold">
                        {item.step}
                      </span>
                      <div>
                        <h3 className="text-white font-semibold">
                          {item.title}
                        </h3>
                        <p className="text-navy-300 text-sm mt-1 leading-relaxed">
                          {item.body}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
                <Button
                  asChild
                  className="mt-8 bg-ocean-500 hover:bg-ocean-400"
                >
                  <a href={mailtoRequest}>
                    <Mail className="w-4 h-4 mr-2" />
                    Email {API_CONTACT_EMAIL}
                  </a>
                </Button>
              </div>
            </section>

            {/* Conventions */}
            <section id="conventions" className="scroll-mt-28">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <BookOpen className="w-6 h-6 text-ocean-400" />
                Conventions
              </h2>
              <ul className="space-y-3 text-navy-200">
                <li className="flex gap-2">
                  <ChevronRight className="w-4 h-4 text-ocean-400 shrink-0 mt-1" />
                  <span>
                    All responses are JSON with{" "}
                    <code className="text-sky-300 text-sm">
                      success: boolean
                    </code>
                    . On success, payload is in{" "}
                    <code className="text-sky-300 text-sm">data</code>; on
                    failure, <code className="text-sky-300 text-sm">error</code>{" "}
                    contains a human-readable message.
                  </span>
                </li>
                <li className="flex gap-2">
                  <ChevronRight className="w-4 h-4 text-ocean-400 shrink-0 mt-1" />
                  <span>
                    Dates use ISO 8601 calendar dates:{" "}
                    <code className="text-sky-300 text-sm">YYYY-MM-DD</code>.
                  </span>
                </li>
                <li className="flex gap-2">
                  <ChevronRight className="w-4 h-4 text-ocean-400 shrink-0 mt-1" />
                  <span>
                    Boat and slip dimensions are in{" "}
                    <strong className="text-white">meters</strong>.
                  </span>
                </li>
                <li className="flex gap-2">
                  <ChevronRight className="w-4 h-4 text-ocean-400 shrink-0 mt-1" />
                  <span>
                    Use{" "}
                    <code className="text-sky-300 text-sm">
                      Accept: application/json
                    </code>{" "}
                    on every request.
                  </span>
                </li>
              </ul>
              <h3 className="text-lg font-semibold text-white mt-8 mb-3">
                Success envelope
              </h3>
              <CodeBlock
                code={`{
  "success": true,
  "data": { ... }
}`}
              />
            </section>

            {/* Endpoints */}
            <section id="endpoints" className="scroll-mt-28">
              <h2 className="text-2xl font-bold text-white mb-6">Endpoints</h2>
              <div className="space-y-6">
                {PARTNER_ENDPOINTS.map((ep) => (
                  <article
                    key={ep.path}
                    className="rounded-2xl border border-white/10 bg-navy-900/30 overflow-hidden"
                  >
                    <div className="p-5 border-b border-white/10 flex flex-wrap items-center gap-3">
                      <MethodBadge method={ep.method} />
                      <code className="text-sky-300 font-mono text-sm break-all">
                        {baseUrl}
                        {ep.path}
                      </code>
                      <Badge
                        variant="outline"
                        className={cn(
                          "ml-auto border-white/20",
                          ep.auth === "partner"
                            ? "text-ocean-300"
                            : "text-navy-300",
                        )}
                      >
                        {ep.auth === "partner" ? "Partner token" : "No auth"}
                      </Badge>
                    </div>
                    <div className="p-5 space-y-4">
                      <h3 className="text-lg font-semibold text-white">
                        {ep.title}
                      </h3>
                      <p className="text-navy-300 text-sm leading-relaxed">
                        {ep.description}
                      </p>
                      {ep.pathParams && ep.pathParams.length > 0 && (
                        <div>
                          <p className="text-xs font-semibold text-navy-400 uppercase mb-2">
                            Path parameters
                          </p>
                          <ul className="text-sm space-y-1">
                            {ep.pathParams.map((p) => (
                              <li key={p.name} className="text-navy-200">
                                <code className="text-sky-300">{p.name}</code> —{" "}
                                {p.description}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {ep.query && ep.query.length > 0 && (
                        <div>
                          <p className="text-xs font-semibold text-navy-400 uppercase mb-2">
                            Query parameters
                          </p>
                          <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                              <thead>
                                <tr className="text-left text-navy-400 border-b border-white/10">
                                  <th className="py-2 pr-4 font-medium">
                                    Name
                                  </th>
                                  <th className="py-2 pr-4 font-medium">
                                    Required
                                  </th>
                                  <th className="py-2 font-medium">
                                    Description
                                  </th>
                                </tr>
                              </thead>
                              <tbody>
                                {ep.query.map((q) => (
                                  <tr
                                    key={q.name}
                                    className="border-b border-white/5 text-navy-200"
                                  >
                                    <td className="py-2 pr-4 font-mono text-sky-300/90">
                                      {q.name}
                                    </td>
                                    <td className="py-2 pr-4">
                                      {q.required ? "Yes" : "No"}
                                    </td>
                                    <td className="py-2 text-navy-300">
                                      {q.description}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                      {ep.responseNote && (
                        <p className="text-xs text-navy-400">
                          Response:{" "}
                          <span className="text-navy-300">
                            {ep.responseNote}
                          </span>
                        </p>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>

            {/* Examples */}
            <section id="examples" className="scroll-mt-28">
              <h2 className="text-2xl font-bold text-white mb-6">Examples</h2>
              <div className="space-y-8">
                <div>
                  <h3 className="text-lg font-semibold text-white mb-3">
                    cURL — availability
                  </h3>
                  <CodeBlock label="bash" code={curlAvailability} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-white mb-3">
                    JavaScript — marina search
                  </h3>
                  <CodeBlock label="javascript" code={fetchSearch} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-white mb-3">
                    Sample availability response
                  </h3>
                  <CodeBlock
                    code={`{
  "success": true,
  "data": {
    "bookedDates": [
      { "checkIn": "2026-06-10", "checkOut": "2026-06-15" }
    ],
    "blockedDates": [
      {
        "date": "2026-07-04",
        "reason": "Holiday hold",
        "slipId": 12,
        "slipNumber": "A-12",
        "isAllDay": 1
      }
    ],
    "availableSlips": [
      {
        "id": 44,
        "slipNumber": "B-07",
        "length": 15.5,
        "width": 5.2,
        "depth": 2.1,
        "pricePerDay": 185
      }
    ]
  }
}`}
                  />
                </div>
              </div>
            </section>

            {/* Errors */}
            <section id="errors" className="scroll-mt-28">
              <h2 className="text-2xl font-bold text-white mb-4">
                Errors &amp; Rate Limits
              </h2>
              <div className="overflow-x-auto rounded-xl border border-white/10 mb-8">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-navy-900/80 text-navy-300 text-left">
                      <th className="px-4 py-3 font-medium">HTTP</th>
                      <th className="px-4 py-3 font-medium">Meaning</th>
                    </tr>
                  </thead>
                  <tbody className="text-navy-200">
                    {[
                      ["200", "Success"],
                      ["400", "Invalid or missing parameters"],
                      ["401", "Missing, invalid, or revoked API token"],
                      ["403", "Token valid but not authorized for this marina"],
                      ["404", "Resource not found"],
                      ["429", "Rate limit exceeded — back off and retry"],
                      ["500", "Server error — retry with exponential backoff"],
                    ].map(([code, meaning]) => (
                      <tr key={code} className="border-t border-white/10">
                        <td className="px-4 py-3 font-mono text-sky-300">
                          {code}
                        </td>
                        <td className="px-4 py-3">{meaning}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-navy-300 text-sm leading-relaxed">
                Production tokens are limited to{" "}
                <strong className="text-white">120 requests per minute</strong>{" "}
                per token by default. Sandbox tokens allow{" "}
                <strong className="text-white">30 requests per minute</strong>.
                Contact integrations if you need higher throughput for bulk sync
                jobs.
              </p>
            </section>

            {/* CTA */}
            <div className="rounded-2xl border border-white/10 bg-navy-900/50 p-8 text-center">
              <h2 className="text-xl font-bold text-white mb-2">
                Ready to integrate?
              </h2>
              <p className="text-navy-300 mb-6 max-w-lg mx-auto">
                Email us to receive your sandbox token and marina ID mapping.
                Our team helps marinas and CRM vendors go live on DockNow
                availability.
              </p>
              <Button
                asChild
                size="lg"
                className="bg-ocean-500 hover:bg-ocean-400"
              >
                <a href={mailtoRequest}>
                  <Mail className="w-4 h-4 mr-2" />
                  Request API Token
                </a>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default ApiDevelopers;
