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
import { useGuestLocale } from "@/i18n/useGuestLocale";
import type { TFunction } from "i18next";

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
  { id: "overview", labelKey: "site.developers.sections.overview" },
  { id: "authentication", labelKey: "site.developers.sections.authentication" },
  { id: "environments", labelKey: "site.developers.sections.environments" },
  { id: "request-access", labelKey: "site.developers.sections.requestAccess" },
  { id: "conventions", labelKey: "site.developers.sections.conventions" },
  { id: "endpoints", labelKey: "site.developers.sections.endpoints" },
  { id: "examples", labelKey: "site.developers.sections.examples" },
  { id: "errors", labelKey: "site.developers.sections.errors" },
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

const buildPartnerEndpoints = (t: TFunction): EndpointDoc[] => [
  {
    method: "GET",
    path: "/marinas/search",
    title: t("site.developers.endpointDocs.search.title"),
    description: t("site.developers.endpointDocs.search.description"),
    auth: "partner",
    query: [
      { name: "city", description: t("site.developers.params.city") },
      { name: "state", description: t("site.developers.params.state") },
      { name: "checkIn", description: t("site.developers.params.checkIn") },
      { name: "checkOut", description: t("site.developers.params.checkOut") },
      {
        name: "searchTerm",
        description: t("site.developers.params.searchTerm"),
      },
      { name: "minPrice", description: t("site.developers.params.minPrice") },
      { name: "maxPrice", description: t("site.developers.params.maxPrice") },
      {
        name: "businessTypeId",
        description: t("site.developers.params.businessTypeId"),
      },
      { name: "limit", description: t("site.developers.params.limit") },
      { name: "offset", description: t("site.developers.params.offset") },
    ],
    responseNote: t("site.developers.returns", {
      shape: "{ marinas[], pagination: { total, limit, offset } }",
      interpolation: { escapeValue: false },
    }),
  },
  {
    method: "GET",
    path: "/marinas/filters",
    title: t("site.developers.endpointDocs.filters.title"),
    description: t("site.developers.endpointDocs.filters.description"),
    auth: "partner",
  },
  {
    method: "GET",
    path: "/marinas/{slug}",
    title: t("site.developers.endpointDocs.details.title"),
    description: t("site.developers.endpointDocs.details.description"),
    auth: "partner",
    pathParams: [
      {
        name: "slug",
        description: t("site.developers.params.slug"),
      },
    ],
  },
  {
    method: "GET",
    path: "/marinas/availability",
    title: t("site.developers.endpointDocs.availability.title"),
    description: t("site.developers.endpointDocs.availability.description"),
    auth: "partner",
    query: [
      {
        name: "marinaId",
        required: true,
        description: t("site.developers.params.marinaId"),
      },
      { name: "checkIn", description: t("site.developers.params.checkIn") },
      { name: "checkOut", description: t("site.developers.params.checkOut") },
    ],
    responseNote: t("site.developers.returns", {
      shape: "{ bookedDates[], blockedDates[], availableSlips[] }",
      interpolation: { escapeValue: false },
    }),
  },
  {
    method: "GET",
    path: "/slips/available",
    title: t("site.developers.endpointDocs.slips.title"),
    description: t("site.developers.endpointDocs.slips.description"),
    auth: "partner",
    query: [
      {
        name: "marinaId",
        required: true,
        description: t("site.developers.params.marinaId"),
      },
      {
        name: "checkIn",
        required: true,
        description: t("site.developers.params.checkIn"),
      },
      {
        name: "checkOut",
        required: true,
        description: t("site.developers.params.checkOut"),
      },
      {
        name: "boatLength",
        description: t("site.developers.params.boatLength"),
      },
      { name: "boatWidth", description: t("site.developers.params.boatWidth") },
      { name: "boatDraft", description: t("site.developers.params.boatDraft") },
    ],
    responseNote: t("site.developers.returns", {
      shape: "{ slips[], availableCount }",
      interpolation: { escapeValue: false },
    }),
  },
  {
    method: "GET",
    path: "/marinas/popular-destinations",
    title: t("site.developers.endpointDocs.popular.title"),
    description: t("site.developers.endpointDocs.popular.description"),
    auth: "public",
    query: [
      { name: "limit", description: t("site.developers.params.popularLimit") },
    ],
  },
  {
    method: "GET",
    path: "/health",
    title: t("site.developers.endpointDocs.health.title"),
    description: t("site.developers.endpointDocs.health.description"),
    auth: "public",
  },
];

function CodeBlock({ code, label }: { code: string; label?: string }) {
  const { t } = useGuestLocale();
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
            aria-label={t("site.developers.copyCode")}
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                {t("site.developers.copied")}
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                {t("site.developers.copy")}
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
          aria-label={t("site.developers.copyCode")}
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
  const { t } = useGuestLocale();
  const partnerEndpoints = useMemo(() => buildPartnerEndpoints(t), [t]);
  const [activeSection, setActiveSection] = useState<SectionId>("overview");
  const [env, setEnv] = useState<Env>("sandbox");

  const baseUrl = env === "sandbox" ? SANDBOX_BASE : PROD_BASE;
  const tokenPrefix = env === "sandbox" ? "dn_test_" : "dn_live_";

  const mailtoRequest = useMemo(() => {
    const subject = encodeURIComponent(t("site.developers.mailSubject"));
    const body = encodeURIComponent(t("site.developers.mailBody"));
    return `mailto:${API_CONTACT_EMAIL}?subject=${subject}&body=${body}`;
  }, [t]);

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
        title={t("site.developers.metaTitle")}
        description={t("site.developers.metaDescription")}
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
            {t("site.developers.heroTitle")}
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-navy-200 text-lg max-w-2xl mx-auto mb-8"
          >
            {t("site.developers.heroSubtitle")}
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
                {t("site.developers.requestToken")}
              </a>
            </Button>
            <Button
              type="button"
              size="lg"
              variant="outline"
              className="border-white/20 hover:bg-white/10 rounded-xl"
              onClick={() => scrollTo("endpoints")}
            >
              {t("site.developers.browseEndpoints")}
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
                {t("site.developers.onThisPage")}
              </p>
              {SECTIONS.map(({ id, labelKey }) => (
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
                  {t(labelKey)}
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
                {t("site.developers.sections.overview")}
              </h2>
              <div className="space-y-4 text-navy-200 leading-relaxed">
                <p>{t("site.developers.overviewP1")}</p>
                <p>{t("site.developers.overviewP2")}</p>
              </div>
              <div className="grid sm:grid-cols-3 gap-4 mt-8">
                {[
                  {
                    icon: KeyRound,
                    title: t("site.developers.features.tokenTitle"),
                    text: t("site.developers.features.tokenText"),
                  },
                  {
                    icon: Server,
                    title: t("site.developers.features.restTitle"),
                    text: t("site.developers.features.restText"),
                  },
                  {
                    icon: Shield,
                    title: t("site.developers.features.sandboxTitle"),
                    text: t("site.developers.features.sandboxText"),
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
                {t("site.developers.sections.authentication")}
              </h2>
              <div className="space-y-4 text-navy-200 leading-relaxed">
                <p>
                  {t("site.developers.authIntroBefore")}{" "}
                  <code className="text-sky-300 bg-navy-900 px-1.5 py-0.5 rounded text-sm">
                    Authorization
                  </code>{" "}
                  {t("site.developers.authIntroAfter")}
                </p>
              </div>
              <CodeBlock
                label={t("site.developers.headerLabel")}
                code={`Authorization: Bearer ${tokenPrefix}<your_token>`}
              />
              <p className="text-navy-300 text-sm mt-4">
                {t("site.developers.authNote")}
              </p>
              <div className="mt-6 p-4 rounded-xl border border-amber-500/30 bg-amber-500/5">
                <p className="text-sm text-amber-200/90">
                  <strong className="text-amber-300">
                    {t("site.developers.bookingCreation")}
                  </strong>{" "}
                  {t("site.developers.bookingCreationNote")}
                </p>
              </div>
            </section>

            {/* Environments */}
            <section id="environments" className="scroll-mt-28">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <Zap className="w-6 h-6 text-ocean-400" />
                {t("site.developers.sections.environments")}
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
                    {t(`site.developers.env.${e}`)}
                  </button>
                ))}
              </div>
              <div className="rounded-2xl border border-white/10 bg-navy-900/40 p-6 space-y-4">
                <div>
                  <p className="text-xs text-navy-400 uppercase tracking-wide mb-1">
                    {t("site.developers.baseUrl")}
                  </p>
                  <p className="font-mono text-sky-300 text-lg">{baseUrl}</p>
                </div>
                <div>
                  <p className="text-xs text-navy-400 uppercase tracking-wide mb-1">
                    {t("site.developers.tokenPrefix")}
                  </p>
                  <p className="font-mono text-sky-300">{tokenPrefix}…</p>
                </div>
                <p className="text-sm text-navy-300">
                  {env === "sandbox"
                    ? t("site.developers.sandboxNote")
                    : t("site.developers.productionNote")}
                </p>
              </div>
              <p className="text-sm text-navy-400 mt-4">
                {t("site.developers.localDevBefore")}{" "}
                <code className="text-navy-300">{apiBaseUrl}</code>{" "}
                {t("site.developers.localDevAfter")}
              </p>
            </section>

            {/* Request access */}
            <section id="request-access" className="scroll-mt-28">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <Mail className="w-6 h-6 text-ocean-400" />
                {t("site.developers.sections.requestAccess")}
              </h2>
              <div className="rounded-2xl border border-ocean-500/30 bg-gradient-to-br from-ocean-500/10 to-transparent p-6 md:p-8">
                <ol className="space-y-6">
                  {[
                    {
                      step: "1",
                      title: t("site.developers.steps.s1Title"),
                      body: t("site.developers.steps.s1Body", {
                        email: API_CONTACT_EMAIL,
                      }),
                    },
                    {
                      step: "2",
                      title: t("site.developers.steps.s2Title"),
                      body: t("site.developers.steps.s2Body"),
                    },
                    {
                      step: "3",
                      title: t("site.developers.steps.s3Title"),
                      body: t("site.developers.steps.s3Body"),
                    },
                    {
                      step: "4",
                      title: t("site.developers.steps.s4Title"),
                      body: t("site.developers.steps.s4Body"),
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
                    {t("site.developers.emailButton", {
                      email: API_CONTACT_EMAIL,
                    })}
                  </a>
                </Button>
              </div>
            </section>

            {/* Conventions */}
            <section id="conventions" className="scroll-mt-28">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <BookOpen className="w-6 h-6 text-ocean-400" />
                {t("site.developers.sections.conventions")}
              </h2>
              <ul className="space-y-3 text-navy-200">
                <li className="flex gap-2">
                  <ChevronRight className="w-4 h-4 text-ocean-400 shrink-0 mt-1" />
                  <span>
                    {t("site.developers.conv.jsonBefore")}{" "}
                    <code className="text-sky-300 text-sm">
                      success: boolean
                    </code>
                    {t("site.developers.conv.jsonMiddle1")}{" "}
                    <code className="text-sky-300 text-sm">data</code>
                    {t("site.developers.conv.jsonMiddle2")}{" "}
                    <code className="text-sky-300 text-sm">error</code>{" "}
                    {t("site.developers.conv.jsonAfter")}
                  </span>
                </li>
                <li className="flex gap-2">
                  <ChevronRight className="w-4 h-4 text-ocean-400 shrink-0 mt-1" />
                  <span>
                    {t("site.developers.conv.dates")}{" "}
                    <code className="text-sky-300 text-sm">YYYY-MM-DD</code>.
                  </span>
                </li>
                <li className="flex gap-2">
                  <ChevronRight className="w-4 h-4 text-ocean-400 shrink-0 mt-1" />
                  <span>
                    {t("site.developers.conv.dimensionsBefore")}{" "}
                    <strong className="text-white">
                      {t("site.developers.conv.meters")}
                    </strong>
                    .
                  </span>
                </li>
                <li className="flex gap-2">
                  <ChevronRight className="w-4 h-4 text-ocean-400 shrink-0 mt-1" />
                  <span>
                    {t("site.developers.conv.acceptBefore")}{" "}
                    <code className="text-sky-300 text-sm">
                      Accept: application/json
                    </code>{" "}
                    {t("site.developers.conv.acceptAfter")}
                  </span>
                </li>
              </ul>
              <h3 className="text-lg font-semibold text-white mt-8 mb-3">
                {t("site.developers.successEnvelope")}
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
              <h2 className="text-2xl font-bold text-white mb-6">
                {t("site.developers.sections.endpoints")}
              </h2>
              <div className="space-y-6">
                {partnerEndpoints.map((ep) => (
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
                        {ep.auth === "partner"
                          ? t("site.developers.partnerToken")
                          : t("site.developers.noAuth")}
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
                            {t("site.developers.pathParameters")}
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
                            {t("site.developers.queryParameters")}
                          </p>
                          <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                              <thead>
                                <tr className="text-left text-navy-400 border-b border-white/10">
                                  <th className="py-2 pr-4 font-medium">
                                    {t("site.developers.colName")}
                                  </th>
                                  <th className="py-2 pr-4 font-medium">
                                    {t("site.developers.colRequired")}
                                  </th>
                                  <th className="py-2 font-medium">
                                    {t("site.developers.colDescription")}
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
                                      {q.required
                                        ? t("site.developers.yes")
                                        : t("site.developers.no")}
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
                          {t("site.developers.response")}{" "}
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
              <h2 className="text-2xl font-bold text-white mb-6">
                {t("site.developers.sections.examples")}
              </h2>
              <div className="space-y-8">
                <div>
                  <h3 className="text-lg font-semibold text-white mb-3">
                    {t("site.developers.exampleCurl")}
                  </h3>
                  <CodeBlock label="bash" code={curlAvailability} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-white mb-3">
                    {t("site.developers.exampleJs")}
                  </h3>
                  <CodeBlock label="javascript" code={fetchSearch} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-white mb-3">
                    {t("site.developers.exampleResponse")}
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
                {t("site.developers.errorsTitle")}
              </h2>
              <div className="overflow-x-auto rounded-xl border border-white/10 mb-8">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-navy-900/80 text-navy-300 text-left">
                      <th className="px-4 py-3 font-medium">HTTP</th>
                      <th className="px-4 py-3 font-medium">
                        {t("site.developers.colMeaning")}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="text-navy-200">
                    {[
                      ["200", t("site.developers.httpCodes.c200")],
                      ["400", t("site.developers.httpCodes.c400")],
                      ["401", t("site.developers.httpCodes.c401")],
                      ["403", t("site.developers.httpCodes.c403")],
                      ["404", t("site.developers.httpCodes.c404")],
                      ["429", t("site.developers.httpCodes.c429")],
                      ["500", t("site.developers.httpCodes.c500")],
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
                {t("site.developers.rateBefore")}{" "}
                <strong className="text-white">
                  {t("site.developers.rateProd")}
                </strong>{" "}
                {t("site.developers.rateMiddle")}{" "}
                <strong className="text-white">
                  {t("site.developers.rateSandbox")}
                </strong>
                {t("site.developers.rateAfter")}
              </p>
            </section>

            {/* CTA */}
            <div className="rounded-2xl border border-white/10 bg-navy-900/50 p-8 text-center">
              <h2 className="text-xl font-bold text-white mb-2">
                {t("site.developers.ctaTitle")}
              </h2>
              <p className="text-navy-300 mb-6 max-w-lg mx-auto">
                {t("site.developers.ctaBody")}
              </p>
              <Button
                asChild
                size="lg"
                className="bg-ocean-500 hover:bg-ocean-400"
              >
                <a href={mailtoRequest}>
                  <Mail className="w-4 h-4 mr-2" />
                  {t("site.developers.requestToken")}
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
