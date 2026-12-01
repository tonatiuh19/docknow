import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import Layout from "@/components/Layout";
import MetaHelmet from "@/components/MetaHelmet";
import { useGuestLocale } from "@/i18n/useGuestLocale";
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
  { step: "01", icon: Globe, id: "list" },
  { step: "02", icon: CalendarCheck, id: "manage" },
  { step: "03", icon: DollarSign, id: "earn" },
] as const;

const FEATURES = [
  { icon: BarChart3, id: "analytics" },
  { icon: CalendarCheck, id: "calendar" },
  { icon: Shield, id: "payments" },
  { icon: MessageSquare, id: "communication" },
  { icon: Settings, id: "preCheckout" },
  { icon: Headphones, id: "support" },
] as const;

const VENUE_TYPES = [
  { icon: Anchor, id: "marinas" },
  { icon: Ship, id: "privatePorts" },
  { icon: Star, id: "yachtClubs" },
  { icon: MapPin, id: "boatyards" },
  { icon: Zap, id: "dryStack" },
  { icon: Users, id: "shipyards" },
] as const;

const STATS = [
  { value: "500+", id: "marinas" },
  { value: "$2M+", id: "revenue" },
  { value: "15K+", id: "bookings" },
  { value: "4.9★", id: "satisfaction" },
] as const;

// Names are proper nouns and stay as-is; role and quote are translated.
const TESTIMONIALS = [
  { id: "sean", name: "Captain Sean Stanley" },
  { id: "maria", name: "Maria Torres" },
] as const;

export default function ForMarinas() {
  const { t } = useGuestLocale();
  const k = (key: string, options?: Record<string, unknown>) =>
    t(`site.forMarinas.${key}`, options);

  return (
    <Layout>
      <MetaHelmet
        title={k("metaTitle")}
        description={k("metaDescription")}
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
                {k("badge")}
              </span>
            </motion.div>

            <motion.h1
              variants={fadeUp}
              className="text-5xl md:text-7xl font-bold text-white leading-tight"
            >
              {k("heroTitle")}
              <br />
              <span className="text-sky-400">{k("heroTitleAccent")}</span>
            </motion.h1>

            <motion.p
              variants={fadeUp}
              className="text-xl text-slate-400 max-w-2xl mx-auto leading-relaxed"
            >
              {k("heroSubtitle")}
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
                <Link to="/become-a-member">{k("listVenueFree")}</Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-slate-600 text-slate-300 hover:bg-slate-800 hover:text-white px-8 py-4 text-base rounded-xl"
              >
                <Link to="/pricing">{k("viewPricing")}</Link>
              </Button>
            </motion.div>

            <motion.p variants={fadeUp} className="text-sm text-slate-500">
              {k("heroNote")}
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
              <div key={stat.id} className="text-center">
                <div className="text-2xl font-bold text-sky-400">
                  {stat.value}
                </div>
                <div className="text-sm text-slate-500">{k(`stats.${stat.id}`)}</div>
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
              {k("venueTitle")}
            </motion.h2>
            <motion.p
              variants={fadeUp}
              className="text-slate-400 max-w-xl mx-auto"
            >
              {k("venueSubtitle")}
            </motion.p>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={stagger}
            className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4"
          >
            {VENUE_TYPES.map(({ icon: Icon, id }) => (
              <motion.div
                key={id}
                variants={fadeUp}
                className="flex flex-col items-center gap-3 p-6 rounded-2xl bg-slate-800/50 border border-slate-700/50 hover:border-sky-500/30 hover:bg-slate-800 transition-all duration-300 group"
              >
                <div className="w-12 h-12 rounded-xl bg-sky-500/10 flex items-center justify-center group-hover:bg-sky-500/20 transition-colors">
                  <Icon className="w-6 h-6 text-sky-400" />
                </div>
                <span className="text-sm font-medium text-slate-300 text-center">
                  {k(`venues.${id}`)}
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
              {k("stepsTitle")}
            </motion.h2>
            <motion.p
              variants={fadeUp}
              className="text-slate-400 max-w-xl mx-auto"
            >
              {k("stepsSubtitle")}
            </motion.p>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={stagger}
            className="grid md:grid-cols-3 gap-8"
          >
            {HOW_IT_WORKS.map(({ step, icon: Icon, id }) => (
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
                <h3 className="text-xl font-bold text-white mb-3">
                  {k(`steps.${id}.title`)}
                </h3>
                <p className="text-slate-400 leading-relaxed">
                  {k(`steps.${id}.description`)}
                </p>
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
              {k("featuresTitle")}
            </motion.h2>
            <motion.p
              variants={fadeUp}
              className="text-slate-400 max-w-2xl mx-auto"
            >
              {k("featuresSubtitle")}
            </motion.p>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={stagger}
            className="grid md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {FEATURES.map(({ icon: Icon, id }) => (
              <motion.div
                key={id}
                variants={fadeUp}
                className="p-6 rounded-2xl bg-slate-800/50 border border-slate-700/50 hover:border-sky-500/30 hover:bg-slate-800 transition-all duration-300 group"
              >
                <div className="w-11 h-11 rounded-xl bg-sky-500/10 flex items-center justify-center mb-5 group-hover:bg-sky-500/20 transition-colors">
                  <Icon className="w-5 h-5 text-sky-400" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">
                  {k(`features.${id}.title`)}
                </h3>
                <p className="text-slate-400 text-sm leading-relaxed">
                  {k(`features.${id}.description`)}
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
              {k("testimonialsTitle")}
            </motion.h2>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={stagger}
            className="grid md:grid-cols-2 gap-8"
          >
            {TESTIMONIALS.map((item) => (
              <motion.div
                key={item.id}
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
                  {k("quote", { quote: k(`testimonials.${item.id}.quote`) })}
                </p>
                <div>
                  <div className="font-semibold text-white">{item.name}</div>
                  <div className="text-sm text-slate-500">{k(`testimonials.${item.id}.role`)}</div>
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
            {k("ctaTitle")}
          </motion.h2>
          <motion.p variants={fadeUp} className="text-sky-100 text-xl mb-10">
            {k("ctaSubtitle")}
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
                {k("ctaStart")}
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/40 text-white hover:bg-white/10 px-8 py-4 text-base rounded-xl"
            >
              <Link to="/pricing">{k("ctaPricing")}</Link>
            </Button>
          </motion.div>
        </motion.div>
      </section>
    </Layout>
  );
}
