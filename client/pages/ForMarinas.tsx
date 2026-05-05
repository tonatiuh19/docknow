import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import Layout from "@/components/Layout";
import MetaHelmet from "@/components/MetaHelmet";
import { Button } from "@/components/ui/button";
import {
  Anchor,
  BarChart3,
  CalendarCheck,
  CheckCircle2,
  DollarSign,
  Globe,
  Headphones,
  MapPin,
  MessageSquare,
  Settings,
  Shield,
  Ship,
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

const HOW_IT_WORKS = [
  {
    step: "01",
    icon: Globe,
    title: "List Your Venue",
    description:
      "Register your marina, private port, yacht club, or boatyard in minutes. Our team reviews and approves your listing within 1–2 business days.",
  },
  {
    step: "02",
    icon: CalendarCheck,
    title: "Manage Bookings",
    description:
      "Access your host dashboard to set pricing, block dates, configure slip availability, and handle pre-check-in requirements seamlessly.",
  },
  {
    step: "03",
    icon: DollarSign,
    title: "Earn Revenue",
    description:
      "DockNow handles payments via Stripe. Funds are released after check-in, with transparent transaction-based fees — no hidden charges.",
  },
];

const FEATURES = [
  {
    icon: BarChart3,
    title: "Real-Time Analytics",
    description:
      "Track occupancy, revenue trends, and guest analytics from your host dashboard.",
  },
  {
    icon: CalendarCheck,
    title: "Smart Calendar",
    description:
      "Full calendar management — block dates, set seasonal pricing, and manage multiple slips.",
  },
  {
    icon: Shield,
    title: "Secure Payments",
    description:
      "Stripe-powered payments with automated payouts and instant transaction visibility.",
  },
  {
    icon: MessageSquare,
    title: "Guest Communication",
    description:
      "In-app messaging, pre-check-in forms, and automated booking confirmations.",
  },
  {
    icon: Settings,
    title: "Pre-Checkout Flows",
    description:
      "Configure custom pre-arrival requirements: identity verification, boat docs, and more.",
  },
  {
    icon: Headphones,
    title: "Dedicated Support",
    description:
      "Priority host support with a dedicated account team and onboarding assistance.",
  },
];

const VENUE_TYPES = [
  { icon: Anchor, label: "Marinas" },
  { icon: Ship, label: "Private Ports" },
  { icon: Star, label: "Yacht Clubs" },
  { icon: MapPin, label: "Boatyards" },
  { icon: Zap, label: "Dry Stack Facilities" },
  { icon: Users, label: "Shipyards" },
];

const STATS = [
  { value: "500+", label: "Marinas Listed" },
  { value: "$2M+", label: "Revenue Generated" },
  { value: "15K+", label: "Bookings Processed" },
  { value: "4.9★", label: "Host Satisfaction" },
];

const TESTIMONIALS = [
  {
    name: "Captain Sean Stanley",
    role: "Marina Manager, Pacific Cove",
    quote:
      "DockNow transformed our booking process. We went from manual phone calls to automated digital bookings overnight. Revenue is up 35% this season.",
  },
  {
    name: "Maria Torres",
    role: "Owner, Harbor Bay Yacht Club",
    quote:
      "The host dashboard is incredibly intuitive. Managing 40+ slips across two marinas used to be a full-time job — now it takes an hour a day.",
  },
];

export default function ForMarinas() {
  return (
    <Layout>
      <MetaHelmet
        title="For Marinas & Private Ports — DockNow"
        description="List your marina, private port, or yacht club on DockNow. Reach thousands of boaters, manage bookings digitally, and grow your revenue."
      />

      {/* Hero */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden bg-navy-950">
        {/* Background gradient */}
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-gradient-to-br from-navy-950 via-navy-900 to-sky-950" />
          <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-sky-500/30 to-transparent" />
          {/* Decorative circles */}
          <div className="absolute top-20 right-[10%] w-96 h-96 rounded-full bg-sky-500/5 blur-3xl" />
          <div className="absolute bottom-20 left-[5%] w-64 h-64 rounded-full bg-sky-400/5 blur-3xl" />
        </div>

        <div className="relative z-10 max-w-6xl mx-auto px-6 py-32 text-center">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={stagger}
            className="space-y-8"
          >
            <motion.div variants={fadeUp}>
              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-sky-500/10 border border-sky-500/20 text-sky-400 text-sm font-medium mb-6">
                <TrendingUp className="w-4 h-4" />
                Grow Your Marina Business
              </span>
            </motion.div>

            <motion.h1
              variants={fadeUp}
              className="text-5xl md:text-7xl font-bold text-white leading-tight"
            >
              Your Marina,
              <br />
              <span className="text-sky-400">Fully Booked.</span>
            </motion.h1>

            <motion.p
              variants={fadeUp}
              className="text-xl text-slate-400 max-w-2xl mx-auto leading-relaxed"
            >
              DockNow connects marinas, private ports, yacht clubs, and
              boatyards with thousands of boaters searching for their perfect
              slip. List your venue today — no monthly fees to start.
            </motion.p>

            <motion.div
              variants={fadeUp}
              className="flex flex-col sm:flex-row gap-4 justify-center"
            >
              <Button
                asChild
                size="lg"
                className="bg-sky-500 hover:bg-sky-400 text-white font-semibold px-8 py-4 text-base rounded-xl shadow-lg shadow-sky-500/20"
              >
                <Link to="/become-a-member">List Your Venue Free</Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-slate-600 text-slate-300 hover:bg-slate-800 hover:text-white px-8 py-4 text-base rounded-xl"
              >
                <Link to="/pricing">View Pricing</Link>
              </Button>
            </motion.div>

            <motion.p variants={fadeUp} className="text-sm text-slate-500">
              No credit card required · Approval in 1–2 business days
            </motion.p>
          </motion.div>
        </div>

        {/* Stats bar */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="absolute bottom-0 left-0 right-0 border-t border-slate-800 bg-navy-950/80 backdrop-blur-sm"
        >
          <div className="max-w-6xl mx-auto px-6 py-6 grid grid-cols-2 md:grid-cols-4 gap-6">
            {STATS.map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="text-2xl font-bold text-sky-400">
                  {stat.value}
                </div>
                <div className="text-sm text-slate-500">{stat.label}</div>
              </div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* Venue Types */}
      <section className="py-20 bg-slate-900">
        <div className="max-w-6xl mx-auto px-6">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={stagger}
            className="text-center mb-12"
          >
            <motion.h2
              variants={fadeUp}
              className="text-3xl md:text-4xl font-bold text-white mb-4"
            >
              Built for Every Type of Venue
            </motion.h2>
            <motion.p
              variants={fadeUp}
              className="text-slate-400 max-w-xl mx-auto"
            >
              Whether you run a full-service marina or a private anchorage,
              DockNow has the tools to digitize and grow your operations.
            </motion.p>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={stagger}
            className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4"
          >
            {VENUE_TYPES.map(({ icon: Icon, label }) => (
              <motion.div
                key={label}
                variants={fadeUp}
                className="flex flex-col items-center gap-3 p-6 rounded-2xl bg-slate-800/50 border border-slate-700/50 hover:border-sky-500/30 hover:bg-slate-800 transition-all duration-300 group"
              >
                <div className="w-12 h-12 rounded-xl bg-sky-500/10 flex items-center justify-center group-hover:bg-sky-500/20 transition-colors">
                  <Icon className="w-6 h-6 text-sky-400" />
                </div>
                <span className="text-sm font-medium text-slate-300 text-center">
                  {label}
                </span>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-24 bg-navy-950">
        <div className="max-w-6xl mx-auto px-6">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={stagger}
            className="text-center mb-16"
          >
            <motion.h2
              variants={fadeUp}
              className="text-3xl md:text-4xl font-bold text-white mb-4"
            >
              Get Listed in 3 Simple Steps
            </motion.h2>
            <motion.p
              variants={fadeUp}
              className="text-slate-400 max-w-xl mx-auto"
            >
              Our streamlined onboarding gets your venue live and accepting
              bookings fast.
            </motion.p>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={stagger}
            className="grid md:grid-cols-3 gap-8"
          >
            {HOW_IT_WORKS.map(({ step, icon: Icon, title, description }) => (
              <motion.div
                key={step}
                variants={fadeUp}
                className="relative p-8 rounded-2xl bg-slate-900/50 border border-slate-800 hover:border-sky-500/30 transition-all duration-300"
              >
                <div className="text-6xl font-black text-slate-800/80 absolute top-6 right-8 select-none">
                  {step}
                </div>
                <div className="w-12 h-12 rounded-xl bg-sky-500/10 flex items-center justify-center mb-6">
                  <Icon className="w-6 h-6 text-sky-400" />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">{title}</h3>
                <p className="text-slate-400 leading-relaxed">{description}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-24 bg-slate-900">
        <div className="max-w-6xl mx-auto px-6">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={stagger}
            className="text-center mb-16"
          >
            <motion.h2
              variants={fadeUp}
              className="text-3xl md:text-4xl font-bold text-white mb-4"
            >
              Everything You Need to Run a Modern Marina
            </motion.h2>
            <motion.p
              variants={fadeUp}
              className="text-slate-400 max-w-2xl mx-auto"
            >
              From real-time calendar management to secure Stripe payouts,
              DockNow gives you a complete operational platform — all in one
              dashboard.
            </motion.p>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={stagger}
            className="grid md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <motion.div
                key={title}
                variants={fadeUp}
                className="p-6 rounded-2xl bg-slate-800/50 border border-slate-700/50 hover:border-sky-500/30 hover:bg-slate-800 transition-all duration-300 group"
              >
                <div className="w-11 h-11 rounded-xl bg-sky-500/10 flex items-center justify-center mb-5 group-hover:bg-sky-500/20 transition-colors">
                  <Icon className="w-5 h-5 text-sky-400" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">
                  {title}
                </h3>
                <p className="text-slate-400 text-sm leading-relaxed">
                  {description}
                </p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-24 bg-navy-950">
        <div className="max-w-5xl mx-auto px-6">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={stagger}
            className="text-center mb-16"
          >
            <motion.h2
              variants={fadeUp}
              className="text-3xl md:text-4xl font-bold text-white mb-4"
            >
              Trusted by Marina Operators
            </motion.h2>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={stagger}
            className="grid md:grid-cols-2 gap-8"
          >
            {TESTIMONIALS.map((t) => (
              <motion.div
                key={t.name}
                variants={fadeUp}
                className="p-8 rounded-2xl bg-slate-900/50 border border-slate-800"
              >
                <div className="flex gap-1 mb-5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className="w-4 h-4 text-sky-400 fill-sky-400"
                    />
                  ))}
                </div>
                <p className="text-slate-300 leading-relaxed mb-6 italic">
                  "{t.quote}"
                </p>
                <div>
                  <div className="font-semibold text-white">{t.name}</div>
                  <div className="text-sm text-slate-500">{t.role}</div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 bg-gradient-to-br from-sky-600 to-sky-800">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={stagger}
          className="max-w-3xl mx-auto px-6 text-center"
        >
          <motion.h2
            variants={fadeUp}
            className="text-4xl md:text-5xl font-bold text-white mb-6"
          >
            Ready to Grow Your Bookings?
          </motion.h2>
          <motion.p variants={fadeUp} className="text-sky-100 text-xl mb-10">
            Join hundreds of marina operators already using DockNow to
            streamline operations and increase occupancy.
          </motion.p>
          <motion.div
            variants={fadeUp}
            className="flex flex-col sm:flex-row gap-4 justify-center"
          >
            <Button
              asChild
              size="lg"
              className="bg-white text-sky-700 hover:bg-sky-50 font-semibold px-8 py-4 text-base rounded-xl shadow-lg"
            >
              <Link to="/become-a-member">
                <CheckCircle2 className="w-5 h-5 mr-2" />
                Start Your Free Listing
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/40 text-white hover:bg-white/10 px-8 py-4 text-base rounded-xl"
            >
              <Link to="/pricing">See Pricing</Link>
            </Button>
          </motion.div>
        </motion.div>
      </section>
    </Layout>
  );
}
