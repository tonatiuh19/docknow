import { useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import Layout from "@/components/Layout";
import MetaHelmet from "@/components/MetaHelmet";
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

const GUEST_FEATURES = [
  "No subscription or account fees",
  "Transparent service fee shown at checkout",
  "Secure Stripe payments — no card stored without consent",
  "Instant booking confirmation & email receipt",
  "Free cancellation within booking policy window",
  "24/7 customer support",
];

const MARINA_TIERS = [
  {
    name: "Starter",
    tagline: "For smaller venues just getting started",
    price: "Free",
    period: "to list",
    highlight: false,
    features: [
      "List up to 10 slips",
      "Basic booking calendar",
      "Standard guest messaging",
      "5% transaction fee per booking",
      "Email support",
    ],
    cta: "Get Started Free",
    ctaLink: "/become-a-member",
  },
  {
    name: "Professional",
    tagline: "For marinas ready to scale",
    price: "Contact Us",
    period: "for pricing",
    highlight: true,
    features: [
      "Unlimited slip listings",
      "Advanced calendar & price rules",
      "Pre-check-in custom flows",
      "Guest Identity Verification",
      "Reduced transaction fee",
      "Analytics & revenue reports",
      "Priority support",
    ],
    cta: "Talk to Sales",
    ctaLink: "mailto:sales@docknow.app",
  },
  {
    name: "Enterprise",
    tagline: "For large multi-marina operators",
    price: "Custom",
    period: "negotiated",
    highlight: false,
    features: [
      "Everything in Professional",
      "Multi-marina dashboard",
      "Dedicated account manager",
      "API access & integrations",
      "Custom branding options",
      "Volume-based fee discounts",
      "SLA-backed uptime guarantee",
    ],
    cta: "Contact Sales",
    ctaLink: "mailto:sales@docknow.app",
  },
];

const FAQS = [
  {
    question: "How does DockNow make money?",
    answer:
      "DockNow charges a small service fee to guests at checkout, plus a per-transaction fee to marina operators. There are no monthly subscription fees on the Starter plan.",
  },
  {
    question: "When do marinas receive their payouts?",
    answer:
      "Payments are processed via Stripe. Funds are released to the marina after the guest checks in, typically within 2–5 business days depending on your bank.",
  },
  {
    question: "Are there any hidden fees for guests?",
    answer:
      "Never. The full price — including the service fee — is shown clearly before you confirm a booking. No surprises at checkout.",
  },
  {
    question: "Can I cancel my listing at any time?",
    answer:
      "Yes. Marina operators can deactivate their listings at any time from the host dashboard. There are no long-term contracts on the Starter plan.",
  },
  {
    question: "What happens if a guest cancels?",
    answer:
      "Refund policies are set per marina. DockNow processes the refund automatically in accordance with the marina's stated policy at the time of booking.",
  },
];

export default function Pricing() {
  const [activeTab, setActiveTab] = useState<"guests" | "marinas">("guests");
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  return (
    <Layout>
      <MetaHelmet
        title="Pricing — DockNow"
        description="Transparent pricing for boaters and marina operators. See exactly what you pay — no surprises."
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
              Simple, Transparent Pricing
            </span>
          </motion.div>
          <motion.h1
            variants={fadeUp}
            className="text-5xl md:text-6xl font-bold text-white mb-6"
          >
            No Surprises. <span className="text-sky-400">Ever.</span>
          </motion.h1>
          <motion.p
            variants={fadeUp}
            className="text-xl text-slate-400 max-w-2xl mx-auto"
          >
            Whether you're booking a slip or listing a marina, our pricing is
            straightforward, fair, and shown upfront — every time.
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
              For Boaters & Guests
            </button>
            <button
              onClick={() => setActiveTab("marinas")}
              className={`px-6 py-3 rounded-lg text-sm font-semibold transition-all duration-200 ${
                activeTab === "marinas"
                  ? "bg-sky-500 text-white shadow-lg shadow-sky-500/20"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              For Marinas & Ports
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
                  No Subscription Needed
                </h2>
                <p className="text-slate-400 leading-relaxed mb-8">
                  Creating a DockNow account is completely free. You only pay
                  when you book — and the total price, including a small service
                  fee, is shown transparently before you confirm.
                </p>

                <div className="space-y-4">
                  <div className="flex items-start gap-4 p-5 rounded-xl bg-slate-800 border border-slate-700">
                    <div className="w-10 h-10 rounded-lg bg-sky-500/10 flex items-center justify-center flex-shrink-0">
                      <Percent className="w-5 h-5 text-sky-400" />
                    </div>
                    <div>
                      <div className="font-semibold text-white mb-1">
                        Service Fee
                      </div>
                      <div className="text-slate-400 text-sm">
                        A small percentage of the booking total, displayed
                        clearly on the checkout screen. This covers platform
                        costs, payment processing, and 24/7 support.
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-4 p-5 rounded-xl bg-slate-800 border border-slate-700">
                    <div className="w-10 h-10 rounded-lg bg-sky-500/10 flex items-center justify-center flex-shrink-0">
                      <Shield className="w-5 h-5 text-sky-400" />
                    </div>
                    <div>
                      <div className="font-semibold text-white mb-1">
                        Secure Checkout
                      </div>
                      <div className="text-slate-400 text-sm">
                        Payments are handled by Stripe. Your card details are
                        never stored on DockNow servers, and every transaction
                        is encrypted end-to-end.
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
                    Guest Account
                  </h3>
                  <span className="ml-auto text-2xl font-black text-sky-400">
                    Free
                  </span>
                </div>
                <ul className="space-y-3">
                  {GUEST_FEATURES.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-center gap-3 text-slate-300"
                    >
                      <Check className="w-4 h-4 text-sky-400 flex-shrink-0" />
                      <span className="text-sm">{feature}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  asChild
                  className="w-full mt-8 bg-sky-500 hover:bg-sky-400 text-white font-semibold rounded-xl"
                >
                  <Link to="/discover">Browse Available Slips</Link>
                </Button>
              </div>
            </div>

            {/* Price example */}
            <div className="p-8 rounded-2xl bg-slate-800/50 border border-slate-700 max-w-lg mx-auto text-center">
              <h3 className="text-lg font-semibold text-white mb-2">
                Example Booking
              </h3>
              <p className="text-slate-400 text-sm mb-6">
                A 3-night slip at $85/night
              </p>
              <div className="space-y-3 text-left">
                <div className="flex justify-between text-slate-300">
                  <span>3 nights × $85</span>
                  <span className="font-medium">$255.00</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Service fee</span>
                  <span className="font-medium text-sky-400">
                    shown at checkout
                  </span>
                </div>
                <div className="border-t border-slate-700 pt-3 flex justify-between text-white font-bold text-lg">
                  <span>You see before paying</span>
                  <span>Full total shown</span>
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
                Start Free, Scale When You're Ready
              </h2>
              <p className="text-slate-400 max-w-xl mx-auto">
                No upfront fees. List your venue, accept your first bookings,
                and upgrade as your needs grow.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6 mb-16">
              {MARINA_TIERS.map((tier) => (
                <motion.div
                  key={tier.name}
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
                        Most Popular
                      </span>
                    </div>
                  )}

                  <div className="mb-6">
                    <h3 className="text-xl font-bold text-white mb-1">
                      {tier.name}
                    </h3>
                    <p className="text-slate-400 text-sm mb-4">
                      {tier.tagline}
                    </p>
                    <div className="flex items-baseline gap-1">
                      <span className="text-4xl font-black text-white">
                        {tier.price}
                      </span>
                      <span className="text-slate-400 text-sm">
                        {tier.period}
                      </span>
                    </div>
                  </div>

                  <ul className="space-y-3 mb-8">
                    {tier.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-center gap-3 text-slate-300"
                      >
                        <CheckCircle2 className="w-4 h-4 text-sky-400 flex-shrink-0" />
                        <span className="text-sm">{feature}</span>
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
                    <Link to={tier.ctaLink}>{tier.cta}</Link>
                  </Button>
                </motion.div>
              ))}
            </div>

            {/* Call to action */}
            <div className="text-center p-10 rounded-2xl bg-gradient-to-br from-sky-600/10 to-sky-900/20 border border-sky-500/20">
              <TrendingUp className="w-10 h-10 text-sky-400 mx-auto mb-4" />
              <h3 className="text-2xl font-bold text-white mb-3">
                Need a Custom Enterprise Quote?
              </h3>
              <p className="text-slate-400 mb-6 max-w-lg mx-auto">
                For large marina operators with 50+ slips, multi-venue
                management, or API integration needs — we'll build a solution
                around you.
              </p>
              <Button
                asChild
                className="bg-sky-500 hover:bg-sky-400 text-white font-semibold px-8 rounded-xl"
              >
                <a href="mailto:sales@docknow.app">
                  <MessageSquare className="w-4 h-4 mr-2" />
                  Contact Sales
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
              Frequently Asked Questions
            </motion.h2>
          </motion.div>

          <div className="space-y-3">
            {FAQS.map((faq, i) => (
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
                    {faq.question}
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
                      {faq.answer}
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
