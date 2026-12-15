import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import Layout from "@/components/Layout";
import { uploadCdnImages } from "@/lib/cdnUpload";
import {
  buildMarinaRegistrationPayload,
  marinaRegistrationPayloadIssues,
} from "@/lib/marinaRegistration";
import {
  clearHostOnboardingDraft,
  isMeaningfulOnboardingDraft,
  loadHostOnboardingDraft,
  saveHostOnboardingDraft,
  type HostOnboardingDraft,
} from "@/lib/hostOnboardingDraft";
import MetaHelmet from "@/components/MetaHelmet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchMarinaOnboardingInvite } from "@/store/slices/marinaOnboardingInviteSlice";
import {
  nextStep,
  prevStep,
  updateFormData,
  toggleAmenity,
  submitMarinaRegistration,
  resetOnboarding,
  hydrateOnboardingDraft,
  goToStep,
} from "@/store/slices/hostOnboardingSlice";
import {
  Anchor,
  MapPin,
  Building2,
  Waves,
  Zap,
  Droplets,
  Wifi,
  Fuel,
  ShowerHead,
  Shield,
  UtensilsCrossed,
  WashingMachine,
  ParkingCircle,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  User,
  Mail,
  Phone,
  Globe,
  DollarSign,
  Ruler,
  LocateFixed,
  Star,
  Sailboat,
  Ship,
  Lock,
  ArrowRight,
  Check,
  Building,
  Warehouse,
  ImageIcon,
  Upload,
  X,
  Layers,
  Loader2,
  Eye,
  FileCheck,
  AlertCircle,
  Sun,
  Droplet,
  Hexagon,
  Mountain,
  Flower2,
  CircleDot,
  Leaf,
  Shuffle,
  Sparkles,
} from "lucide-react";

// ─── constants ────────────────────────────────────────────────────────────────

const BUSINESS_TYPES = [
  {
    id: 1,
    label: "Full Service Marina",
    labelKey: "businessTypes.fullService.label",
    descriptionKey: "businessTypes.fullService.description",
    icon: Anchor,
    gradient: "from-ocean-500 to-ocean-700",
  },
  {
    id: 2,
    label: "Dry Storage Marina",
    labelKey: "businessTypes.dryStorage.label",
    descriptionKey: "businessTypes.dryStorage.description",
    icon: Warehouse,
    gradient: "from-purple-500 to-purple-700",
  },
  {
    id: 3,
    label: "Private Port",
    labelKey: "businessTypes.privatePort.label",
    descriptionKey: "businessTypes.privatePort.description",
    icon: Lock,
    gradient: "from-emerald-500 to-emerald-700",
  },
  {
    id: 4,
    label: "Yacht Club",
    labelKey: "businessTypes.yachtClub.label",
    descriptionKey: "businessTypes.yachtClub.description",
    icon: Star,
    gradient: "from-amber-500 to-amber-700",
  },
  {
    id: 5,
    label: "Harbor",
    labelKey: "businessTypes.harbor.label",
    descriptionKey: "businessTypes.harbor.description",
    icon: Sailboat,
    gradient: "from-teal-500 to-cyan-700",
  },
];

const AMENITIES = [
  { id: 1, labelKey: "amenities.electricity", icon: Zap },
  { id: 2, labelKey: "amenities.water", icon: Droplets },
  { id: 3, labelKey: "amenities.wifi", icon: Wifi },
  { id: 4, labelKey: "amenities.fuel", icon: Fuel },
  { id: 5, labelKey: "amenities.restrooms", icon: Building },
  { id: 6, labelKey: "amenities.showers", icon: ShowerHead },
  { id: 7, labelKey: "amenities.security", icon: Shield },
  { id: 8, labelKey: "amenities.restaurant", icon: UtensilsCrossed },
  { id: 9, labelKey: "amenities.laundry", icon: WashingMachine },
  { id: 10, labelKey: "amenities.parking", icon: ParkingCircle },
];

const SEABED_TYPES = [
  {
    id: 1,
    labelKey: "seabedTypes.sand",
    icon: Sun,
    iconColor: "text-amber-400",
    holding: "good",
    holdingColor: "text-green-400",
  },
  {
    id: 2,
    labelKey: "seabedTypes.mud",
    icon: Droplet,
    iconColor: "text-brown-400",
    holding: "excellent",
    holdingColor: "text-emerald-400",
  },
  {
    id: 3,
    labelKey: "seabedTypes.clay",
    icon: Hexagon,
    iconColor: "text-orange-400",
    holding: "excellent",
    holdingColor: "text-emerald-400",
  },
  {
    id: 4,
    labelKey: "seabedTypes.rock",
    icon: Mountain,
    iconColor: "text-slate-400",
    holding: "poor",
    holdingColor: "text-red-400",
  },
  {
    id: 5,
    labelKey: "seabedTypes.coral",
    icon: Flower2,
    iconColor: "text-pink-400",
    holding: "poor",
    holdingColor: "text-red-400",
  },
  {
    id: 6,
    labelKey: "seabedTypes.gravel",
    icon: CircleDot,
    iconColor: "text-stone-400",
    holding: "moderate",
    holdingColor: "text-yellow-400",
  },
  {
    id: 7,
    labelKey: "seabedTypes.weed",
    icon: Leaf,
    iconColor: "text-green-400",
    holding: "poor",
    holdingColor: "text-red-400",
  },
  {
    id: 8,
    labelKey: "seabedTypes.mixed",
    icon: Shuffle,
    iconColor: "text-purple-400",
    holding: "moderate",
    holdingColor: "text-yellow-400",
  },
];

const FEATURES = [
  { key: "has_fuel_dock" },
  { key: "has_pump_out" },
  { key: "has_haul_out" },
  { key: "has_boat_ramp" },
  { key: "has_dry_storage" },
  { key: "has_live_aboard" },
  { key: "accepts_transients" },
  { key: "accepts_megayachts" },
] as const;

const STEPS = [
  { number: 1, title: "Venue Type", titleKey: "steps.venueType" },
  { number: 2, title: "Basic Info", titleKey: "steps.basicInfo" },
  { number: 3, title: "Location", titleKey: "steps.location" },
  { number: 4, title: "Seabed", titleKey: "steps.seabed" },
  { number: 5, title: "Facilities", titleKey: "steps.facilities" },
  { number: 6, title: "Amenities", titleKey: "steps.amenities" },
  { number: 7, title: "Gallery", titleKey: "steps.gallery" },
  { number: 8, title: "Contact", titleKey: "steps.contact" },
  { number: 9, title: "Your Account", titleKey: "steps.account" },
  { number: 10, title: "Review", titleKey: "steps.review" },
];

// ─── Test data (localhost only) ──────────────────────────────────────────────

const IS_LOCALHOST =
  typeof window !== "undefined" &&
  (window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1");

const TEST_DATA = {
  business_type_id: 1,
  name: "Sunset Harbour Marina",
  description:
    "A premier full-service marina nestled in a sheltered bay, offering 120 wet slips, a fuel dock, and world-class amenities. We welcome boats from 20ft to 150ft and provide 24/7 security for your peace of mind.",
  price_per_day: "85",
  address: "1234 Marina Boulevard",
  city: "Miami",
  state: "Florida",
  country: "United States",
  postal_code: "33101",
  latitude: "25.774200",
  longitude: "-80.190300",
  seabed_type_id: 1,
  seabed_depth_meters: "12.5",
  seabed_description: "Sandy bottom with excellent visibility",
  seabed_notes: "Good anchor holding, easy retrieval",
  total_slips: "120",
  max_boat_length_meters: "46",
  max_boat_draft_meters: "3.5",
  has_fuel_dock: true,
  has_pump_out: true,
  has_haul_out: false,
  has_boat_ramp: true,
  has_dry_storage: false,
  has_live_aboard: true,
  accepts_transients: true,
  accepts_megayachts: true,
  contact_name: "Carlos Navarro",
  contact_email: "dock@sunsetharbour.com",
  contact_phone: "+1 305 555 0198",
  website_url: "https://sunsetharbour.com",
  host_name: "Felix Gomez",
  host_email: "tonatiuh.gom@gmail.com",
  host_phone: "+1 305 555 0100",
  company_name: "Sunset Harbour LLC",
  amenity_ids: [1, 2, 3, 4, 5, 6, 7, 10],
};

// ─── Yup schemas per step ─────────────────────────────────────────────────────

const v = (t: TFunction, key: string) => t(`site.becomeHost.validation.${key}`);

const makeStep2Schema = (t: TFunction) =>
  Yup.object({
    name: Yup.string().min(3, v(t, "minChars3")).required(v(t, "nameRequired")),
    description: Yup.string()
      .min(20, v(t, "descriptionMin"))
      .required(v(t, "descriptionRequired")),
    price_per_day: Yup.number()
      .typeError(v(t, "validNumber"))
      .positive(v(t, "positive"))
      .required(v(t, "priceRequired")),
  });

const makeStep3Schema = (t: TFunction) =>
  Yup.object({
    address: Yup.string().required(v(t, "addressRequired")),
    city: Yup.string().required(v(t, "cityRequired")),
    country: Yup.string().required(v(t, "countryRequired")),
    latitude: Yup.number()
      .typeError(v(t, "validLatitude"))
      .min(-90, v(t, "latitudeRange"))
      .max(90, v(t, "latitudeRange"))
      .required(v(t, "latitudeRequired")),
    longitude: Yup.number()
      .typeError(v(t, "validLongitude"))
      .min(-180, v(t, "longitudeRange"))
      .max(180, v(t, "longitudeRange"))
      .required(v(t, "longitudeRequired")),
  });

const makeStep5Schema = (t: TFunction) =>
  Yup.object({
    total_slips: Yup.number()
      .typeError(v(t, "validNumber"))
      .integer(v(t, "wholeNumber"))
      .min(1, v(t, "minOne"))
      .required(v(t, "totalSlipsRequired")),
  });

const makeStep8Schema = (t: TFunction) =>
  Yup.object({
    contact_name: Yup.string().required(v(t, "contactNameRequired")),
    contact_email: Yup.string()
      .email(v(t, "invalidEmail"))
      .required(v(t, "contactEmailRequired")),
  });

const makeStep9Schema = (t: TFunction) =>
  Yup.object({
    host_name: Yup.string().required(v(t, "yourNameRequired")),
    host_email: Yup.string()
      .email(v(t, "invalidEmail"))
      .required(v(t, "yourEmailRequired")),
  });

// ─── Wizard step animations ───────────────────────────────────────────────────

// Tracks pending File objects by their blob URL — avoids storing non-serializable
// data in Redux. Files are uploaded on final submit, not on selection.
const pendingFileMap = new Map<string, File>();

const slideVariants = {
  enter: (direction: number) => ({ x: direction > 0 ? 80 : -80, opacity: 0 }),
  center: { x: 0, opacity: 1, transition: { duration: 0.35, ease: "easeOut" } },
  exit: (direction: number) => ({
    x: direction > 0 ? -80 : 80,
    opacity: 0,
    transition: { duration: 0.25, ease: "easeIn" },
  }),
};

// ─── Component ────────────────────────────────────────────────────────────────

const BecomeHost = () => {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { currentStep, formData, submitting, submitted, error } =
    useAppSelector((state) => state.hostOnboarding);
  const [uploading, setUploading] = useState(false);
  const [imageUploadError, setImageUploadError] = useState<string | null>(null);
  const [pendingDraft, setPendingDraft] = useState<HostOnboardingDraft | null>(
    null,
  );
  const [draftHydrated, setDraftHydrated] = useState(false);
  const [searchParams] = useSearchParams();
  const inviteToken = searchParams.get("invite");
  const {
    invite,
    status: inviteStatus,
    token: loadedInviteToken,
  } = useAppSelector((state) => state.marinaOnboardingInvite);
  const invitePrefilledRef = useRef<string | null>(null);
  const directionRef = useRef(1);
  const prevStepRef = useRef(currentStep);

  useEffect(() => {
    directionRef.current = currentStep > prevStepRef.current ? 1 : -1;
    prevStepRef.current = currentStep;
  }, [currentStep]);

  useEffect(() => {
    if (submitted) window.scrollTo({ top: 0, behavior: "instant" });
  }, [submitted]);

  // Offer resume if a prior draft exists (don't auto-overwrite empty Redux).
  useEffect(() => {
    const draft = loadHostOnboardingDraft();
    if (isMeaningfulOnboardingDraft(draft)) {
      setPendingDraft(draft);
    }
    setDraftHydrated(true);
  }, []);

  // Link texted by DockNow's assistant: load what the person already told us.
  useEffect(() => {
    if (inviteToken && loadedInviteToken !== inviteToken) {
      void dispatch(fetchMarinaOnboardingInvite(inviteToken));
    }
  }, [dispatch, inviteToken, loadedInviteToken]);

  // Prefill empty fields only (never overwrite what they typed); claims go to the listing.
  useEffect(() => {
    if (!invite || inviteStatus !== "ready" || !inviteToken) return;
    if (invitePrefilledRef.current === inviteToken) return;
    invitePrefilledRef.current = inviteToken;
    if (invite.kind === "claim" && invite.marina) {
      navigate(`/discover/${invite.marina.slug}?claim=${encodeURIComponent(inviteToken)}`, { replace: true });
      return;
    }
    setPendingDraft(null);
    dispatch(
      updateFormData({
        name: formData.name || invite.marina_name,
        city: formData.city || invite.city || "",
        state: formData.state || invite.state || "",
        country: formData.country || invite.country || "",
        host_name: formData.host_name || invite.contact_name,
        host_email: formData.host_email || invite.contact_email || "",
        host_phone: formData.host_phone || invite.contact_phone || "",
        contact_name: formData.contact_name || invite.contact_name,
        contact_email: formData.contact_email || invite.contact_email || "",
        contact_phone: formData.contact_phone || invite.contact_phone || "",
      }),
    );
  }, [invite, inviteStatus, inviteToken, dispatch, navigate, formData]);

  // Autosave after hydrate decision (skip while resume banner is pending).
  useEffect(() => {
    if (!draftHydrated || pendingDraft || submitted) return;
    const id = window.setTimeout(() => {
      saveHostOnboardingDraft({ currentStep, formData });
    }, 400);
    return () => window.clearTimeout(id);
  }, [currentStep, formData, draftHydrated, pendingDraft, submitted]);

  const resumeDraft = () => {
    if (!pendingDraft) return;
    dispatch(
      hydrateOnboardingDraft({
        currentStep: pendingDraft.currentStep,
        formData: pendingDraft.formData,
      }),
    );
    setPendingDraft(null);
  };

  const discardDraft = () => {
    clearHostOnboardingDraft();
    setPendingDraft(null);
  };

  // Location auto-detect
  const handleDetectLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      dispatch(
        updateFormData({
          latitude: String(pos.coords.latitude.toFixed(6)),
          longitude: String(pos.coords.longitude.toFixed(6)),
        }),
      );
    });
  };

  const goNext = () => {
    dispatch(nextStep());
  };

  const goBack = () => {
    dispatch(prevStep());
  };

  const handleSubmit = async () => {
    setUploading(true);
    setImageUploadError(null);
    const fd = formData;

    // ── Upload any pending local files before submitting ──────────────────────
    let finalCoverUrl = fd.cover_image_url;
    let finalGalleryUrls = [...(fd.gallery_image_urls ?? [])];

    const hasPendingCover =
      fd.cover_image_url && pendingFileMap.has(fd.cover_image_url);
    const pendingGalleryIndexes = finalGalleryUrls
      .map((url, i) => (pendingFileMap.has(url) ? i : -1))
      .filter((i) => i !== -1);

    if (hasPendingCover || pendingGalleryIndexes.length > 0) {
      const tempId = fd.temp_upload_id || `marina-temp-${Date.now()}`;
      dispatch(updateFormData({ temp_upload_id: tempId }));

      try {
        const uploaded = await uploadCdnImages({
          entityId: tempId,
          mainImage: hasPendingCover
            ? pendingFileMap.get(fd.cover_image_url!)
            : undefined,
          extraImages: pendingGalleryIndexes.map(
            (i) => pendingFileMap.get(finalGalleryUrls[i])!,
          ),
        });
        if (hasPendingCover && uploaded.mainImage?.url) {
          finalCoverUrl = uploaded.mainImage.url;
        }
        pendingGalleryIndexes.forEach((idx, j) => {
          if (uploaded.extraImages[j]?.url) {
            finalGalleryUrls[idx] = uploaded.extraImages[j].url;
          }
        });
        pendingFileMap.forEach((_, url) => URL.revokeObjectURL(url));
        pendingFileMap.clear();
      } catch (error) {
        setUploading(false);
        setImageUploadError(
          error instanceof Error
            ? error.message
            : t("site.becomeHost.errors.uploadFailed"),
        );
        return;
      }
    }

    setUploading(false);
    const payload = buildMarinaRegistrationPayload(fd, {
      cover_image_url: finalCoverUrl || undefined,
      gallery_image_urls:
        finalGalleryUrls.length > 0 ? finalGalleryUrls : undefined,
      temp_upload_id: fd.temp_upload_id || undefined,
    });
    const issues = marinaRegistrationPayloadIssues(payload);
    if (issues.length > 0) {
      setImageUploadError(
        issues.includes("cover_image_unresolved") ||
          issues.includes("gallery_unresolved")
          ? t("site.becomeHost.errors.waitForUploads")
          : t("site.becomeHost.errors.completeRequired"),
      );
      return;
    }
    void dispatch(
      submitMarinaRegistration(
        inviteToken && inviteStatus === "ready"
          ? { ...payload, onboarding_invite: inviteToken }
          : payload,
      ),
    );
  };

  const progressPercent = Math.round(
    ((currentStep - 1) / (STEPS.length - 1)) * 100,
  );

  const handleFillTestData = () => {
    const { amenity_ids, ...rest } = TEST_DATA;
    dispatch(updateFormData(rest));
    // Reset amenities then add test ones
    dispatch(updateFormData({ amenity_ids: [] }));
    amenity_ids.forEach((id) => dispatch(toggleAmenity(id)));
    dispatch(goToStep(1));
  };

  if (submitted) {
    return (
      <Layout>
        <MetaHelmet
          title={t("site.becomeHost.success.metaTitle")}
          description={t("site.becomeHost.success.metaDescription")}
          url={typeof window !== "undefined" ? window.location.href : ""}
        />
        <section className="min-h-screen bg-gradient-to-br from-navy-950 via-navy-900 to-ocean-950 flex items-center justify-center px-4 py-24">
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="max-w-xl w-full text-center"
          >
            {/* Success icon */}
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
              className="w-28 h-28 mx-auto mb-8 relative"
            >
              <div className="absolute inset-0 rounded-full bg-gradient-to-br from-ocean-400 to-ocean-600 animate-pulse opacity-30 blur-xl" />
              <div className="relative w-full h-full rounded-full bg-gradient-to-br from-ocean-400 to-ocean-600 flex items-center justify-center shadow-[0_0_60px_rgba(14,165,233,0.5)]">
                <CheckCircle2 className="w-12 h-12 text-white" />
              </div>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-4xl md:text-5xl font-bold text-white mb-4"
            >
              {t("site.becomeHost.success.title")}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="text-xl text-navy-300 mb-4 leading-relaxed"
            >
              {t("site.becomeHost.success.body")}
            </motion.p>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="text-navy-400 mb-10 leading-relaxed"
            >
              {t("site.becomeHost.success.reviewBefore")}{" "}
              <span className="text-ocean-400 font-semibold">
                {t("site.becomeHost.success.businessDays")}
              </span>
              {t("site.becomeHost.success.reviewAfter")}
            </motion.p>

            {/* Info cards */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="grid grid-cols-3 gap-4 mb-10"
            >
              {[
                {
                  icon: Mail,
                  label: t("site.becomeHost.success.inboxTitle"),
                  sub: t("site.becomeHost.success.inboxSub"),
                },
                {
                  icon: Shield,
                  label: t("site.becomeHost.success.reviewTitle"),
                  sub: t("site.becomeHost.success.businessDays"),
                },
                {
                  icon: CheckCircle2,
                  label: t("site.becomeHost.success.liveTitle"),
                  sub: t("site.becomeHost.success.liveSub"),
                },
              ].map((item, i) => (
                <div
                  key={i}
                  className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center"
                >
                  <div className="w-10 h-10 bg-ocean-500/20 rounded-xl flex items-center justify-center mx-auto mb-3">
                    <item.icon className="w-5 h-5 text-ocean-400" />
                  </div>
                  <p className="text-white text-sm font-semibold">
                    {item.label}
                  </p>
                  <p className="text-navy-400 text-xs mt-1">{item.sub}</p>
                </div>
              ))}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
              className="flex flex-col sm:flex-row gap-4 justify-center"
            >
              <Button
                onClick={() => {
                  dispatch(resetOnboarding());
                  navigate("/");
                }}
                className="bg-gradient-to-r from-ocean-500 to-ocean-600 hover:from-ocean-600 hover:to-ocean-700 text-white px-8 py-3 rounded-xl font-bold text-base border-none shadow-xl shadow-ocean-500/20 flex items-center gap-2"
              >
                {t("site.becomeHost.success.backHome")}{" "}
                <ArrowRight className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                asChild
                className="border-white/20 text-white hover:bg-white/10 px-8 py-3 rounded-xl font-bold text-primary"
              >
                <Link to="/discover">
                  {t("site.becomeHost.success.explore")}
                </Link>
              </Button>
            </motion.div>
          </motion.div>
        </section>
      </Layout>
    );
  }

  return (
    <Layout>
      <MetaHelmet
        title={t("site.becomeHost.metaTitle")}
        description={t("site.becomeHost.metaDescription")}
        url={typeof window !== "undefined" ? window.location.href : ""}
      />

      {inviteToken && (inviteStatus === "ready" || inviteStatus === "invalid") ? (
        <div
          className="border-b border-ocean-500/30 bg-ocean-950/80 px-4 py-3 text-sm text-white backdrop-blur"
          data-testid="onboarding-invite-banner"
        >
          <div className="mx-auto flex max-w-4xl items-start gap-3">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-ocean-300" />
            <div>
              <p className="font-semibold">
                {inviteStatus === "ready"
                  ? t("common.onboarding.inviteBannerTitle", {
                      name: (invite?.contact_name || "").split(" ")[0],
                    })
                  : t("common.onboarding.inviteExpiredTitle")}
              </p>
              <p className="text-xs text-navy-200 mt-0.5">
                {inviteStatus === "ready"
                  ? t("common.onboarding.inviteBannerBody")
                  : t("common.onboarding.inviteExpiredBody")}
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {pendingDraft ? (
        <div className="border-b border-ocean-500/30 bg-ocean-950/80 px-4 py-3 text-sm text-white backdrop-blur">
          <div className="mx-auto flex max-w-4xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-semibold">
                {t("common.onboarding.draftBannerTitle")}
              </p>
              <p className="text-xs text-navy-200 mt-0.5">
                {t("common.onboarding.draftBannerBody", {
                  step: pendingDraft.currentStep,
                })}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="border-white/20 bg-transparent text-white hover:bg-white/10"
                onClick={discardDraft}
              >
                {t("common.onboarding.draftDiscard")}
              </Button>
              <Button
                type="button"
                size="sm"
                className="bg-ocean-500 text-white hover:bg-ocean-600"
                onClick={resumeDraft}
              >
                {t("common.onboarding.draftResume")}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Hero banner */}
      <section className="relative bg-gradient-to-br from-navy-950 via-navy-900 to-ocean-950 pt-24 pb-0 overflow-hidden">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 60, repeat: Infinity, ease: "linear" }}
          className="absolute -top-40 -right-40 w-[600px] h-[600px] bg-ocean-500/5 rounded-full blur-[80px] pointer-events-none"
        />
        <motion.div
          animate={{ rotate: -360 }}
          transition={{ duration: 80, repeat: Infinity, ease: "linear" }}
          className="absolute -bottom-40 -left-40 w-[500px] h-[500px] bg-purple-500/5 rounded-full blur-[80px] pointer-events-none"
        />

        <div className="max-w-4xl mx-auto px-4 sm:px-6 pb-16 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-ocean-500/10 border border-ocean-500/20 rounded-full text-ocean-400 font-semibold text-sm mb-6">
              <Anchor className="w-4 h-4" />
              {t("site.becomeHost.heroBadge")}
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
              {t("site.becomeHost.heroTitleBefore")}{" "}
              <span className="bg-gradient-to-r from-ocean-400 to-ocean-200 bg-clip-text text-transparent">
                {t("site.becomeHost.heroTitleHighlight")}
              </span>{" "}
              {t("site.becomeHost.heroTitleAfter")}
            </h1>
            <p className="text-lg text-navy-300 max-w-2xl mx-auto">
              {t("site.becomeHost.heroSubtitle")}
            </p>

            {IS_LOCALHOST && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.3 }}
                className="mt-5"
              >
                <button
                  type="button"
                  onClick={handleFillTestData}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 hover:border-amber-400/60 text-amber-400 hover:text-amber-300 rounded-full text-xs font-bold uppercase tracking-wider transition-all duration-200"
                >
                  <Zap className="w-3.5 h-3.5" />
                  {t("site.becomeHost.fillTestData")}
                </button>
              </motion.div>
            )}
          </motion.div>

          {/* Step progress */}
          <div className="mb-10">
            {/* Bar */}
            <div className="relative h-2 bg-white/10 rounded-full mb-6 overflow-hidden">
              <motion.div
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-ocean-500 to-ocean-300 rounded-full"
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.4, ease: "easeOut" }}
              />
            </div>

            {/* Step pills */}
            <div className="flex items-center justify-between gap-1 overflow-x-auto pb-1">
              {STEPS.map((step) => {
                const done = currentStep > step.number;
                const active = currentStep === step.number;
                return (
                  <div
                    key={step.number}
                    className="flex flex-col items-center gap-1.5 min-w-[52px]"
                  >
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
                        done
                          ? "bg-ocean-500 text-white shadow-[0_0_15px_rgba(14,165,233,0.5)]"
                          : active
                            ? "bg-ocean-500/20 border-2 border-ocean-500 text-ocean-400"
                            : "bg-white/5 border border-white/20 text-navy-400"
                      }`}
                    >
                      {done ? <Check className="w-4 h-4" /> : step.number}
                    </div>
                    <span
                      className={`text-[10px] font-medium whitespace-nowrap transition-colors ${
                        active
                          ? "text-ocean-400"
                          : done
                            ? "text-ocean-500"
                            : "text-navy-500"
                      }`}
                    >
                      {t(`site.becomeHost.${step.titleKey}`, {
                        defaultValue: step.title,
                      })}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Wizard card */}
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-[2rem] overflow-hidden shadow-[0_30px_80px_rgba(0,0,0,0.4)]">
            <AnimatePresence custom={directionRef.current} mode="wait">
              <motion.div
                key={currentStep}
                custom={directionRef.current}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                className="p-8 md:p-12"
              >
                {currentStep === 1 && (
                  <Step1VenueType
                    value={formData.business_type_id}
                    onChange={(id) =>
                      dispatch(updateFormData({ business_type_id: id }))
                    }
                    onNext={goNext}
                  />
                )}
                {currentStep === 2 && (
                  <Step2BasicInfo
                    data={formData}
                    onChange={(vals) => dispatch(updateFormData(vals))}
                    onNext={goNext}
                    onBack={goBack}
                  />
                )}
                {currentStep === 3 && (
                  <Step3Location
                    data={formData}
                    onChange={(vals) => dispatch(updateFormData(vals))}
                    onDetectLocation={handleDetectLocation}
                    onNext={goNext}
                    onBack={goBack}
                  />
                )}
                {currentStep === 4 && (
                  <Step4Seabed
                    data={formData}
                    onChange={(vals) => dispatch(updateFormData(vals))}
                    onNext={goNext}
                    onBack={goBack}
                  />
                )}
                {currentStep === 5 && (
                  <Step5Facilities
                    data={formData}
                    onChange={(vals) => dispatch(updateFormData(vals))}
                    onNext={goNext}
                    onBack={goBack}
                  />
                )}
                {currentStep === 6 && (
                  <Step6Amenities
                    selectedIds={formData.amenity_ids}
                    onToggle={(id) => dispatch(toggleAmenity(id))}
                    onNext={goNext}
                    onBack={goBack}
                  />
                )}
                {currentStep === 7 && (
                  <Step7Gallery
                    data={formData}
                    onChange={(vals) => dispatch(updateFormData(vals))}
                    onNext={goNext}
                    onBack={goBack}
                  />
                )}
                {currentStep === 8 && (
                  <Step8Contact
                    data={formData}
                    onChange={(vals) => dispatch(updateFormData(vals))}
                    onNext={goNext}
                    onBack={goBack}
                  />
                )}
                {currentStep === 9 && (
                  <Step9HostAccount
                    data={formData}
                    onChange={(vals) => dispatch(updateFormData(vals))}
                    onBack={goBack}
                    onNext={goNext}
                  />
                )}
                {currentStep === 10 && (
                  <Step10Review
                    data={formData}
                    onBack={goBack}
                    onSubmit={handleSubmit}
                    submitting={uploading || submitting}
                    error={imageUploadError || error}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>
    </Layout>
  );
};

// ─── Step components ──────────────────────────────────────────────────────────

function StepHeader({
  title,
  subtitle,
  icon: Icon,
  optional = false,
}: {
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  optional?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div className="mb-8">
      <div className="flex items-center gap-3 mb-3">
        <div className="w-10 h-10 rounded-xl bg-ocean-500/20 flex items-center justify-center">
          <Icon className="w-5 h-5 text-ocean-400" />
        </div>
        <h2 className="text-2xl md:text-3xl font-bold text-white">{title}</h2>
        {optional && (
          <span className="text-xs font-semibold text-navy-400 bg-white/5 border border-white/10 px-2 py-0.5 rounded-full">
            {t("site.becomeHost.optional")}
          </span>
        )}
      </div>
      <p className="text-navy-300 ml-13">{subtitle}</p>
    </div>
  );
}

function NavButtons({
  onBack,
  onNext,
  onSubmit,
  nextLabel,
  nextDisabled = false,
  submitting = false,
  hideBack = false,
}: {
  onBack?: () => void;
  onNext?: () => void;
  onSubmit?: () => void;
  nextLabel?: string;
  nextDisabled?: boolean;
  submitting?: boolean;
  hideBack?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 mt-8 pt-6 border-t border-white/10">
      {!hideBack && onBack ? (
        <Button
          type="button"
          onClick={onBack}
          variant="ghost"
          className="text-navy-300 hover:text-white hover:bg-white/10 rounded-xl px-6 py-3 flex items-center gap-2"
        >
          <ChevronLeft className="w-4 h-4" /> {t("site.becomeHost.nav.back")}
        </Button>
      ) : (
        <span />
      )}

      {onNext && (
        <Button
          type="button"
          onClick={onNext}
          disabled={nextDisabled}
          className="bg-gradient-to-r from-ocean-500 to-ocean-600 hover:from-ocean-600 hover:to-ocean-700 text-white px-8 py-3 rounded-xl font-bold border-none shadow-lg shadow-ocean-500/20 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {nextLabel ?? t("site.becomeHost.nav.continue")}{" "}
          <ChevronRight className="w-4 h-4" />
        </Button>
      )}

      {onSubmit && (
        <Button
          onClick={onSubmit}
          disabled={submitting || nextDisabled}
          className="bg-gradient-to-r from-ocean-500 to-ocean-600 hover:from-ocean-600 hover:to-ocean-700 text-white px-8 py-3 rounded-xl font-bold border-none shadow-lg shadow-ocean-500/20 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {submitting ? (
            <>
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                className="w-4 h-4 border-2 border-white border-t-transparent rounded-full"
              />
              {t("site.becomeHost.nav.submitting")}
            </>
          ) : (
            <>
              {t("site.becomeHost.nav.submit")}{" "}
              <CheckCircle2 className="w-4 h-4" />
            </>
          )}
        </Button>
      )}
    </div>
  );
}

// Step 1 - Venue Type
function Step1VenueType({
  value,
  onChange,
  onNext,
}: {
  value: number;
  onChange: (id: number) => void;
  onNext: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div>
      <StepHeader
        icon={Ship}
        title={t("site.becomeHost.step1.title")}
        subtitle={t("site.becomeHost.step1.subtitle")}
      />

      <div className="grid sm:grid-cols-2 gap-4">
        {BUSINESS_TYPES.map((bt) => {
          const Icon = bt.icon;
          const selected = value === bt.id;
          return (
            <motion.button
              key={bt.id}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onChange(bt.id)}
              className={`relative p-6 rounded-2xl border text-left transition-all duration-200 group ${
                selected
                  ? "border-ocean-500 bg-ocean-500/10 shadow-[0_0_30px_rgba(14,165,233,0.2)]"
                  : "border-white/10 bg-white/5 hover:border-white/20 hover:bg-white/10"
              }`}
            >
              {selected && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute top-4 right-4 w-6 h-6 bg-ocean-500 rounded-full flex items-center justify-center"
                >
                  <Check className="w-3.5 h-3.5 text-white" />
                </motion.div>
              )}
              <div
                className={`w-12 h-12 rounded-xl bg-gradient-to-br ${bt.gradient} flex items-center justify-center mb-4 shadow-lg`}
              >
                <Icon className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-white font-bold text-lg mb-1">
                {t(`site.becomeHost.${bt.labelKey}`, {
                  defaultValue: bt.label,
                })}
              </h3>
              <p className="text-navy-400 text-sm">
                {t(`site.becomeHost.${bt.descriptionKey}`)}
              </p>
            </motion.button>
          );
        })}
      </div>

      <NavButtons onNext={onNext} hideBack />
    </div>
  );
}

// Step 2 - Basic Info
function Step2BasicInfo({
  data,
  onChange,
  onNext,
  onBack,
}: {
  data: any;
  onChange: (v: any) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  const formik = useFormik({
    initialValues: {
      name: data.name,
      description: data.description,
      price_per_day: data.price_per_day,
    },
    validationSchema: makeStep2Schema(t),
    onSubmit: (values) => {
      onChange(values);
      onNext();
    },
    enableReinitialize: false,
  });

  return (
    <form onSubmit={formik.handleSubmit}>
      <StepHeader
        icon={Building2}
        title={t("site.becomeHost.step2.title")}
        subtitle={t("site.becomeHost.step2.subtitle")}
      />

      <div className="space-y-6">
        <div>
          <label className="block text-sm font-semibold text-navy-200 mb-2">
            {t("site.becomeHost.step2.nameLabel")}{" "}
            <span className="text-red-400">*</span>
          </label>
          <Input
            name="name"
            placeholder={t("site.becomeHost.step2.namePlaceholder")}
            value={formik.values.name}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            className="bg-white/5 border-white/20 text-white placeholder:text-navy-500 h-12 rounded-xl focus-visible:ring-ocean-500"
          />
          {formik.touched.name && formik.errors.name && (
            <p className="text-red-400 text-xs mt-1">
              {String(formik.errors.name)}
            </p>
          )}
        </div>

        <div>
          <label className="block text-sm font-semibold text-navy-200 mb-2">
            {t("site.becomeHost.step2.descriptionLabel")}{" "}
            <span className="text-red-400">*</span>
          </label>
          <Textarea
            name="description"
            placeholder={t("site.becomeHost.step2.descriptionPlaceholder")}
            value={formik.values.description}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            rows={5}
            className="bg-white/5 border-white/20 text-white placeholder:text-navy-500 rounded-xl focus-visible:ring-ocean-500 resize-none"
          />
          {formik.touched.description && formik.errors.description && (
            <p className="text-red-400 text-xs mt-1">
              {String(formik.errors.description)}
            </p>
          )}
        </div>

        <div>
          <label className="block text-sm font-semibold text-navy-200 mb-2">
            {t("site.becomeHost.step2.priceLabel")}{" "}
            <span className="text-red-400">*</span>
          </label>
          <div className="relative">
            <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400 w-4 h-4" />
            <Input
              name="price_per_day"
              type="number"
              min="0"
              step="0.01"
              placeholder={t("site.becomeHost.step2.pricePlaceholder")}
              value={formik.values.price_per_day}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              className="pl-10 bg-white/5 border-white/20 text-white placeholder:text-navy-500 h-12 rounded-xl focus-visible:ring-ocean-500"
            />
          </div>
          {formik.touched.price_per_day && formik.errors.price_per_day && (
            <p className="text-red-400 text-xs mt-1">
              {String(formik.errors.price_per_day)}
            </p>
          )}
        </div>
      </div>

      <NavButtons onBack={onBack} onNext={() => formik.handleSubmit()} />
    </form>
  );
}

// Step 3 - Location
function Step3Location({
  data,
  onChange,
  onDetectLocation,
  onNext,
  onBack,
}: {
  data: any;
  onChange: (v: any) => void;
  onDetectLocation: () => void;
  onNext: () => void;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  const formik = useFormik({
    initialValues: {
      address: data.address,
      city: data.city,
      state: data.state,
      country: data.country,
      postal_code: data.postal_code,
      latitude: data.latitude,
      longitude: data.longitude,
    },
    validationSchema: makeStep3Schema(t),
    onSubmit: (values) => {
      onChange(values);
      onNext();
    },
  });

  return (
    <form onSubmit={formik.handleSubmit}>
      <StepHeader
        icon={MapPin}
        title={t("site.becomeHost.step3.title")}
        subtitle={t("site.becomeHost.step3.subtitle")}
      />

      <div className="space-y-5">
        <div>
          <label className="block text-sm font-semibold text-navy-200 mb-2">
            {t("site.becomeHost.step3.addressLabel")}{" "}
            <span className="text-red-400">*</span>
          </label>
          <Input
            name="address"
            placeholder={t("site.becomeHost.step3.addressPlaceholder")}
            value={formik.values.address}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            className="bg-white/5 border-white/20 text-white placeholder:text-navy-500 h-12 rounded-xl focus-visible:ring-ocean-500"
          />
          {formik.touched.address && formik.errors.address && (
            <p className="text-red-400 text-xs mt-1">
              {String(formik.errors.address)}
            </p>
          )}
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-navy-200 mb-2">
              {t("site.becomeHost.step3.cityLabel")}{" "}
              <span className="text-red-400">*</span>
            </label>
            <Input
              name="city"
              placeholder={t("site.becomeHost.step3.cityPlaceholder")}
              value={formik.values.city}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              className="bg-white/5 border-white/20 text-white placeholder:text-navy-500 h-12 rounded-xl focus-visible:ring-ocean-500"
            />
            {formik.touched.city && formik.errors.city && (
              <p className="text-red-400 text-xs mt-1">
                {String(formik.errors.city)}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-navy-200 mb-2">
              {t("site.becomeHost.step3.stateLabel")}
            </label>
            <Input
              name="state"
              placeholder={t("site.becomeHost.step3.statePlaceholder")}
              value={formik.values.state}
              onChange={formik.handleChange}
              className="bg-white/5 border-white/20 text-white placeholder:text-navy-500 h-12 rounded-xl focus-visible:ring-ocean-500"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-navy-200 mb-2">
              {t("site.becomeHost.step3.countryLabel")}{" "}
              <span className="text-red-400">*</span>
            </label>
            <Input
              name="country"
              placeholder={t("site.becomeHost.step3.countryPlaceholder")}
              value={formik.values.country}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              className="bg-white/5 border-white/20 text-white placeholder:text-navy-500 h-12 rounded-xl focus-visible:ring-ocean-500"
            />
            {formik.touched.country && formik.errors.country && (
              <p className="text-red-400 text-xs mt-1">
                {String(formik.errors.country)}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-navy-200 mb-2">
              {t("site.becomeHost.step3.postalLabel")}
            </label>
            <Input
              name="postal_code"
              placeholder="33139"
              value={formik.values.postal_code}
              onChange={formik.handleChange}
              className="bg-white/5 border-white/20 text-white placeholder:text-navy-500 h-12 rounded-xl focus-visible:ring-ocean-500"
            />
          </div>
        </div>

        {/* Coordinates */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-semibold text-navy-200">
              {t("site.becomeHost.step3.coordsLabel")}{" "}
              <span className="text-red-400">*</span>
            </label>
            <button
              type="button"
              onClick={() => {
                onDetectLocation();
                // Values will be updated in store; we need to update formik too
                if (navigator.geolocation) {
                  navigator.geolocation.getCurrentPosition((pos) => {
                    formik.setFieldValue(
                      "latitude",
                      String(pos.coords.latitude.toFixed(6)),
                    );
                    formik.setFieldValue(
                      "longitude",
                      String(pos.coords.longitude.toFixed(6)),
                    );
                  });
                }
              }}
              className="flex items-center gap-1.5 text-xs text-ocean-400 hover:text-ocean-300 font-semibold transition-colors"
            >
              <LocateFixed className="w-3.5 h-3.5" />
              {t("site.becomeHost.step3.useMyLocation")}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Input
                name="latitude"
                placeholder="25.761681"
                value={formik.values.latitude}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                className="bg-white/5 border-white/20 text-white placeholder:text-navy-500 h-12 rounded-xl focus-visible:ring-ocean-500"
              />
              <p className="text-navy-500 text-xs mt-1">
                {t("site.becomeHost.step3.latitude")}
              </p>
              {formik.touched.latitude && formik.errors.latitude && (
                <p className="text-red-400 text-xs">
                  {String(formik.errors.latitude)}
                </p>
              )}
            </div>
            <div>
              <Input
                name="longitude"
                placeholder="-80.191788"
                value={formik.values.longitude}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                className="bg-white/5 border-white/20 text-white placeholder:text-navy-500 h-12 rounded-xl focus-visible:ring-ocean-500"
              />
              <p className="text-navy-500 text-xs mt-1">
                {t("site.becomeHost.step3.longitude")}
              </p>
              {formik.touched.longitude && formik.errors.longitude && (
                <p className="text-red-400 text-xs">
                  {String(formik.errors.longitude)}
                </p>
              )}
            </div>
          </div>
          <p className="text-navy-500 text-xs mt-2">
            {t("site.becomeHost.step3.coordsHintBefore")}{" "}
            <a
              href="https://maps.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-ocean-400 hover:underline"
            >
              Google Maps
            </a>{" "}
            {t("site.becomeHost.step3.coordsHintAfter")}
          </p>
        </div>
      </div>

      <NavButtons onBack={onBack} onNext={() => formik.handleSubmit()} />
    </form>
  );
}

// Step 4 - Seabed (optional)
function Step4Seabed({
  data,
  onChange,
  onNext,
  onBack,
}: {
  data: any;
  onChange: (v: any) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  const selected = data.seabed_type_id as number;
  const hasSelection = selected > 0;

  const handleSelect = (id: number) => {
    onChange({ seabed_type_id: selected === id ? 0 : id });
  };

  return (
    <div>
      <StepHeader
        icon={Layers}
        title={t("site.becomeHost.step4.title")}
        subtitle={t("site.becomeHost.step4.subtitle")}
        optional
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {SEABED_TYPES.map((sb) => {
          const isActive = selected === sb.id;
          const SbIcon = sb.icon;
          return (
            <button
              key={sb.id}
              type="button"
              onClick={() => handleSelect(sb.id)}
              className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all duration-200 ${
                isActive
                  ? "border-ocean-400 bg-ocean-500/20 shadow-lg shadow-ocean-900/30"
                  : "border-white/10 bg-white/5 hover:border-white/25 hover:bg-white/10"
              }`}
            >
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center ${isActive ? "bg-ocean-500/30" : "bg-white/8"}`}
              >
                <SbIcon
                  className={`w-5 h-5 ${isActive ? "text-ocean-300" : sb.iconColor}`}
                />
              </div>
              <span
                className={`text-sm font-semibold ${isActive ? "text-white" : "text-navy-200"}`}
              >
                {t(`site.becomeHost.${sb.labelKey}`)}
              </span>
              <span className={`text-xs font-medium ${sb.holdingColor}`}>
                {t(`site.becomeHost.holding.${sb.holding}`)}
              </span>
            </button>
          );
        })}
      </div>

      <AnimatePresence>
        {hasSelection && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="space-y-4 pt-2 pb-2">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-navy-200 mb-2">
                    {t("site.becomeHost.step4.depthLabel")}
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    placeholder={t("site.becomeHost.step4.depthPlaceholder")}
                    value={data.seabed_depth_meters}
                    onChange={(e) =>
                      onChange({ seabed_depth_meters: e.target.value })
                    }
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-navy-400 focus:outline-none focus:border-ocean-400 focus:ring-1 focus:ring-ocean-400 transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-navy-200 mb-2">
                    {t("site.becomeHost.step4.descriptionLabel")}
                  </label>
                  <input
                    type="text"
                    placeholder={t(
                      "site.becomeHost.step4.descriptionPlaceholder",
                    )}
                    value={data.seabed_description}
                    onChange={(e) =>
                      onChange({ seabed_description: e.target.value })
                    }
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-navy-400 focus:outline-none focus:border-ocean-400 focus:ring-1 focus:ring-ocean-400 transition-colors"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-navy-200 mb-2">
                  {t("site.becomeHost.step4.notesLabel")}
                </label>
                <textarea
                  rows={2}
                  placeholder={t("site.becomeHost.step4.notesPlaceholder")}
                  value={data.seabed_notes}
                  onChange={(e) => onChange({ seabed_notes: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-navy-400 focus:outline-none focus:border-ocean-400 focus:ring-1 focus:ring-ocean-400 transition-colors resize-none"
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <NavButtons onBack={onBack} onNext={onNext} />
    </div>
  );
}

// Step 5 - Facilities
function Step5Facilities({
  data,
  onChange,
  onNext,
  onBack,
}: {
  data: any;
  onChange: (v: any) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  const formik = useFormik({
    initialValues: {
      total_slips: data.total_slips,
      max_boat_length_meters: data.max_boat_length_meters,
      max_boat_draft_meters: data.max_boat_draft_meters,
    },
    validationSchema: makeStep5Schema(t),
    onSubmit: (values) => {
      onChange(values);
      onNext();
    },
  });

  const featureValues: Record<string, boolean> = {
    has_fuel_dock: data.has_fuel_dock,
    has_pump_out: data.has_pump_out,
    has_haul_out: data.has_haul_out,
    has_boat_ramp: data.has_boat_ramp,
    has_dry_storage: data.has_dry_storage,
    has_live_aboard: data.has_live_aboard,
    accepts_transients: data.accepts_transients,
    accepts_megayachts: data.accepts_megayachts,
  };

  return (
    <form onSubmit={formik.handleSubmit}>
      <StepHeader
        icon={Ruler}
        title={t("site.becomeHost.step5.title")}
        subtitle={t("site.becomeHost.step5.subtitle")}
      />

      <div className="space-y-6">
        {/* Slip counts & sizes */}
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-semibold text-navy-200 mb-2">
              {t("site.becomeHost.step5.totalSlipsLabel")}{" "}
              <span className="text-red-400">*</span>
            </label>
            <Input
              name="total_slips"
              type="number"
              min="1"
              placeholder={t("site.becomeHost.step5.totalSlipsPlaceholder")}
              value={formik.values.total_slips}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              className="bg-white/5 border-white/20 text-white placeholder:text-navy-500 h-12 rounded-xl focus-visible:ring-ocean-500"
            />
            {formik.touched.total_slips && formik.errors.total_slips && (
              <p className="text-red-400 text-xs mt-1">
                {String(formik.errors.total_slips)}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-navy-200 mb-2">
              {t("site.becomeHost.step5.maxLengthLabel")}
            </label>
            <Input
              name="max_boat_length_meters"
              type="number"
              min="0"
              step="0.1"
              placeholder={t("site.becomeHost.step5.maxLengthPlaceholder")}
              value={formik.values.max_boat_length_meters}
              onChange={formik.handleChange}
              className="bg-white/5 border-white/20 text-white placeholder:text-navy-500 h-12 rounded-xl focus-visible:ring-ocean-500"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-navy-200 mb-2">
              {t("site.becomeHost.step5.maxDraftLabel")}
            </label>
            <Input
              name="max_boat_draft_meters"
              type="number"
              min="0"
              step="0.1"
              placeholder={t("site.becomeHost.step5.maxDraftPlaceholder")}
              value={formik.values.max_boat_draft_meters}
              onChange={formik.handleChange}
              className="bg-white/5 border-white/20 text-white placeholder:text-navy-500 h-12 rounded-xl focus-visible:ring-ocean-500"
            />
          </div>
        </div>

        {/* Feature toggles */}
        <div>
          <label className="block text-sm font-semibold text-navy-200 mb-3">
            {t("site.becomeHost.step5.featuresLabel")}
          </label>
          <div className="grid sm:grid-cols-2 gap-3">
            {FEATURES.map((feat) => {
              const active = featureValues[feat.key];
              return (
                <button
                  type="button"
                  key={feat.key}
                  onClick={() => onChange({ [feat.key]: !active })}
                  className={`flex items-center gap-3 p-4 rounded-xl border text-left transition-all duration-200 ${
                    active
                      ? "border-ocean-500/60 bg-ocean-500/10 text-white"
                      : "border-white/10 bg-white/5 text-navy-400 hover:border-white/20"
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors ${
                      active
                        ? "border-ocean-500 bg-ocean-500"
                        : "border-white/30"
                    }`}
                  >
                    {active && <Check className="w-3 h-3 text-white" />}
                  </div>
                  <span className="text-sm font-medium">
                    {t(`site.becomeHost.features.${feat.key}`)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <NavButtons onBack={onBack} onNext={() => formik.handleSubmit()} />
    </form>
  );
}

// Step 6 - Amenities
function Step6Amenities({
  selectedIds,
  onToggle,
  onNext,
  onBack,
}: {
  selectedIds: number[];
  onToggle: (id: number) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div>
      <StepHeader
        icon={Waves}
        title={t("site.becomeHost.step6.title")}
        subtitle={t("site.becomeHost.step6.subtitle")}
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
        {AMENITIES.map((amenity) => {
          const Icon = amenity.icon;
          const selected = selectedIds.includes(amenity.id);
          return (
            <motion.button
              key={amenity.id}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => onToggle(amenity.id)}
              className={`relative flex flex-col items-center gap-3 p-5 rounded-2xl border transition-all duration-200 ${
                selected
                  ? "border-ocean-500/60 bg-ocean-500/15 shadow-[0_0_20px_rgba(14,165,233,0.15)]"
                  : "border-white/10 bg-white/5 hover:border-white/20"
              }`}
            >
              {selected && (
                <div className="absolute top-2 right-2 w-5 h-5 bg-ocean-500 rounded-full flex items-center justify-center">
                  <Check className="w-3 h-3 text-white" />
                </div>
              )}
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                  selected ? "bg-ocean-500/30" : "bg-white/10"
                }`}
              >
                <Icon
                  className={`w-5 h-5 ${selected ? "text-ocean-400" : "text-navy-400"}`}
                />
              </div>
              <span
                className={`text-xs font-semibold text-center ${selected ? "text-white" : "text-navy-300"}`}
              >
                {t(`site.becomeHost.${amenity.labelKey}`)}
              </span>
            </motion.button>
          );
        })}
      </div>

      <p className="text-navy-500 text-xs mt-4 text-center">
        {t("site.becomeHost.step6.selected", { count: selectedIds.length })}
      </p>

      <NavButtons onBack={onBack} onNext={onNext} />
    </div>
  );
}

// Step 7 - Gallery (optional)
function Step7Gallery({
  data,
  onChange,
  onNext,
  onBack,
}: {
  data: any;
  onChange: (v: any) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  const removeCover = () => {
    if (data.cover_image_url) {
      URL.revokeObjectURL(data.cover_image_url);
      pendingFileMap.delete(data.cover_image_url);
    }
    onChange({ cover_image_url: "" });
  };

  const removeGalleryImage = (idx: number) => {
    const url = (data.gallery_image_urls ?? [])[idx];
    if (url) {
      URL.revokeObjectURL(url);
      pendingFileMap.delete(url);
    }
    const updated = [...(data.gallery_image_urls ?? [])];
    updated.splice(idx, 1);
    onChange({ gallery_image_urls: updated });
  };

  const handleCoverSelect = (file: File) => {
    // Revoke previous blob if any
    if (data.cover_image_url && pendingFileMap.has(data.cover_image_url)) {
      URL.revokeObjectURL(data.cover_image_url);
      pendingFileMap.delete(data.cover_image_url);
    }
    const blobUrl = URL.createObjectURL(file);
    pendingFileMap.set(blobUrl, file);
    if (!data.temp_upload_id) {
      onChange({
        cover_image_url: blobUrl,
        temp_upload_id: `marina-temp-${Date.now()}`,
      });
    } else {
      onChange({ cover_image_url: blobUrl });
    }
  };

  const handleGallerySelect = (files: FileList) => {
    const current: string[] = data.gallery_image_urls ?? [];
    const remaining = 10 - current.length;
    if (remaining <= 0) return;
    const newUrls: string[] = [];
    Array.from(files)
      .slice(0, remaining)
      .forEach((f) => {
        const blobUrl = URL.createObjectURL(f);
        pendingFileMap.set(blobUrl, f);
        newUrls.push(blobUrl);
      });
    onChange({ gallery_image_urls: [...current, ...newUrls] });
  };

  return (
    <div>
      <StepHeader
        icon={ImageIcon}
        title={t("site.becomeHost.step7.title")}
        subtitle={t("site.becomeHost.step7.subtitle")}
        optional
      />

      {/* Cover Photo */}
      <div className="mb-8">
        <h3 className="text-sm font-semibold text-navy-200 mb-3 uppercase tracking-wide">
          {t("site.becomeHost.step7.coverPhoto")}
        </h3>
        {data.cover_image_url ? (
          <div className="relative w-full h-48 rounded-2xl overflow-hidden border border-white/10 group">
            <img
              src={data.cover_image_url}
              alt={t("site.becomeHost.step7.coverAlt")}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <button
                type="button"
                onClick={removeCover}
                aria-label={t("site.becomeHost.step7.removeCover")}
                className="p-2 bg-red-500/80 rounded-full text-white hover:bg-red-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        ) : (
          <label className="w-full h-48 rounded-2xl border-2 border-dashed border-white/20 flex flex-col items-center justify-center gap-3 cursor-pointer hover:border-ocean-400 hover:bg-ocean-500/5 transition-all">
            <Upload className="w-8 h-8 text-navy-400" />
            <div className="text-center">
              <p className="text-sm font-semibold text-navy-200">
                {t("site.becomeHost.step7.selectCover")}
              </p>
              <p className="text-xs text-navy-400 mt-1">
                {t("site.becomeHost.step7.formatsHint")}
              </p>
            </div>
            <input
              type="file"
              className="hidden"
              accept="image/*"
              onChange={(e) =>
                e.target.files?.[0] && handleCoverSelect(e.target.files[0])
              }
            />
          </label>
        )}
      </div>

      {/* Gallery */}
      <div>
        <h3 className="text-sm font-semibold text-navy-200 mb-3 uppercase tracking-wide">
          {t("site.becomeHost.step7.galleryCount", {
            count: (data.gallery_image_urls ?? []).length,
            max: 10,
          })}
        </h3>
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
          {(data.gallery_image_urls ?? []).map((url: string, idx: number) => (
            <div
              key={url}
              className="relative aspect-square rounded-xl overflow-hidden border border-white/10 group"
            >
              <img
                src={url}
                alt={t("site.becomeHost.step7.galleryAlt", { index: idx + 1 })}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => removeGalleryImage(idx)}
                  aria-label={t("site.becomeHost.step7.removePhoto", {
                    index: idx + 1,
                  })}
                  className="p-1.5 bg-red-500/80 rounded-full text-white hover:bg-red-500"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
          {(data.gallery_image_urls ?? []).length < 10 && (
            <label className="aspect-square rounded-xl border-2 border-dashed border-white/20 flex flex-col items-center justify-center gap-1.5 cursor-pointer hover:border-ocean-400 hover:bg-ocean-500/5 transition-all">
              <Upload className="w-6 h-6 text-navy-400" />
              <span className="text-xs text-navy-400">
                {t("site.becomeHost.step7.addPhotos")}
              </span>
              <input
                type="file"
                className="hidden"
                accept="image/*"
                multiple
                onChange={(e) =>
                  e.target.files && handleGallerySelect(e.target.files)
                }
              />
            </label>
          )}
        </div>
      </div>

      <NavButtons onBack={onBack} onNext={onNext} />
    </div>
  );
}

// Step 8 - Contact
function Step8Contact({
  data,
  onChange,
  onNext,
  onBack,
}: {
  data: any;
  onChange: (v: any) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  const formik = useFormik({
    initialValues: {
      contact_name: data.contact_name,
      contact_email: data.contact_email,
      contact_phone: data.contact_phone,
      website_url: data.website_url,
    },
    validationSchema: makeStep8Schema(t),
    onSubmit: (values) => {
      onChange(values);
      onNext();
    },
  });

  return (
    <form onSubmit={formik.handleSubmit}>
      <StepHeader
        icon={Phone}
        title={t("site.becomeHost.step8.title")}
        subtitle={t("site.becomeHost.step8.subtitle")}
      />

      <div className="space-y-5">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-navy-200 mb-2">
              {t("site.becomeHost.step8.nameLabel")}{" "}
              <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400 w-4 h-4" />
              <Input
                name="contact_name"
                placeholder={t("site.becomeHost.step8.namePlaceholder")}
                value={formik.values.contact_name}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                className="pl-10 bg-white/5 border-white/20 text-white placeholder:text-navy-500 h-12 rounded-xl focus-visible:ring-ocean-500"
              />
            </div>
            {formik.touched.contact_name && formik.errors.contact_name && (
              <p className="text-red-400 text-xs mt-1">
                {String(formik.errors.contact_name)}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-navy-200 mb-2">
              {t("site.becomeHost.step8.emailLabel")}{" "}
              <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400 w-4 h-4" />
              <Input
                name="contact_email"
                type="email"
                placeholder={t("site.becomeHost.step8.emailPlaceholder")}
                value={formik.values.contact_email}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                className="pl-10 bg-white/5 border-white/20 text-white placeholder:text-navy-500 h-12 rounded-xl focus-visible:ring-ocean-500"
              />
            </div>
            {formik.touched.contact_email && formik.errors.contact_email && (
              <p className="text-red-400 text-xs mt-1">
                {String(formik.errors.contact_email)}
              </p>
            )}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-navy-200 mb-2">
              {t("site.becomeHost.step8.phoneLabel")}
            </label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400 w-4 h-4" />
              <Input
                name="contact_phone"
                placeholder="+1 305 555 0100"
                value={formik.values.contact_phone}
                onChange={formik.handleChange}
                className="pl-10 bg-white/5 border-white/20 text-white placeholder:text-navy-500 h-12 rounded-xl focus-visible:ring-ocean-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-navy-200 mb-2">
              {t("site.becomeHost.step8.websiteLabel")}
            </label>
            <div className="relative">
              <Globe className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400 w-4 h-4" />
              <Input
                name="website_url"
                placeholder={t("site.becomeHost.step8.websitePlaceholder")}
                value={formik.values.website_url}
                onChange={formik.handleChange}
                className="pl-10 bg-white/5 border-white/20 text-white placeholder:text-navy-500 h-12 rounded-xl focus-visible:ring-ocean-500"
              />
            </div>
          </div>
        </div>
      </div>

      <NavButtons onBack={onBack} onNext={() => formik.handleSubmit()} />
    </form>
  );
}

// Step 9 - Host Account
function Step9HostAccount({
  data,
  onChange,
  onBack,
  onNext,
}: {
  data: any;
  onChange: (v: any) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const { t } = useTranslation();
  const formik = useFormik({
    initialValues: {
      host_name: data.host_name,
      host_email: data.host_email,
      host_phone: data.host_phone,
      company_name: data.company_name,
    },
    validationSchema: makeStep9Schema(t),
    onSubmit: (values) => {
      onChange(values);
      onNext();
    },
  });

  return (
    <form onSubmit={formik.handleSubmit}>
      <StepHeader
        icon={User}
        title={t("site.becomeHost.step9.title")}
        subtitle={t("site.becomeHost.step9.subtitle")}
      />

      <div className="space-y-5">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-navy-200 mb-2">
              {t("site.becomeHost.step9.nameLabel")}{" "}
              <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400 w-4 h-4" />
              <Input
                name="host_name"
                placeholder={t("site.becomeHost.step9.namePlaceholder")}
                value={formik.values.host_name}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                className="pl-10 bg-white/5 border-white/20 text-white placeholder:text-navy-500 h-12 rounded-xl focus-visible:ring-ocean-500"
              />
            </div>
            {formik.touched.host_name && formik.errors.host_name && (
              <p className="text-red-400 text-xs mt-1">
                {String(formik.errors.host_name)}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-navy-200 mb-2">
              {t("site.becomeHost.step9.emailLabel")}{" "}
              <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400 w-4 h-4" />
              <Input
                name="host_email"
                type="email"
                placeholder={t("site.becomeHost.step9.emailPlaceholder")}
                value={formik.values.host_email}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                className="pl-10 bg-white/5 border-white/20 text-white placeholder:text-navy-500 h-12 rounded-xl focus-visible:ring-ocean-500"
              />
            </div>
            {formik.touched.host_email && formik.errors.host_email && (
              <p className="text-red-400 text-xs mt-1">
                {String(formik.errors.host_email)}
              </p>
            )}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-navy-200 mb-2">
              {t("site.becomeHost.step9.phoneLabel")}
            </label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400 w-4 h-4" />
              <Input
                name="host_phone"
                placeholder="+1 305 555 0100"
                value={formik.values.host_phone}
                onChange={formik.handleChange}
                className="pl-10 bg-white/5 border-white/20 text-white placeholder:text-navy-500 h-12 rounded-xl focus-visible:ring-ocean-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-navy-200 mb-2">
              {t("site.becomeHost.step9.companyLabel")}
            </label>
            <div className="relative">
              <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400 w-4 h-4" />
              <Input
                name="company_name"
                placeholder={t("site.becomeHost.step9.companyPlaceholder")}
                value={formik.values.company_name}
                onChange={formik.handleChange}
                className="pl-10 bg-white/5 border-white/20 text-white placeholder:text-navy-500 h-12 rounded-xl focus-visible:ring-ocean-500"
              />
            </div>
          </div>
        </div>
      </div>

      <NavButtons
        onBack={onBack}
        onNext={() => formik.handleSubmit()}
        nextLabel={t("site.becomeHost.nav.reviewAndSubmit")}
      />
    </form>
  );
}

// Step 10 - Review & Submit
function Step10Review({
  data,
  onBack,
  onSubmit,
  submitting,
  error,
}: {
  data: any;
  onBack: () => void;
  onSubmit: () => void;
  submitting: boolean;
  error: string | null;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage || i18n.language;
  const formatMeters = (value: string | number) => {
    const n = Number(value);
    return Number.isFinite(n)
      ? new Intl.NumberFormat(locale, {
          style: "unit",
          unit: "meter",
          maximumFractionDigits: 2,
        }).format(n)
      : `${value} m`;
  };
  const formatUsd = (value: string | number) => {
    const n = Number(value);
    return Number.isFinite(n)
      ? new Intl.NumberFormat(locale, {
          style: "currency",
          currency: "USD",
          maximumFractionDigits: 2,
        }).format(n)
      : `$${value}`;
  };
  const businessTypeEntry = BUSINESS_TYPES.find(
    (b) => b.id === data.business_type_id,
  );
  const businessType = businessTypeEntry
    ? t(`site.becomeHost.${businessTypeEntry.labelKey}`, {
        defaultValue: businessTypeEntry.label,
      })
    : t("site.becomeHost.businessTypes.fallback");
  const seabedType =
    SEABED_TYPES.find((s) => s.id === data.seabed_type_id) ?? null;
  const enabledFeatures = FEATURES.filter(
    (f) => data[f.key as keyof typeof data],
  );
  const selectedAmenities = AMENITIES.filter((a) =>
    data.amenity_ids.includes(a.id),
  );

  return (
    <div>
      <StepHeader
        icon={FileCheck}
        title={t("site.becomeHost.review.title")}
        subtitle={t("site.becomeHost.review.subtitle")}
      />

      <div className="space-y-5">
        {/* Venue */}
        <ReviewSection title={t("site.becomeHost.review.venue")} icon={Anchor}>
          <ReviewRow
            label={t("site.becomeHost.review.type")}
            value={businessType}
          />
          <ReviewRow
            label={t("site.becomeHost.review.name")}
            value={data.name}
          />
          <ReviewRow
            label={t("site.becomeHost.review.price")}
            value={t("site.becomeHost.review.perDay", {
              price: formatUsd(data.price_per_day),
            })}
          />
          <ReviewRow
            label={t("site.becomeHost.review.totalSlips")}
            value={data.total_slips}
          />
          <div>
            <p className="text-xs text-navy-400 mb-1 uppercase tracking-wide font-semibold">
              {t("site.becomeHost.review.description")}
            </p>
            <p className="text-sm text-navy-200 leading-relaxed">
              {data.description}
            </p>
          </div>
        </ReviewSection>

        {/* Location */}
        <ReviewSection
          title={t("site.becomeHost.review.location")}
          icon={MapPin}
        >
          {data.address && (
            <ReviewRow
              label={t("site.becomeHost.review.address")}
              value={data.address}
            />
          )}
          <ReviewRow
            label={t("site.becomeHost.review.city")}
            value={[data.city, data.state, data.country]
              .filter(Boolean)
              .join(", ")}
          />
          {data.postal_code && (
            <ReviewRow
              label={t("site.becomeHost.review.postalCode")}
              value={data.postal_code}
            />
          )}
          <ReviewRow
            label={t("site.becomeHost.review.coordinates")}
            value={`${data.latitude}, ${data.longitude}`}
          />
        </ReviewSection>

        {/* Facilities */}
        <ReviewSection
          title={t("site.becomeHost.review.facilities")}
          icon={Warehouse}
        >
          {data.max_boat_length_meters && (
            <ReviewRow
              label={t("site.becomeHost.review.maxLength")}
              value={formatMeters(data.max_boat_length_meters)}
            />
          )}
          {data.max_boat_draft_meters && (
            <ReviewRow
              label={t("site.becomeHost.review.maxDraft")}
              value={formatMeters(data.max_boat_draft_meters)}
            />
          )}
          {enabledFeatures.length > 0 && (
            <div>
              <p className="text-xs text-navy-400 mb-2 uppercase tracking-wide font-semibold">
                {t("site.becomeHost.review.features")}
              </p>
              <div className="flex flex-wrap gap-2">
                {enabledFeatures.map((f) => (
                  <span
                    key={f.key}
                    className="text-xs font-semibold bg-ocean-500/15 text-ocean-300 border border-ocean-500/20 rounded-full px-3 py-1"
                  >
                    {t(`site.becomeHost.features.${f.key}`)}
                  </span>
                ))}
              </div>
            </div>
          )}
        </ReviewSection>

        {/* Amenities */}
        {selectedAmenities.length > 0 && (
          <ReviewSection
            title={t("site.becomeHost.review.amenities")}
            icon={Waves}
          >
            <div className="flex flex-wrap gap-2">
              {selectedAmenities.map((a) => (
                <span
                  key={a.id}
                  className="text-xs font-semibold bg-white/5 text-navy-200 border border-white/10 rounded-full px-3 py-1"
                >
                  {t(`site.becomeHost.${a.labelKey}`)}
                </span>
              ))}
            </div>
          </ReviewSection>
        )}

        {/* Seabed */}
        {seabedType && (
          <ReviewSection
            title={t("site.becomeHost.review.seabed")}
            icon={Layers}
          >
            <ReviewRow
              label={t("site.becomeHost.review.type")}
              value={
                <span className="flex items-center gap-2">
                  {(() => {
                    const SbIcon = seabedType.icon;
                    return (
                      <SbIcon className={`w-4 h-4 ${seabedType.iconColor}`} />
                    );
                  })()}
                  <span>{t(`site.becomeHost.${seabedType.labelKey}`)}</span>
                  <span className={`text-xs ${seabedType.holdingColor}`}>
                    ({t(`site.becomeHost.holding.${seabedType.holding}`)})
                  </span>
                </span>
              }
            />
            {data.seabed_depth_meters && (
              <ReviewRow
                label={t("site.becomeHost.review.depth")}
                value={formatMeters(data.seabed_depth_meters)}
              />
            )}
            {data.seabed_description && (
              <ReviewRow
                label={t("site.becomeHost.review.description")}
                value={data.seabed_description}
              />
            )}
            {data.seabed_notes && (
              <ReviewRow
                label={t("site.becomeHost.review.notes")}
                value={data.seabed_notes}
              />
            )}
          </ReviewSection>
        )}

        {/* Gallery */}
        {(data.cover_image_url || data.gallery_image_urls?.length > 0) && (
          <ReviewSection
            title={t("site.becomeHost.review.photos")}
            icon={ImageIcon}
          >
            {data.cover_image_url && (
              <div className="mb-3">
                <p className="text-xs text-navy-400 mb-2 uppercase tracking-wide font-semibold">
                  {t("site.becomeHost.review.coverPhoto")}
                </p>
                <img
                  src={data.cover_image_url}
                  alt={t("site.becomeHost.step7.coverAlt")}
                  className="w-full h-40 object-cover rounded-xl border border-white/10"
                />
              </div>
            )}
            {data.gallery_image_urls?.length > 0 && (
              <div>
                <p className="text-xs text-navy-400 mb-2 uppercase tracking-wide font-semibold">
                  {t("site.becomeHost.review.galleryPhotos", {
                    count: data.gallery_image_urls.length,
                  })}
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {data.gallery_image_urls.map((url: string, i: number) => (
                    <img
                      key={i}
                      src={url}
                      alt={t("site.becomeHost.step7.galleryAlt", {
                        index: i + 1,
                      })}
                      className="aspect-square object-cover rounded-lg border border-white/10"
                    />
                  ))}
                </div>
              </div>
            )}
          </ReviewSection>
        )}

        {/* Contact */}
        <ReviewSection title={t("site.becomeHost.review.contact")} icon={Phone}>
          <ReviewRow
            label={t("site.becomeHost.review.name")}
            value={data.contact_name}
          />
          <ReviewRow
            label={t("site.becomeHost.review.email")}
            value={data.contact_email}
          />
          {data.contact_phone && (
            <ReviewRow
              label={t("site.becomeHost.review.phone")}
              value={data.contact_phone}
            />
          )}
          {data.website_url && (
            <ReviewRow
              label={t("site.becomeHost.review.website")}
              value={data.website_url}
            />
          )}
        </ReviewSection>

        {/* Host Account */}
        <ReviewSection title={t("site.becomeHost.review.account")} icon={User}>
          <ReviewRow
            label={t("site.becomeHost.review.name")}
            value={data.host_name}
          />
          <ReviewRow
            label={t("site.becomeHost.review.email")}
            value={data.host_email}
          />
          {data.host_phone && (
            <ReviewRow
              label={t("site.becomeHost.review.phone")}
              value={data.host_phone}
            />
          )}
          {data.company_name && (
            <ReviewRow
              label={t("site.becomeHost.review.company")}
              value={data.company_name}
            />
          )}
        </ReviewSection>

        {/* Review notice */}
        <div className="bg-ocean-500/10 border border-ocean-500/20 rounded-2xl p-5 flex gap-4">
          <Shield className="w-6 h-6 text-ocean-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-white font-semibold text-sm mb-1">
              {t("site.becomeHost.review.noticeTitle")}
            </p>
            <p className="text-navy-300 text-sm leading-relaxed">
              {t("site.becomeHost.review.noticeBody")}
            </p>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
            <p className="text-red-400 text-sm">{error}</p>
          </div>
        )}
      </div>

      <NavButtons onBack={onBack} onSubmit={onSubmit} submitting={submitting} />
    </div>
  );
}

function ReviewSection({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5">
      <div className="flex items-center gap-2 mb-4 pb-3 border-b border-white/10">
        <Icon className="w-4 h-4 text-ocean-400" />
        <h3 className="text-sm font-bold text-white uppercase tracking-wide">
          {title}
        </h3>
      </div>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function ReviewRow({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="text-xs text-navy-400 font-semibold uppercase tracking-wide shrink-0 mt-0.5">
        {label}
      </span>
      <span className="text-sm text-navy-100 text-right">{value}</span>
    </div>
  );
}

export default BecomeHost;
