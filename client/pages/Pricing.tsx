import { useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import Layout from "@/components/Layout";
import MetaHelmet from "@/components/MetaHelmet";
import { useGuestLocale } from "@/i18n/useGuestLocale";
import { Button } from "@/components/ui/button";
import {
  Anchor,
  BarChart3,
  Check,
  CheckCircle2,
  DollarSign,
  HelpCircle,
  MessageSquare,
  Percent,
  Shield,
  Star,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0 },
};

const stagger = {
  visible: { transition: { staggerChildren: 0.1 } },
};

const GUEST_FEATURE_KEYS = [
  "noFees",
  "transparentFee",
  "securePayments",
  "instantConfirmation",
  "freeCancellation",
  "support",
] as const;

const MARINA_TIERS = [
  {
    id: "starter",
    highlight: false,
    featureKeys: ["slips", "calendar", "messaging", "fee", "support"],
    ctaLink: "/become-a-member",
  },
  {
    id: "professional",
    highlight: true,
    featureKeys: [
      "slips",
      "calendar",
      "precheckin",
      "identity",
      "fee",
      "analytics",
      "support",
    ],
    ctaLink: "mailto:sales@docknow.app",
  },
  {
    id: "enterprise",
    highlight: false,
    featureKeys: [
      "everything",
      "dashboard",
      "manager",
      "api",
      "branding",
      "discounts",
      "sla",
    ],
    ctaLink: "mailto:sales@docknow.app",
  },
] as const;

const FAQ_KEYS = [
  "money",
  "payouts",
  "hidden",
  "cancelListing",
  "guestCancels",
] as const;

const EXAMPLE_NIGHTS = 3;
const EXAMPLE_RATE = 85;

export default function Pricing() {
  const [activeTab, setActiveTab] = useState<"guests" | "marinas">("guests");
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const { t, appLocale } = useGuestLocale();
  const k = (key: string) => t(`site.pricingPage.${key}`);
  const money = (value: number, fractionDigits = 0) =>
    new Intl.NumberFormat(appLocale, {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    }).format(value);

  return (
    <Layout>
      <MetaHelmet
        title={k("metaTitle")}
        description={k("metaDescription")}
      />

      {/* Hero */}
      <section className="relative pt-32 pb-20 bg-navy-950 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-navy-950 via-navy-900 to-sky-950" />
        <div className="absolute top-20 right-[15%] w-96 h-96 rounded-full bg-sky-500/5 blur-3xl" />

        <motion.div
          initial="hidden"
          animate="visible"
          variants={stagger}
          className="relative z-10 max-w-4xl mx-auto px-6 text-center"
        >
          <motion.div variants={fadeUp}>
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-sky-500/10 border border-sky-500/20 text-sky-400 text-sm font-medium mb-6">
              <DollarSign className="w-4 h-4" />
              {k("badge")}
            </span>
          </motion.div>
          <motion.h1
            variants={fadeUp}
            className="text-5xl md:text-6xl font-bold text-white mb-6"
          >
            {k("heroTitle")}{" "}
            <span className="text-sky-400">{k("heroTitleAccent")}</span>
          </motion.h1>
          <motion.p
            variants={fadeUp}
            className="text-xl text-slate-400 max-w-2xl mx-auto"
          >
            {k("heroSubtitle")}
          </motion.p>

          {/* Tab switcher */}
          <motion.div
            variants={fadeUp}
            className="mt-10 inline-flex rounded-xl bg-slate-900/80 border border-slate-700 p-1"
          >
            <button
              onClick={() => setActiveTab("guests")}
              className={`px-6 py-3 rounded-lg text-sm font-semibold transition-all duration-200 ${
                activeTab === "guests"
                  ? "bg-sky-500 text-white shadow-lg shadow-sky-500/20"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {k("tabGuests")}
            </button>
            <button
              onClick={() => setActiveTab("marinas")}
              className={`px-6 py-3 rounded-lg text-sm font-semibold transition-all duration-200 ${
                activeTab === "marinas"
                  ? "bg-sky-500 text-white shadow-lg shadow-sky-500/20"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {k("tabMarinas")}
            </button>
          </motion.div>
        </motion.div>
      </section>

      {/* Guest Pricing */}
      {activeTab === "guests" && (
        <motion.section
          key="guests"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="py-20 bg-slate-900"
        >
          <div className="max-w-5xl mx-auto px-6">
            <div className="grid md:grid-cols-2 gap-12 items-center mb-20">
              {/* Left: pricing explainer */}
              <div>
                <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
                  {k("guestTitle")}
                </h2>
                <p className="text-slate-400 leading-relaxed mb-8">
                  {k("guestBody")}
                </p>

                <div className="space-y-4">
                  <div className="flex items-start gap-4 p-5 rounded-xl bg-slate-800 border border-slate-700">
                    <div className="w-10 h-10 rounded-lg bg-sky-500/10 flex items-center justify-center flex-shrink-0">
                      <Percent className="w-5 h-5 text-sky-400" />
                    </div>
                    <div>
                      <div className="font-semibold text-white mb-1">
                        {k("serviceFeeTitle")}
                      </div>
                      <div className="text-slate-400 text-sm">
                        {k("serviceFeeBody")}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-4 p-5 rounded-xl bg-slate-800 border border-slate-700">
                    <div className="w-10 h-10 rounded-lg bg-sky-500/10 flex items-center justify-center flex-shrink-0">
                      <Shield className="w-5 h-5 text-sky-400" />
                    </div>
                    <div>
                      <div className="font-semibold text-white mb-1">
                        {k("secureCheckoutTitle")}
                      </div>
                      <div className="text-slate-400 text-sm">
                        {k("secureCheckoutBody")}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: features list */}
              <div className="p-8 rounded-2xl bg-gradient-to-br from-sky-600/10 to-sky-900/20 border border-sky-500/20">
                <div className="flex items-center gap-3 mb-6">
                  <Anchor className="w-7 h-7 text-sky-400" />
                  <h3 className="text-xl font-bold text-white">
                    {k("guestAccount")}
                  </h3>
                  <span className="ml-auto text-2xl font-black text-sky-400">
                    {k("free")}
                  </span>
                </div>
                <ul className="space-y-3">
                  {GUEST_FEATURE_KEYS.map((featureKey) => (
                    <li
                      key={featureKey}
                      className="flex items-center gap-3 text-slate-300"
                    >
                      <Check className="w-4 h-4 text-sky-400 flex-shrink-0" />
                      <span className="text-sm">
                        {k(`guestFeatures.${featureKey}`)}
                      </span>
                    </li>
                  ))}
                </ul>
                <Button
                  asChild
                  className="w-full mt-8 bg-sky-500 hover:bg-sky-400 text-white font-semibold rounded-xl"
                >
                  <Link to="/discover">{k("browseSlips")}</Link>
                </Button>
              </div>
            </div>

            {/* Price example */}
            <div className="p-8 rounded-2xl bg-slate-800/50 border border-slate-700 max-w-lg mx-auto text-center">
              <h3 className="text-lg font-semibold text-white mb-2">
                {k("exampleTitle")}
              </h3>
              <p className="text-slate-400 text-sm mb-6">
                {t("site.pricingPage.exampleSubtitle", {
                  nights: EXAMPLE_NIGHTS,
                  rate: money(EXAMPLE_RATE),
                })}
              </p>
              <div className="space-y-3 text-left">
                <div className="flex justify-between text-slate-300">
                  <span>
                    {t("site.pricingPage.exampleLine", {
                      nights: EXAMPLE_NIGHTS,
                      rate: money(EXAMPLE_RATE),
                    })}
                  </span>
                  <span className="font-medium">
                    {money(EXAMPLE_NIGHTS * EXAMPLE_RATE, 2)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>{k("exampleServiceFee")}</span>
                  <span className="font-medium text-sky-400">
                    {k("exampleShownAtCheckout")}
                  </span>
                </div>
                <div className="border-t border-slate-700 pt-3 flex justify-between text-white font-bold text-lg">
                  <span>{k("exampleYouSee")}</span>
                  <span>{k("exampleFullTotal")}</span>
                </div>
              </div>
            </div>
          </div>
        </motion.section>
      )}

      {/* Marina Pricing */}
      {activeTab === "marinas" && (
        <motion.section
          key="marinas"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="py-20 bg-slate-900"
        >
          <div className="max-w-6xl mx-auto px-6">
            <div className="text-center mb-14">
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
                {k("marinaTitle")}
              </h2>
              <p className="text-slate-400 max-w-xl mx-auto">
                {k("marinaSubtitle")}
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6 mb-16">
              {MARINA_TIERS.map((tier) => (
                <motion.div
                  key={tier.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`relative p-8 rounded-2xl border transition-all ${
                    tier.highlight
                      ? "bg-sky-600/10 border-sky-500/40 shadow-lg shadow-sky-500/10"
                      : "bg-slate-800/50 border-slate-700/50"
                  }`}
                >
                  {tier.highlight && (
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                      <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-sky-500 text-white text-xs font-bold shadow-lg">
                        <Star className="w-3 h-3 fill-white" />
                        {k("mostPopular")}
                      </span>
                    </div>
                  )}

                  <div className="mb-6">
                    <h3 className="text-xl font-bold text-white mb-1">
                      {k(`tiers.${tier.id}.name`)}
                    </h3>
                    <p className="text-slate-400 text-sm mb-4">
                      {k(`tiers.${tier.id}.tagline`)}
                    </p>
                    <div className="flex items-baseline gap-1">
                      <span className="text-4xl font-black text-white">
                        {k(`tiers.${tier.id}.price`)}
                      </span>
                      <span className="text-slate-400 text-sm">
                        {k(`tiers.${tier.id}.period`)}
                      </span>
                    </div>
                  </div>

                  <ul className="space-y-3 mb-8">
                    {tier.featureKeys.map((featureKey) => (
                      <li
                        key={featureKey}
                        className="flex items-center gap-3 text-slate-300"
                      >
                        <CheckCircle2 className="w-4 h-4 text-sky-400 flex-shrink-0" />
                        <span className="text-sm">
                          {k(`tiers.${tier.id}.features.${featureKey}`)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <Button
                    asChild
                    className={`w-full rounded-xl font-semibold ${
                      tier.highlight
                        ? "bg-sky-500 hover:bg-sky-400 text-white"
                        : "bg-slate-700 hover:bg-slate-600 text-white"
                    }`}
                  >
                    <Link to={tier.ctaLink}>{k(`tiers.${tier.id}.cta`)}</Link>
                  </Button>
                </motion.div>
              ))}
            </div>

            {/* Call to action */}
            <div className="text-center p-10 rounded-2xl bg-gradient-to-br from-sky-600/10 to-sky-900/20 border border-sky-500/20">
              <TrendingUp className="w-10 h-10 text-sky-400 mx-auto mb-4" />
              <h3 className="text-2xl font-bold text-white mb-3">
                {k("enterpriseTitle")}
              </h3>
              <p className="text-slate-400 mb-6 max-w-lg mx-auto">
                {k("enterpriseBody")}
              </p>
              <Button
                asChild
                className="bg-sky-500 hover:bg-sky-400 text-white font-semibold px-8 rounded-xl"
              >
                <a href="mailto:sales@docknow.app">
                  <MessageSquare className="w-4 h-4 mr-2" />
                  {k("contactSales")}
                </a>
              </Button>
            </div>
          </div>
        </motion.section>
      )}

      {/* FAQ */}
      <section className="py-20 bg-navy-950">
        <div className="max-w-3xl mx-auto px-6">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={stagger}
            className="text-center mb-12"
          >
            <motion.div variants={fadeUp}>
              <HelpCircle className="w-10 h-10 text-sky-400 mx-auto mb-4" />
            </motion.div>
            <motion.h2
              variants={fadeUp}
              className="text-3xl font-bold text-white mb-4"
            >
              {k("faqTitle")}
            </motion.h2>
          </motion.div>

          <div className="space-y-3">
            {FAQ_KEYS.map((faqKey, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                className="rounded-xl bg-slate-900/50 border border-slate-800 overflow-hidden"
              >
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full text-left px-6 py-5 flex items-center justify-between gap-4 hover:bg-slate-800/50 transition-colors"
                >
                  <span className="font-semibold text-white text-sm">
                    {k(`faqs.${faqKey}.q`)}
                  </span>
                  <span
                    className={`text-sky-400 text-xl font-light transition-transform duration-200 ${openFaq === i ? "rotate-45" : ""}`}
                  >
                    +
                  </span>
                </button>
                {openFaq === i && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="px-6 pb-5"
                  >
                    <p className="text-slate-400 text-sm leading-relaxed">
                      {k(`faqs.${faqKey}.a`)}
                    </p>
                  </motion.div>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </Layout>
  );
}
