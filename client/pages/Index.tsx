import Layout from "@/components/Layout";
import MetaHelmet from "@/components/MetaHelmet";
import {
  DestinationGridSkeleton,
  HomeMapSkeleton,
} from "@/components/ui/page-skeletons";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";
import { Trans } from "react-i18next";
import { useGuestLocale } from "@/i18n/useGuestLocale";
import MarinaMap from "@/components/MarinaMap";
import DockNowLogo from "@/components/DockNowLogo";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  fetchMarinas,
  fetchPopularDestinations,
} from "@/store/slices/discoverySlice";
import { selectDiscoveryViewData } from "@/store/selectors/discoverySelectors";
import {
  MapPin,
  Shield,
  Globe,
  Search,
  ArrowRight,
  Calendar,
  CheckCircle,
  Smartphone,
  LayoutDashboard,
  BarChart3,
  Users2,
  Settings,
  Star,
  Zap,
  Heart,
  SmartphoneIcon,
  Apple,
  PlayCircle,
  Navigation,
  LocateFixed,
  X,
  Lock,
  Anchor,
  Layers,
  Wrench,
  DollarSign,
  Check,
} from "lucide-react";

const Index = () => {
  const navigate = useNavigate();
  const { t, appLocale } = useGuestLocale();
  const numberFormat = new Intl.NumberFormat(appLocale);
  const ratingFormat = new Intl.NumberFormat(appLocale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const dispatch = useAppDispatch();
  const { marinas, loading: marinasLoading } = useAppSelector(
    selectDiscoveryViewData,
  );
  const popularDestinations = useAppSelector(
    (state) => state.discovery.popularDestinations,
  );
  const popularDestinationsLoading = useAppSelector(
    (state) => state.discovery.loading.popularDestinations,
  );

  // Location state
  type LocationStatus = "idle" | "requesting" | "granted" | "denied";
  const [locationStatus, setLocationStatus] = useState<LocationStatus>("idle");
  const [userLocation, setUserLocation] = useState<[number, number] | null>(
    null,
  );
  const [locationDismissed, setLocationDismissed] = useState(false);

  // Search form state
  const [searchLocation, setSearchLocation] = useState(() =>
    t("site.home.defaultSearchLocation"),
  );

  // Fetch featured marinas for the map
  useEffect(() => {
    dispatch(fetchMarinas({ limit: 10, featured: true }));
    dispatch(fetchPopularDestinations(8));
  }, [dispatch]);

  const handleRequestLocation = () => {
    if (!navigator.geolocation) {
      setLocationStatus("denied");
      return;
    }
    setLocationStatus("requesting");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation([pos.coords.latitude, pos.coords.longitude]);
        setLocationStatus("granted");
      },
      () => {
        setLocationStatus("denied");
      },
      { timeout: 8000 },
    );
  };
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: "easeOut" },
    },
  };

  const DESTINATION_FALLBACK =
    "https://images.pexels.com/photos/1118877/pexels-photo-1118877.jpeg?auto=compress&cs=tinysrgb&w=800";

  return (
    <Layout>
      <MetaHelmet
        title={t("site.home.metaTitle")}
        description={t("site.home.metaDescription")}
        keywords={t("site.home.metaKeywords")}
        url={typeof window !== "undefined" ? window.location.href : ""}
        type="website"
      />
      {/* Hero Section */}
      <section className="relative overflow-hidden min-h-[100svh] flex flex-col">
        {/* Background Video — poster is the fallback */}
        <video
          autoPlay
          loop
          muted
          playsInline
          poster="/images/Sb8LzJvA.jpeg"
          className="absolute inset-0 w-full h-full object-cover scale-105"
        >
          {/* Disrupting Labs CDN static asset (uploaded via cPanel to public_html/data/docknow/assets/videos/, same layout as optimum-credit). */}
          <source
            src="https://disruptinglabs.com/data/docknow/assets/videos/dock_now.mp4"
            type="video/mp4"
          />
        </video>

        {/* Layered cinematic overlays */}
        {/* Base dark fill — keeps the whole frame moody */}
        <div className="absolute inset-0 bg-navy-950/55" />
        {/* Left-heavy directional shadow — pushes text forward */}
        <div className="absolute inset-0 bg-gradient-to-r from-navy-950/95 via-navy-950/70 to-navy-950/30" />
        {/* Top + bottom vignette */}
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-transparent to-navy-950/55" />
        {/* Edge vignette for depth */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse at center, transparent 40%, rgba(2,6,23,0.65) 100%)",
          }}
        />

        {/* Ambient glow accent behind left content */}
        <div className="absolute top-1/2 left-0 w-[700px] h-[700px] -translate-y-1/2 -translate-x-1/3 bg-ocean-500/12 rounded-full blur-[140px] pointer-events-none" />

        {/* Content */}
        <div className="relative z-10 flex-1 flex items-center">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-28 w-full">
            <div className="grid lg:grid-cols-[1fr_480px] xl:grid-cols-[1fr_520px] gap-12 xl:gap-20 items-center">
              {/* ── Left Content ── */}
              <motion.div
                initial="hidden"
                animate="visible"
                variants={containerVariants}
                className="space-y-10"
              >
                {/* Badge pill */}
                <motion.div variants={itemVariants}>
                  <div className="inline-flex items-center gap-2.5 bg-white/8 backdrop-blur-md border border-white/15 rounded-full px-5 py-2">
                    <span className="w-2 h-2 rounded-full bg-green-400 shadow-[0_0_10px_rgba(74,222,128,1)] animate-pulse" />
                    <span className="text-sm font-medium text-white/80 tracking-wide">
                      {t("site.home.hero.badge")}
                    </span>
                  </div>
                </motion.div>

                {/* Headline */}
                <motion.div variants={itemVariants} className="space-y-4">
                  <h1
                    className="font-black tracking-tighter leading-[0.92]"
                    style={{ fontSize: "clamp(3rem,7.5vw,5.5rem)" }}
                  >
                    <span className="block text-white">
                      {t("site.home.hero.titleLine1")}
                    </span>
                    <motion.span
                      initial={{ backgroundPosition: "0% 50%" }}
                      animate={{
                        backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"],
                      }}
                      transition={{
                        duration: 7,
                        repeat: Infinity,
                        ease: "linear",
                      }}
                      className="block bg-gradient-to-r from-ocean-300 via-white to-ocean-200 bg-[length:220%_auto] bg-clip-text text-transparent"
                    >
                      {t("site.home.hero.titleAccent")}
                    </motion.span>
                    <span className="block text-white/70">
                      {t("site.home.hero.titleLine3")}
                    </span>
                  </h1>
                  <p className="text-lg text-white/50 max-w-md leading-relaxed pt-2">
                    {t("site.home.hero.subtitle")}
                  </p>
                </motion.div>

                {/* CTA */}
                <motion.div variants={itemVariants}>
                  <button
                    onClick={() => navigate("/discover")}
                    className="inline-flex items-center gap-3 bg-gradient-ocean text-white font-bold text-lg rounded-2xl px-10 py-5 shadow-[0_20px_48px_rgba(3,105,161,0.45)] hover:opacity-90 hover:shadow-[0_24px_56px_rgba(3,105,161,0.55)] active:scale-95 transition-all duration-200"
                  >
                    <Search className="w-5 h-5" />
                    {t("site.home.hero.cta")}
                    <ArrowRight className="w-5 h-5" />
                  </button>
                </motion.div>

                {/* Trust row */}
                <motion.div
                  variants={itemVariants}
                  className="flex flex-wrap items-center gap-7 text-sm"
                >
                  {(
                    [
                      {
                        icon: CheckCircle,
                        label: t("site.home.hero.trustInstant"),
                      },
                      { icon: Shield, label: t("site.home.hero.trustSecure") },
                      {
                        icon: Globe,
                        label: t("site.home.hero.trustWorldwide"),
                      },
                    ] as const
                  ).map(({ icon: Icon, label }) => (
                    <div
                      key={label}
                      className="flex items-center gap-2 text-white/45"
                    >
                      <Icon className="w-4 h-4 text-ocean-400/70" />
                      <span>{label}</span>
                    </div>
                  ))}
                </motion.div>
              </motion.div>

              {/* ── Right Side – Dark-glass map card ── */}
              <motion.div
                initial={{ opacity: 0, y: 28, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{
                  duration: 0.9,
                  delay: 0.35,
                  ease: [0.25, 0.1, 0.25, 1],
                }}
                className="relative hidden lg:block"
              >
                {/* Glow ring behind card */}
                <div className="absolute -inset-6 bg-ocean-500/8 rounded-[3rem] blur-3xl pointer-events-none" />

                <div className="relative rounded-[1.75rem] overflow-hidden ring-1 ring-white/12 shadow-[0_40px_80px_rgba(0,0,0,0.65)] bg-navy-950/70 backdrop-blur-sm">
                  {/* macOS-style window chrome */}
                  <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/8 bg-navy-950/50">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse shadow-[0_0_6px_rgba(74,222,128,0.9)]" />
                        <span className="text-xs font-semibold text-white/60 tracking-wide">
                          {t("site.home.map.liveNetwork")}
                        </span>
                      </div>
                    </div>
                    <Link
                      to="/discover"
                      className="flex items-center gap-1 text-xs font-bold text-ocean-300/80 hover:text-ocean-200 transition-colors"
                    >
                      {t("site.home.map.viewAll")} <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>

                  {/* Location prompt strip */}
                  <AnimatePresence>
                    {locationStatus === "idle" && !locationDismissed && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="flex items-center gap-2 bg-ocean-500/10 border-b border-ocean-500/15 px-5 py-2.5"
                      >
                        <Navigation className="w-3.5 h-3.5 text-ocean-400 shrink-0" />
                        <p className="text-xs text-ocean-200/70 flex-1">
                          {t("site.home.map.locationPrompt")}
                        </p>
                        <button
                          onClick={handleRequestLocation}
                          className="text-xs font-bold text-ocean-300 hover:text-white transition-colors shrink-0"
                        >
                          {t("site.home.map.useLocation")}
                        </button>
                        <button
                          onClick={() => setLocationDismissed(true)}
                          aria-label={t("site.home.map.dismiss")}
                          className="text-white/25 hover:text-white/60 transition-colors ml-1"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </motion.div>
                    )}
                    {locationStatus === "requesting" && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="flex items-center gap-2 bg-ocean-500/10 border-b border-ocean-500/15 px-5 py-2.5"
                      >
                        <motion.div
                          animate={{ rotate: 360 }}
                          transition={{
                            duration: 1,
                            repeat: Infinity,
                            ease: "linear",
                          }}
                        >
                          <LocateFixed className="w-3.5 h-3.5 text-ocean-400" />
                        </motion.div>
                        <p className="text-xs text-ocean-200/70">
                          {t("site.home.map.detecting")}
                        </p>
                      </motion.div>
                    )}
                    {locationStatus === "granted" && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="flex items-center gap-2 bg-green-500/10 border-b border-green-500/15 px-5 py-2.5"
                      >
                        <CheckCircle className="w-3.5 h-3.5 text-green-400 shrink-0" />
                        <p className="text-xs text-green-300/70">
                          {t("site.home.map.nearYou")}
                        </p>
                      </motion.div>
                    )}
                    {locationStatus === "denied" && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="flex items-center gap-2 bg-red-500/10 border-b border-red-500/15 px-5 py-2.5"
                      >
                        <MapPin className="w-3.5 h-3.5 text-red-400 shrink-0" />
                        <p className="text-xs text-red-300/70">
                          {t("site.home.map.global")}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Map area */}
                  <div className="h-[460px] relative">
                    {marinasLoading ? (
                      <HomeMapSkeleton />
                    ) : marinas.length > 0 ? (
                      <MarinaMap
                        marinas={marinas}
                        userLocation={userLocation}
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center bg-navy-900/60">
                        <p className="text-white/30 text-sm">
                          {t("site.home.map.noMarinas")}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Footer bar */}
                  <div className="flex items-center justify-between px-5 py-3 border-t border-white/8 bg-navy-950/50">
                    <span className="text-xs text-white/35">
                      <Trans
                        i18nKey="site.home.map.activeCount"
                        count={marinas.length}
                        values={{ count: marinas.length }}
                        components={[
                          <span className="text-ocean-300 font-semibold" />,
                        ]}
                      />
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 bg-green-400 rounded-full" />
                      <span className="text-[11px] text-white/30">
                        {t("site.home.map.realtime")}
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Destinations */}
      <section className="py-16 sm:py-32 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="flex flex-col md:flex-row justify-between items-end mb-10 md:mb-16 gap-6"
          >
            <div className="text-left">
              <h2 className="text-4xl font-bold text-navy-900 mb-4">
                {t("site.home.destinations.title")}
              </h2>
              <p className="text-xl text-navy-500 max-w-2xl">
                {t("site.home.destinations.subtitle")}
              </p>
            </div>
            <Button
              variant="outline"
              className="rounded-xl border-navy-200 hover:bg-navy-50 text-navy-900 h-12 px-8 flex items-center gap-2"
            >
              {t("site.home.destinations.viewAll")} <ArrowRight className="w-4 h-4" />
            </Button>
          </motion.div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-8">
            {popularDestinationsLoading ? (
              <DestinationGridSkeleton count={4} />
            ) : (
              popularDestinations.slice(0, 4).map((dest, index) => (
                  <motion.div
                    key={`${dest.city}-${index}`}
                    initial={{ opacity: 0, scale: 0.95 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    whileHover={{ y: -8 }}
                    viewport={{ once: true }}
                    transition={{ delay: index * 0.1 }}
                    className="group cursor-pointer"
                    onClick={() =>
                      // Exact place filters (shown as the picked place on Discover) instead of a text search.
                      navigate(
                        `/discover?${new URLSearchParams({
                          country: dest.country,
                          ...(dest.state?.trim() ? { state: dest.state.trim() } : {}),
                          city: dest.city,
                        }).toString()}`,
                      )
                    }
                  >
                    <div className="relative h-[280px] sm:h-[400px] rounded-[2rem] overflow-hidden mb-4 shadow-xl shadow-navy-200/50">
                      <img
                        src={dest.image_url ?? DESTINATION_FALLBACK}
                        alt={dest.city}
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                        onError={(e) =>
                          ((e.target as HTMLImageElement).src =
                            DESTINATION_FALLBACK)
                        }
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-navy-950/80 via-transparent to-transparent" />
                      <div className="absolute bottom-6 left-6 right-6">
                        {dest.avg_rating !== null && (
                          <div className="flex items-center gap-2 text-white/90 text-sm font-medium mb-1">
                            <Star className="w-4 h-4 fill-orange-400 text-orange-400" />
                            {ratingFormat.format(dest.avg_rating)}
                          </div>
                        )}
                        <h3 className="text-2xl font-bold text-white">
                          {dest.city}
                        </h3>
                        {dest.state && (
                          <p className="text-white/60 text-sm">{dest.state}</p>
                        )}
                      </div>
                    </div>
                    <div className="px-2">
                      <div className="text-navy-500 font-medium flex items-center gap-2">
                        <div className="w-1.5 h-1.5 bg-green-500 rounded-full" />
                        {t("site.home.destinations.available", {
                          count: dest.marina_count,
                        })}
                      </div>
                    </div>
                  </motion.div>
                ))
            )}
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section className="py-16 sm:py-28 bg-white border-t border-navy-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-ocean-100 rounded-full text-ocean-700 font-bold text-sm mb-6">
              <Anchor className="w-4 h-4" />
              {t("site.home.services.badge")}
            </div>
            <h2 className="text-4xl md:text-5xl font-bold text-navy-900 mb-4">
              {t("site.home.services.title")}
            </h2>
            <p className="text-xl text-navy-500 max-w-2xl mx-auto">
              {t("site.home.services.subtitle")}
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8 mb-12">
            {(
              [
                {
                  icon: Anchor,
                  title: t("site.home.services.slip.title"),
                  subtitle: t("site.home.services.slip.subtitle"),
                  description: t("site.home.services.slip.description"),
                  gradient: "from-ocean-500 to-ocean-600",
                  badge: t("site.home.services.mostPopular"),
                },
                {
                  icon: Layers,
                  title: t("site.home.services.dryStack.title"),
                  subtitle: t("site.home.services.dryStack.subtitle"),
                  description: t("site.home.services.dryStack.description"),
                  gradient: "from-navy-600 to-navy-800",
                  badge: null,
                },
                {
                  icon: Wrench,
                  title: t("site.home.services.shipyard.title"),
                  subtitle: t("site.home.services.shipyard.subtitle"),
                  description: t("site.home.services.shipyard.description"),
                  gradient: "from-ocean-700 to-navy-900",
                  badge: null,
                },
              ] as const
            ).map((service, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                whileHover={{ y: -6 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="relative group rounded-[2rem] bg-white border border-navy-100 shadow-lg shadow-navy-200/40 hover:shadow-xl hover:shadow-ocean-500/15 transition-all duration-300 overflow-hidden"
              >
                {service.badge && (
                  <div className="absolute top-5 right-5 z-10 bg-ocean-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow">
                    {service.badge}
                  </div>
                )}
                <div className={`bg-gradient-to-br ${service.gradient} p-8`}>
                  <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center mb-5">
                    <service.icon className="w-7 h-7 text-white" />
                  </div>
                  <p className="text-white/60 text-sm font-semibold uppercase tracking-widest mb-1">
                    {service.subtitle}
                  </p>
                  <h3 className="text-2xl font-bold text-white">
                    {service.title}
                  </h3>
                </div>
                <div className="p-8">
                  <p className="text-navy-500 leading-relaxed">
                    {service.description}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center"
          >
            <Button
              variant="outline"
              className="h-12 px-10 rounded-xl border-navy-200 text-navy-900 hover:bg-navy-50 font-bold text-base inline-flex items-center gap-2"
              asChild
            >
              <Link to="/for-marinas">
                {t("site.home.services.explore")}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </Button>
          </motion.div>
        </div>
      </section>

      {/* Why Choose Section */}
      <section className="py-16 sm:py-32 bg-navy-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-20"
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-6 text-navy-900">
              {t("site.home.why.title")}
            </h2>
            <p className="text-xl text-navy-500 max-w-2xl mx-auto">
              {t("site.home.why.subtitle")}
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-12">
            {[
              {
                icon: MapPin,
                title: t("site.home.why.map.title"),
                description: t("site.home.why.map.description"),
                color: "from-ocean-400 to-ocean-600",
              },
              {
                icon: Calendar,
                title: t("site.home.why.booking.title"),
                description: t("site.home.why.booking.description"),
                color: "from-ocean-600 to-navy-700",
              },
              {
                icon: Globe,
                title: t("site.home.why.coverage.title"),
                description: t("site.home.why.coverage.description"),
                color: "from-navy-600 to-navy-800",
              },
            ].map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                whileHover={{ y: -10 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="group p-8 rounded-[2rem] bg-white shadow-xl shadow-navy-200/50 hover:shadow-2xl hover:shadow-ocean-500/20 transition-all duration-300"
              >
                <div
                  className={`w-20 h-20 bg-gradient-to-br ${feature.color} rounded-2xl flex items-center justify-center mb-8 shadow-lg transition-transform group-hover:rotate-6`}
                >
                  <feature.icon className="w-10 h-10 text-white" />
                </div>
                <h3 className="text-2xl font-bold mb-4 text-navy-900">
                  {feature.title}
                </h3>
                <p className="text-navy-500 leading-relaxed text-lg">
                  {feature.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Mobile App Section */}
      <section className="py-16 sm:py-32 relative overflow-hidden bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-10 lg:gap-20 items-center">
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="relative"
            >
              <div className="bg-gradient-ocean rounded-[3rem] p-12 aspect-square flex items-center justify-center relative overflow-hidden shadow-2xl">
                <motion.div
                  animate={{ scale: [1, 1.1, 1], rotate: [0, 5, 0] }}
                  transition={{ duration: 10, repeat: Infinity }}
                  className="absolute inset-0 bg-[url('https://images.pexels.com/photos/11216260/pexels-photo-11216260.jpeg')] bg-cover bg-center opacity-30"
                />
                <div className="relative bg-white/10 backdrop-blur-xl rounded-[2.5rem] p-8 border border-white/20 shadow-2xl max-w-[320px]">
                  <div className="flex items-center gap-4 mb-8">
                    <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-lg overflow-hidden">
                      <DockNowLogo invert className="w-7 h-7" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-white font-bold">
                        {t("site.home.app.appName")}
                      </p>
                      <p className="text-white/60 text-xs">
                        {t("site.home.app.appTagline")}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className="h-12 bg-white/10 rounded-xl flex items-center px-4 gap-3 border border-white/5"
                      >
                        <div className="w-6 h-6 rounded-full bg-ocean-400/20" />
                        <div className="h-2 w-24 bg-white/20 rounded-full" />
                      </div>
                    ))}
                  </div>
                  <div className="mt-8 pt-8 border-t border-white/10 flex justify-center">
                    <div className="w-12 h-12 rounded-full border-4 border-white/20 flex items-center justify-center">
                      <div className="w-8 h-8 rounded-full bg-white/10" />
                    </div>
                  </div>
                </div>
              </div>
              <motion.div
                animate={{ y: [0, -20, 0] }}
                transition={{ duration: 4, repeat: Infinity }}
                className="absolute -top-10 -right-10 bg-white p-6 rounded-[2rem] shadow-2xl hidden md:block"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                    <CheckCircle className="w-6 h-6 text-green-600" />
                  </div>
                  <div>
                    <p className="font-bold text-navy-900">100k+</p>
                    <p className="text-xs text-navy-400">
                      {t("site.home.app.downloads")}
                    </p>
                  </div>
                </div>
              </motion.div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="space-y-8"
            >
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-ocean-50 rounded-full text-ocean-700 font-bold text-sm mb-4">
                <Smartphone className="w-4 h-4" />
                {t("site.home.app.badge")}
              </div>
              <h2 className="text-4xl md:text-5xl font-bold text-navy-900 leading-tight">
                {t("site.home.app.titleStart")}{" "}
                <span className="bg-gradient-to-r from-ocean-600 to-ocean-400 bg-clip-text text-transparent">
                  {t("site.home.app.titleAccent")}
                </span>
              </h2>
              <p className="text-xl text-navy-500 leading-relaxed">
                {t("site.home.app.subtitle")}
              </p>

              <div className="grid md:grid-cols-2 gap-8 py-4">
                {[
                  {
                    title: t("site.home.app.alerts.title"),
                    desc: t("site.home.app.alerts.desc"),
                  },
                  {
                    title: t("site.home.app.offline.title"),
                    desc: t("site.home.app.offline.desc"),
                  },
                ].map((f, i) => (
                  <div key={i} className="flex gap-4">
                    <div className="w-10 h-10 rounded-xl bg-navy-50 flex items-center justify-center shrink-0">
                      <Zap className="w-5 h-5 text-ocean-600" />
                    </div>
                    <div>
                      <p className="font-bold text-navy-900">{f.title}</p>
                      <p className="text-navy-400 text-sm">{f.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-4 pt-8">
                <Button className="h-16 px-8 rounded-2xl bg-navy-950 hover:bg-black text-white border-none flex items-center gap-3 transition-transform hover:scale-105 active:scale-95 shadow-xl">
                  <Apple className="w-7 h-7" />
                  <div className="text-left">
                    <p className="text-[10px] uppercase font-bold text-navy-400">
                      {t("site.home.app.downloadOn")}
                    </p>
                    <p className="text-lg font-bold">App Store</p>
                  </div>
                </Button>
                <Button className="h-16 px-8 rounded-2xl bg-navy-950 hover:bg-black text-white border-none flex items-center gap-3 transition-transform hover:scale-105 active:scale-95 shadow-xl">
                  <PlayCircle className="w-7 h-7" />
                  <div className="text-left">
                    <p className="text-[10px] uppercase font-bold text-navy-400">
                      {t("site.home.app.getItOn")}
                    </p>
                    <p className="text-lg font-bold">Google Play</p>
                  </div>
                </Button>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Marina CRM Section */}
      <section className="py-16 sm:py-32 bg-navy-950 relative overflow-hidden">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
          className="absolute -top-[20%] -right-[10%] w-[600px] h-[600px] bg-ocean-500/10 rounded-full blur-[100px]"
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid lg:grid-cols-2 gap-10 lg:gap-20 items-center">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="space-y-8"
            >
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/5 rounded-full text-ocean-400 font-bold text-sm mb-4 border border-white/10">
                <LayoutDashboard className="w-4 h-4" />
                {t("site.home.crm.badge")}
              </div>
              <h2 className="text-4xl md:text-5xl font-bold text-white leading-tight">
                {t("site.home.crm.titleStart")}{" "}
                <span className="text-ocean-400">
                  {t("site.home.crm.titleAccent")}
                </span>
              </h2>
              <p className="text-xl text-navy-300 leading-relaxed">
                {t("site.home.crm.subtitle")}
              </p>

              <div className="space-y-4 py-6">
                {[
                  {
                    icon: BarChart3,
                    title: t("site.home.crm.analytics.title"),
                    desc: t("site.home.crm.analytics.desc"),
                  },
                  {
                    icon: Users2,
                    title: t("site.home.crm.profiles.title"),
                    desc: t("site.home.crm.profiles.desc"),
                  },
                  {
                    icon: Settings,
                    title: t("site.home.crm.billing.title"),
                    desc: t("site.home.crm.billing.desc"),
                  },
                ].map((item, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="flex gap-5 p-6 rounded-2xl bg-white/5 border border-white/5 hover:border-ocean-500/30 transition-colors group"
                  >
                    <div className="w-12 h-12 rounded-xl bg-ocean-500/20 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                      <item.icon className="w-6 h-6 text-ocean-400" />
                    </div>
                    <div>
                      <p className="text-lg font-bold text-white mb-1">
                        {item.title}
                      </p>
                      <p className="text-navy-400">{item.desc}</p>
                    </div>
                  </motion.div>
                ))}
              </div>

              <Button
                className="h-14 px-10 rounded-xl bg-ocean-500 hover:bg-ocean-600 text-white border-none text-lg font-bold transition-all shadow-xl shadow-ocean-500/20 flex items-center gap-2"
                asChild
              >
                <Link to="/become-a-member">
                  <Lock className="w-5 h-5" />
                  {t("site.home.crm.becomeMember")}
                </Link>
              </Button>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.9, rotate: -2 }}
              whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
              viewport={{ once: true }}
              className="relative"
            >
              <div className="relative rounded-[2.5rem] bg-navy-900 p-4 border border-white/10 shadow-[0_0_50px_rgba(2,132,199,0.2)] overflow-hidden">
                <img
                  src="https://images.pexels.com/photos/6253568/pexels-photo-6253568.jpeg"
                  alt={t("site.home.crm.mockupAlt")}
                  className="rounded-[2rem] w-full h-full object-cover opacity-80"
                />
                <div className="absolute inset-0 bg-gradient-to-tr from-navy-950 via-transparent to-ocean-500/20" />

                {/* Dashboard UI Overlay Elements */}
                <motion.div
                  animate={{ y: [0, -10, 0] }}
                  transition={{ duration: 5, repeat: Infinity }}
                  className="absolute top-12 left-12 p-6 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/20 shadow-2xl max-w-[200px]"
                >
                  <p className="text-xs font-bold text-ocean-400 uppercase tracking-widest mb-4">
                    {t("site.home.crm.occupancy")}
                  </p>
                  <div className="h-24 w-full flex items-end gap-2">
                    {[40, 70, 50, 90, 60].map((h, i) => (
                      <div
                        key={i}
                        className="flex-1 bg-ocean-500/40 rounded-t-lg"
                        style={{ height: `${h}%` }}
                      />
                    ))}
                  </div>
                  <p className="mt-4 text-2xl font-black text-white">84%</p>
                </motion.div>

                <motion.div
                  animate={{ y: [0, 10, 0] }}
                  transition={{ duration: 6, repeat: Infinity }}
                  className="absolute bottom-12 right-12 p-6 rounded-2xl bg-navy-950/90 border border-white/10 shadow-2xl"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center">
                      <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse" />
                    </div>
                    <div>
                      <p className="text-white font-bold">
                        {t("site.home.crm.newBooking")}
                      </p>
                      <p className="text-xs text-navy-400">Marina del Sol</p>
                    </div>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Pricing Overview Section */}
      <section className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-ocean-100 rounded-full text-ocean-700 font-bold text-sm mb-6">
              <DollarSign className="w-4 h-4" />
              {t("site.home.pricing.badge")}
            </div>
            <h2 className="text-4xl font-bold text-navy-900 mb-4">
              {t("site.home.pricing.title")}
            </h2>
            <p className="text-lg text-navy-500 max-w-xl mx-auto">
              {t("site.home.pricing.subtitle")}
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6 mb-10">
            {(
              [
                {
                  id: "starter",
                  highlight: false,
                  features: ["slips", "calendar", "fee"],
                },
                {
                  id: "professional",
                  highlight: true,
                  features: ["slips", "calendar", "fee", "analytics"],
                },
                {
                  id: "enterprise",
                  highlight: false,
                  features: ["dashboard", "api", "manager"],
                },
              ] as const
            ).map((tier, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className={`rounded-2xl p-8 border transition-all duration-200 ${
                  tier.highlight
                    ? "bg-navy-900 border-ocean-500/40 shadow-xl shadow-ocean-500/20 scale-[1.04]"
                    : "bg-white border-navy-100 shadow-md shadow-navy-200/30"
                }`}
              >
                {tier.highlight && (
                  <div className="inline-flex items-center gap-1.5 bg-ocean-500/20 text-ocean-300 text-xs font-bold px-3 py-1 rounded-full mb-4">
                    <Star className="w-3 h-3" />{" "}
                    {t("site.home.pricing.recommended")}
                  </div>
                )}
                <p
                  className={`text-sm font-bold uppercase tracking-widest mb-3 ${
                    tier.highlight ? "text-ocean-400" : "text-navy-400"
                  }`}
                >
                  {t(`site.home.pricing.${tier.id}.name`)}
                </p>
                <div className="mb-6">
                  <span
                    className={`text-3xl font-black ${
                      tier.highlight ? "text-white" : "text-navy-900"
                    }`}
                  >
                    {t(`site.home.pricing.${tier.id}.price`)}
                  </span>
                  <span className="text-sm ml-2 text-navy-400">
                    {t(`site.home.pricing.${tier.id}.period`)}
                  </span>
                </div>
                <ul className="space-y-2.5">
                  {tier.features.map((f, fi) => (
                    <li
                      key={fi}
                      className={`flex items-center gap-2.5 text-sm ${
                        tier.highlight ? "text-navy-300" : "text-navy-500"
                      }`}
                    >
                      <Check
                        className={`w-4 h-4 shrink-0 ${
                          tier.highlight ? "text-ocean-400" : "text-ocean-500"
                        }`}
                      />
                      {t(`site.home.pricing.${tier.id}.features.${f}`)}
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center"
          >
            <Link
              to="/pricing"
              className="inline-flex items-center gap-2 text-navy-700 hover:text-ocean-600 font-bold transition-colors group"
            >
              {t("site.home.pricing.viewFull")}
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 sm:py-32 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-ocean" />
        <motion.div
          animate={{ x: [-100, 100], y: [-50, 50] }}
          transition={{ duration: 15, repeat: Infinity, repeatType: "mirror" }}
          className="absolute top-0 left-0 w-[500px] h-[500px] bg-white/5 rounded-full blur-3xl"
        />

        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
          >
            <h2 className="text-4xl md:text-6xl font-bold text-white mb-8">
              {t("site.home.cta.title")}
            </h2>
            <p className="text-2xl text-white/80 mb-12 max-w-2xl mx-auto font-medium">
              {t("site.home.cta.subtitle", {
                captains: numberFormat.format(10000),
              })}
            </p>

            <Button
              size="lg"
              className="bg-white text-ocean-600 hover:bg-navy-50 shadow-2xl px-12 py-8 text-xl font-bold rounded-2xl transition-all duration-300 hover:scale-110 active:scale-95 group"
              asChild
            >
              <Link to="/discover">
                {t("site.home.cta.button")}
                <ArrowRight className="w-6 h-6 ml-3 group-hover:translate-x-2 transition-transform" />
              </Link>
            </Button>
          </motion.div>
        </div>
      </section>
    </Layout>
  );
};

export default Index;
