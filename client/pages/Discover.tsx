import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Layout from "@/components/Layout";
import MetaHelmet from "@/components/MetaHelmet";
import {
  MarinaCardsGridSkeleton,
  DiscoverMapSkeleton,
} from "@/components/ui/page-skeletons";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { motion, AnimatePresence } from "framer-motion";
import {
  MapPin,
  Search,
  Filter,
  Star,
  Wifi,
  Car,
  Zap,
  Fuel,
  Anchor,
  Calendar,
  Clock,
  DollarSign,
  Users,
  Ship,
  Waves,
  Ruler,
  Navigation as NavigationIcon,
  Loader2,
  Mountain,
  Compass,
  MapIcon as MapPinIcon,
  Settings,
  Shield,
  Building,
  TreePine,
} from "lucide-react";
import { LayoutGrid, Map as MapIcon, List as ListIcon } from "lucide-react";
import MarinaMap from "@/components/MarinaMap";
import { useGuestLocale } from "@/i18n/useGuestLocale";

// Redux imports
import MapSnapshot from "@/components/marina/MapSnapshot";
import { displayRating } from "@/lib/mapSnapshot";
import ShowResultsBar from "@/components/discover/ShowResultsBar";
import LocationCascadeFilter, { EMPTY_LOCATION, type LocationValue } from "@/components/discover/LocationCascadeFilter";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  fetchMarinas,
  fetchMarinaFilters,
  searchMarinas,
  loadMoreMarinas,
  updateSearchParams,
  clearSearchResults,
  setViewType,
  setSelectedMarina,
} from "@/store/slices/discoverySlice";
import {
  selectDiscoveryViewData,
  selectFilterOptionsData,
  selectSearchBarData,
  selectCanLoadMore,
  selectHasActiveFilters,
  selectPagination,
  selectSearchParams,
} from "@/store/selectors/discoverySelectors";

const Discover = () => {
  const dispatch = useAppDispatch();
  const { t, appLocale } = useGuestLocale();
  const [urlSearchParams] = useSearchParams();

  // Redux selectors
  const { marinas, viewType, loading } = useAppSelector(
    selectDiscoveryViewData,
  );
  const { filters, loading: filtersLoading } = useAppSelector(
    selectFilterOptionsData,
  );
  const hasActiveFilters = useAppSelector(selectHasActiveFilters);
  const canLoadMore = useAppSelector(selectCanLoadMore);
  const pagination = useAppSelector(selectPagination);
  const searchParams = useAppSelector(selectSearchParams);

  // Local form state
  const [localSearchQuery, setLocalSearchQuery] = useState("");
  const [localLocation, setLocalLocation] = useState<LocationValue>(EMPTY_LOCATION);
  const [localCheckIn, setLocalCheckIn] = useState("");
  const [localCheckOut, setLocalCheckOut] = useState("");
  const [localPriceRange, setLocalPriceRange] = useState([0, 1000]);
  const [localBoatLength, setLocalBoatLength] = useState([0]);
  const [localDraft, setLocalDraft] = useState([0]);
  const [localSelectedAmenities, setLocalSelectedAmenities] = useState<
    string[]
  >([]);
  const [localBusinessType, setLocalBusinessType] = useState("all");
  // New filter state variables
  const [localSelectedSeabedTypes, setLocalSelectedSeabedTypes] = useState<
    number[]
  >([]);
  const [localSelectedMooringTypes, setLocalSelectedMooringTypes] = useState<
    number[]
  >([]);
  const [localSelectedPointTypes, setLocalSelectedPointTypes] = useState<
    number[]
  >([]);
  const [localSelectedAnchorageTypes, setLocalSelectedAnchorageTypes] =
    useState<number[]>([]);
  const [localProtectionLevel, setLocalProtectionLevel] = useState("all");
  const [localSelectedMarinaFeatures, setLocalSelectedMarinaFeatures] =
    useState<string[]>([]);
  const skipFirstAutoSearchRef = useRef(true);
  // Mobile: results sit below the filters; ShowResultsBar points to them after each filter change.
  const resultsRef = useRef<HTMLDivElement>(null);
  const [filterVersion, setFilterVersion] = useState(0);

  // Filter labels (amenity / business type names) follow the site language.
  useEffect(() => {
    dispatch(fetchMarinaFilters());
  }, [dispatch, appLocale]);

  // Load initial data and handle URL parameters
  useEffect(() => {

    // Check for URL search parameters
    const searchTerm = urlSearchParams.get("searchTerm");
    const checkIn = urlSearchParams.get("checkIn");
    const minBoatLength = urlSearchParams.get("minBoatLength");

    if (searchTerm || checkIn || minBoatLength) {
      // If URL params exist, populate search and execute
      const searchData: any = {};

      if (searchTerm) {
        searchData.searchTerm = searchTerm;
        setLocalSearchQuery(searchTerm);
      }
      if (checkIn) {
        searchData.checkIn = checkIn;
        setLocalCheckIn(checkIn);
      }
      if (minBoatLength) {
        const boatLength = parseFloat(minBoatLength);
        searchData.minBoatLength = boatLength;
        setLocalBoatLength([boatLength]);
      }

      searchData.limit = 20;
      searchData.offset = 0;

      dispatch(updateSearchParams(searchData));
      dispatch(searchMarinas(searchData));
    } else {
      // Load all marinas if no search params
      dispatch(fetchMarinas({}));
    }
  }, [dispatch, urlSearchParams]);

  const buildSearchData = useCallback(
    () => ({
      searchTerm: localSearchQuery || undefined,
      country: localLocation.country || undefined,
      state: localLocation.state || undefined,
      city: localLocation.city || undefined,
      checkIn: localCheckIn || undefined,
      checkOut: localCheckOut || undefined,
      minPrice: localPriceRange[0] > 0 ? localPriceRange[0] : undefined,
      maxPrice: localPriceRange[1] < 1000 ? localPriceRange[1] : undefined,
      minBoatLength: localBoatLength[0] > 0 ? localBoatLength[0] : undefined,
      minDraft: localDraft[0] > 0 ? localDraft[0] : undefined,
      amenities:
        localSelectedAmenities.length > 0 ? localSelectedAmenities : undefined,
      businessTypeId:
        localBusinessType && localBusinessType !== "all"
          ? parseInt(localBusinessType, 10)
          : undefined,
      // New filter parameters
      seabedTypes:
        localSelectedSeabedTypes.length > 0
          ? localSelectedSeabedTypes
          : undefined,
      mooringTypes:
        localSelectedMooringTypes.length > 0
          ? localSelectedMooringTypes
          : undefined,
      pointTypes:
        localSelectedPointTypes.length > 0
          ? localSelectedPointTypes
          : undefined,
      anchorageTypes:
        localSelectedAnchorageTypes.length > 0
          ? localSelectedAnchorageTypes
          : undefined,
      protectionLevel:
        localProtectionLevel && localProtectionLevel !== "all"
          ? localProtectionLevel
          : undefined,
      marinaFeatures:
        localSelectedMarinaFeatures.length > 0
          ? localSelectedMarinaFeatures
          : undefined,
      limit: 20,
      offset: 0,
    }),
    [
      localSearchQuery,
      localLocation,
      localCheckIn,
      localCheckOut,
      localPriceRange,
      localBoatLength,
      localDraft,
      localSelectedAmenities,
      localBusinessType,
      localSelectedSeabedTypes,
      localSelectedMooringTypes,
      localSelectedPointTypes,
      localSelectedAnchorageTypes,
      localProtectionLevel,
      localSelectedMarinaFeatures,
    ],
  );

  // Handle search
  const handleSearch = () => {
    const searchData = buildSearchData();

    dispatch(updateSearchParams(searchData));
    dispatch(searchMarinas(searchData));
    setFilterVersion((v) => v + 1);
  };

  // Auto-apply filters as users change controls, with a short debounce.
  useEffect(() => {
    if (skipFirstAutoSearchRef.current) {
      skipFirstAutoSearchRef.current = false;
      return;
    }

    const timeoutId = window.setTimeout(() => {
      const searchData = buildSearchData();
      dispatch(updateSearchParams(searchData));
      dispatch(searchMarinas(searchData));
      setFilterVersion((v) => v + 1);
    }, 350);

    return () => window.clearTimeout(timeoutId);
  }, [buildSearchData, dispatch]);

  // Handle clear filters
  const handleClearFilters = () => {
    setLocalSearchQuery("");
    setLocalLocation(EMPTY_LOCATION);
    setLocalCheckIn("");
    setLocalCheckOut("");
    setLocalPriceRange([0, 1000]);
    setLocalBoatLength([0]);
    setLocalDraft([0]);
    setLocalSelectedAmenities([]);
    setLocalBusinessType("all");
    // Clear new filter states
    setLocalSelectedSeabedTypes([]);
    setLocalSelectedMooringTypes([]);
    setLocalSelectedPointTypes([]);
    setLocalSelectedAnchorageTypes([]);
    setLocalProtectionLevel("all");
    setLocalSelectedMarinaFeatures([]);

    dispatch(clearSearchResults());
    dispatch(fetchMarinas({}));
  };

  // Handle amenity selection
  const handleAmenityToggle = (amenitySlug: string) => {
    setLocalSelectedAmenities((prev) =>
      prev.includes(amenitySlug)
        ? prev.filter((a) => a !== amenitySlug)
        : [...prev, amenitySlug],
    );
  };

  // Handle new filter selections
  const handleSeabedTypeToggle = (seabedTypeId: number) => {
    setLocalSelectedSeabedTypes((prev) =>
      prev.includes(seabedTypeId)
        ? prev.filter((id) => id !== seabedTypeId)
        : [...prev, seabedTypeId],
    );
  };

  const handleMooringTypeToggle = (mooringTypeId: number) => {
    setLocalSelectedMooringTypes((prev) =>
      prev.includes(mooringTypeId)
        ? prev.filter((id) => id !== mooringTypeId)
        : [...prev, mooringTypeId],
    );
  };

  const handlePointTypeToggle = (pointTypeId: number) => {
    setLocalSelectedPointTypes((prev) =>
      prev.includes(pointTypeId)
        ? prev.filter((id) => id !== pointTypeId)
        : [...prev, pointTypeId],
    );
  };

  const handleAnchorageTypeToggle = (anchorageTypeId: number) => {
    setLocalSelectedAnchorageTypes((prev) =>
      prev.includes(anchorageTypeId)
        ? prev.filter((id) => id !== anchorageTypeId)
        : [...prev, anchorageTypeId],
    );
  };

  const handleMarinaFeatureToggle = (featureKey: string) => {
    setLocalSelectedMarinaFeatures((prev) =>
      prev.includes(featureKey)
        ? prev.filter((key) => key !== featureKey)
        : [...prev, featureKey],
    );
  };

  // Handle load more
  const handleLoadMore = () => {
    dispatch(loadMoreMarinas());
  };

  // Handle view type change
  const handleViewTypeChange = (type: "list" | "map") => {
    dispatch(setViewType(type));
  };

  const getAvailabilityStatus = (marina: any) => {
    if (marina.is_directory_only) {
      return {
        text: t("site.discover.status.directory"),
        class: "bg-gray-100 text-gray-600 border-gray-200",
      };
    }
    const available = marina.available_slips ?? 0;
    const total = marina.total_slips ?? 0;
    if (total === 0)
      return { text: t("site.discover.status.full"), class: "bg-red-100 text-red-800 border-red-200" };
    const occupancyRate = available / total;
    if (occupancyRate > 0.7)
      return {
        text: t("site.discover.status.available"),
        class: "bg-green-100 text-green-800 border-green-200",
      };
    if (occupancyRate > 0.3)
      return {
        text: t("site.discover.status.limited"),
        class: "bg-yellow-100 text-yellow-800 border-yellow-200",
      };
    return { text: t("site.discover.status.full"), class: "bg-red-100 text-red-800 border-red-200" };
  };

  const getAmenityIcons = (amenitiesString: string) => {
    if (!amenitiesString) return [];
    const amenityNames = amenitiesString
      .split(",")
      .map((a) => a.trim().toLowerCase());

    const iconMap: Record<string, React.ComponentType<any>> = {
      wifi: Wifi,
      parking: Car,
      electricity: Zap,
      fuel: Fuel,
      water: Waves,
      security: Anchor,
    };

    return amenityNames
      .map((name) => iconMap[name])
      .filter(Boolean)
      .slice(0, 3);
  };

  const formatPrice = (value: number) =>
    new Intl.NumberFormat(appLocale, {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(value);

  const listVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, x: -20 },
    visible: { opacity: 1, x: 0 },
  };

  return (
    <Layout>
      <MetaHelmet
        title={t("site.discover.meta.title")}
        description={t("site.discover.meta.description")}
        keywords="discover marinas, find marina, boat slip search, marina directory, yacht berth finder, harbor listings, marina locations"
        url={typeof window !== "undefined" ? window.location.href : ""}
        type="website"
      />
      <div className="min-h-screen bg-navy-50/50">
        {/* Header */}
        <div className="relative bg-navy-950 pt-24 sm:pt-32 pb-12 sm:pb-20 overflow-hidden">
          <motion.div
            animate={{
              scale: [1, 1.2, 1],
              opacity: [0.1, 0.2, 0.1],
            }}
            transition={{ duration: 15, repeat: Infinity }}
            className="absolute top-0 right-0 w-[500px] h-[500px] bg-ocean-500 rounded-full blur-[120px]"
          />
          <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 text-white text-center"
            >
              {t("site.discover.hero.title")}
            </motion.h1>
          </div>
        </div>

        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 -mt-10 relative z-20 pb-20">
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Sidebar Filters */}
            <motion.aside
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="w-full lg:w-80 shrink-0 space-y-6"
            >
              <Card className="shadow-2xl border-none ring-1 ring-navy-200/50 overflow-hidden">
                <CardHeader className="bg-navy-900 text-white py-6">
                  <CardTitle className="flex items-center gap-2 text-xl font-bold">
                    <Filter className="w-5 h-5 text-ocean-400" />
                    {t("site.discover.filters.title")}
                    {filtersLoading && (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-8">
                  {/* Location Search */}
                  <div className="space-y-3">
                    <Label className="text-navy-900 font-bold flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-ocean-600" />
                      {t("site.discover.filters.location")}
                    </Label>
                    <div className="space-y-2">
                      <Input
                        placeholder={t("site.discover.filters.searchPlaceholder")}
                        className="h-11 rounded-xl border-navy-100 bg-navy-50/50"
                        value={localSearchQuery}
                        onChange={(e) => setLocalSearchQuery(e.target.value)}
                      />
                      <LocationCascadeFilter
                        tree={filters?.locationTree}
                        value={localLocation}
                        onChange={setLocalLocation}
                        triggerClassName="h-11 rounded-xl border-navy-100 bg-navy-50/50"
                      />
                    </div>
                  </div>

                  {/* Date Range */}
                  <div className="space-y-3">
                    <Label className="text-navy-900 font-bold flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-ocean-600" />
                      {t("site.discover.filters.dates")}
                    </Label>
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        type="date"
                        className="h-11 rounded-xl border-navy-100 bg-navy-50/50 text-xs"
                        aria-label={t("site.discover.filters.checkIn")}
                        value={localCheckIn}
                        onChange={(e) => setLocalCheckIn(e.target.value)}
                      />
                      <Input
                        type="date"
                        className="h-11 rounded-xl border-navy-100 bg-navy-50/50 text-xs"
                        aria-label={t("site.discover.filters.checkOut")}
                        value={localCheckOut}
                        onChange={(e) => setLocalCheckOut(e.target.value)}
                      />
                    </div>
                  </div>

                  <Separator className="bg-navy-100" />

                  {/* Price Range */}
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <Label className="text-navy-900 font-bold flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-ocean-600" />
                        {t("site.discover.filters.pricePerDay")}
                      </Label>
                      <span className="text-xs font-bold text-ocean-600">
                        {formatPrice(localPriceRange[0])} -{" "}
                        {localPriceRange[1] === 1000
                          ? `${formatPrice(1000)}+`
                          : formatPrice(localPriceRange[1])}
                      </span>
                    </div>
                    <Slider
                      value={localPriceRange}
                      max={1000}
                      step={10}
                      onValueChange={setLocalPriceRange}
                      className="py-4"
                    />
                  </div>

                  {/* Boat Specifications */}
                  <div className="space-y-6">
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <Label className="text-navy-900 font-bold flex items-center gap-2">
                          <Ship className="w-4 h-4 text-ocean-600" />
                          {t("site.discover.filters.minBoatLength")}
                        </Label>
                        <span className="text-xs font-bold text-ocean-600">
                          {localBoatLength[0] === 0
                            ? t("site.discover.filters.any")
                            : `${localBoatLength[0]}m`}
                        </span>
                      </div>
                      <Slider
                        value={localBoatLength}
                        max={100}
                        step={1}
                        onValueChange={setLocalBoatLength}
                      />
                    </div>

                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <Label className="text-navy-900 font-bold flex items-center gap-2">
                          <Waves className="w-4 h-4 text-ocean-600" />
                          {t("site.discover.filters.minDraft")}
                        </Label>
                        <span className="text-xs font-bold text-ocean-600">
                          {localDraft[0] === 0 ? t("site.discover.filters.any") : `${localDraft[0]}m`}
                        </span>
                      </div>
                      <Slider
                        value={localDraft}
                        max={20}
                        step={0.5}
                        onValueChange={setLocalDraft}
                      />
                    </div>
                  </div>

                  <Separator className="bg-navy-100" />

                  {/* Business Type */}
                  {filters?.businessTypes &&
                    filters.businessTypes.length > 0 && (
                      <div className="space-y-3">
                        <Label className="text-navy-900 font-bold flex items-center gap-2">
                          <Anchor className="w-4 h-4 text-ocean-600" />
                          {t("site.discover.filters.marinaType")}
                        </Label>
                        <Select
                          value={localBusinessType}
                          onValueChange={setLocalBusinessType}
                        >
                          <SelectTrigger className="h-11 rounded-xl border-navy-100 bg-navy-50/50">
                            <SelectValue placeholder={t("site.discover.filters.allTypes")} />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">{t("site.discover.filters.allTypes")}</SelectItem>
                            {filters.businessTypes.map((type) => (
                              <SelectItem
                                key={type.id}
                                value={type.id.toString()}
                              >
                                {type.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}

                  {/* Amenities */}
                  {filters?.amenityTypes && filters.amenityTypes.length > 0 && (
                    <div className="space-y-4">
                      <Label className="text-navy-900 font-bold flex items-center gap-2 mb-4">
                        <Zap className="w-4 h-4 text-ocean-600" />
                        {t("site.discover.filters.amenities")}
                      </Label>
                      <div className="grid gap-3">
                        {filters.amenityTypes.slice(0, 6).map((amenity) => (
                          <div
                            key={amenity.id}
                            className="flex items-center space-x-2"
                          >
                            <Checkbox
                              id={amenity.slug}
                              className="rounded border-navy-200 text-ocean-600 focus:ring-ocean-500"
                              checked={localSelectedAmenities.includes(
                                amenity.slug,
                              )}
                              onCheckedChange={() =>
                                handleAmenityToggle(amenity.slug)
                              }
                            />
                            <label
                              htmlFor={amenity.slug}
                              className="text-sm font-medium leading-none text-navy-700 peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                            >
                              {amenity.name}
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <Separator className="bg-navy-100" />

                  {/* Marina Features */}
                  {filters?.marinaFeatures &&
                    filters.marinaFeatures.length > 0 && (
                      <div className="space-y-4">
                        <Label className="text-navy-900 font-bold flex items-center gap-2 mb-4">
                          <Settings className="w-4 h-4 text-ocean-600" />
                          {t("site.discover.filters.marinaFeatures")}
                        </Label>
                        <div className="grid gap-3">
                          {filters.marinaFeatures.slice(0, 6).map((feature) => (
                            <div
                              key={feature.key}
                              className="flex items-center space-x-2"
                            >
                              <Checkbox
                                id={feature.key}
                                className="rounded border-navy-200 text-ocean-600 focus:ring-ocean-500"
                                checked={localSelectedMarinaFeatures.includes(
                                  feature.key,
                                )}
                                onCheckedChange={() =>
                                  handleMarinaFeatureToggle(feature.key)
                                }
                              />
                              <label
                                htmlFor={feature.key}
                                className="text-sm font-medium leading-none text-navy-700 peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                              >
                                {feature.name}
                              </label>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                  <Separator className="bg-navy-100" />

                  {/* Anchorage Protection Level */}
                  {filters?.protectionLevels &&
                    filters.protectionLevels.length > 0 && (
                      <div className="space-y-3">
                        <Label className="text-navy-900 font-bold flex items-center gap-2">
                          <Shield className="w-4 h-4 text-ocean-600" />
                          {t("site.discover.filters.protectionLevel")}
                        </Label>
                        <Select
                          value={localProtectionLevel}
                          onValueChange={setLocalProtectionLevel}
                        >
                          <SelectTrigger className="h-11 rounded-xl border-navy-100 bg-navy-50/50">
                            <SelectValue placeholder={t("site.discover.filters.allLevels")} />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">{t("site.discover.filters.allLevels")}</SelectItem>
                            {filters.protectionLevels.map((level) => (
                              <SelectItem key={level.value} value={level.value}>
                                {level.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}

                  {/* Seabed Types */}
                  {filters?.seabedTypes && filters.seabedTypes.length > 0 && (
                    <div className="space-y-4">
                      <Label className="text-navy-900 font-bold flex items-center gap-2 mb-4">
                        <Mountain className="w-4 h-4 text-ocean-600" />
                        {t("site.discover.filters.seabedTypes")}
                      </Label>
                      <div className="grid gap-3">
                        {filters.seabedTypes.slice(0, 5).map((seabedType) => (
                          <div
                            key={seabedType.id}
                            className="flex items-center space-x-2"
                          >
                            <Checkbox
                              id={`seabed-${seabedType.id}`}
                              className="rounded border-navy-200 text-ocean-600 focus:ring-ocean-500"
                              checked={localSelectedSeabedTypes.includes(
                                seabedType.id,
                              )}
                              onCheckedChange={() =>
                                handleSeabedTypeToggle(seabedType.id)
                              }
                            />
                            <label
                              htmlFor={`seabed-${seabedType.id}`}
                              className="text-sm font-medium leading-none text-navy-700 peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                            >
                              {seabedType.name}
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Mooring Types */}
                  {filters?.mooringTypes && filters.mooringTypes.length > 0 && (
                    <div className="space-y-4">
                      <Label className="text-navy-900 font-bold flex items-center gap-2 mb-4">
                        <Anchor className="w-4 h-4 text-ocean-600" />
                        {t("site.discover.filters.mooringTypes")}
                      </Label>
                      <div className="grid gap-3">
                        {filters.mooringTypes.slice(0, 5).map((mooringType) => (
                          <div
                            key={mooringType.id}
                            className="flex items-center space-x-2"
                          >
                            <Checkbox
                              id={`mooring-${mooringType.id}`}
                              className="rounded border-navy-200 text-ocean-600 focus:ring-ocean-500"
                              checked={localSelectedMooringTypes.includes(
                                mooringType.id,
                              )}
                              onCheckedChange={() =>
                                handleMooringTypeToggle(mooringType.id)
                              }
                            />
                            <label
                              htmlFor={`mooring-${mooringType.id}`}
                              className="text-sm font-medium leading-none text-navy-700 peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                            >
                              {mooringType.name}
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Anchorage Types */}
                  {filters?.anchorageTypes &&
                    filters.anchorageTypes.length > 0 && (
                      <div className="space-y-4">
                        <Label className="text-navy-900 font-bold flex items-center gap-2 mb-4">
                          <Compass className="w-4 h-4 text-ocean-600" />
                          {t("site.discover.filters.anchorageTypes")}
                        </Label>
                        <div className="grid gap-3">
                          {filters.anchorageTypes
                            .slice(0, 4)
                            .map((anchorageType) => (
                              <div
                                key={anchorageType.id}
                                className="flex items-center space-x-2"
                              >
                                <Checkbox
                                  id={`anchorage-${anchorageType.id}`}
                                  className="rounded border-navy-200 text-ocean-600 focus:ring-ocean-500"
                                  checked={localSelectedAnchorageTypes.includes(
                                    anchorageType.id,
                                  )}
                                  onCheckedChange={() =>
                                    handleAnchorageTypeToggle(anchorageType.id)
                                  }
                                />
                                <label
                                  htmlFor={`anchorage-${anchorageType.id}`}
                                  className="text-sm font-medium leading-none text-navy-700 peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                                >
                                  {anchorageType.name}
                                </label>
                              </div>
                            ))}
                        </div>
                      </div>
                    )}

                  {/* Points of Interest */}
                  {filters?.pointTypes && filters.pointTypes.length > 0 && (
                    <div className="space-y-4">
                      <Label className="text-navy-900 font-bold flex items-center gap-2 mb-4">
                        <MapPinIcon className="w-4 h-4 text-ocean-600" />
                        {t("site.discover.filters.pointsOfInterest")}
                      </Label>
                      <div className="grid gap-3">
                        {filters.pointTypes.slice(0, 6).map((pointType) => (
                          <div
                            key={pointType.id}
                            className="flex items-center space-x-2"
                          >
                            <Checkbox
                              id={`point-${pointType.id}`}
                              className="rounded border-navy-200 text-ocean-600 focus:ring-ocean-500"
                              checked={localSelectedPointTypes.includes(
                                pointType.id,
                              )}
                              onCheckedChange={() =>
                                handlePointTypeToggle(pointType.id)
                              }
                            />
                            <label
                              htmlFor={`point-${pointType.id}`}
                              className="text-sm font-medium leading-none text-navy-700 peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                            >
                              {pointType.name}
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <Button
                    className="w-full bg-gradient-ocean hover:shadow-glow text-white h-12 font-bold rounded-xl mt-4"
                    onClick={handleSearch}
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                        {t("site.discover.filters.searching")}
                      </>
                    ) : (
                      t("site.discover.filters.apply")
                    )}
                  </Button>

                  <Button
                    variant="ghost"
                    className="w-full text-navy-400 hover:text-navy-900 hover:bg-navy-50 font-bold text-xs uppercase tracking-widest"
                    onClick={handleClearFilters}
                    disabled={!hasActiveFilters}
                  >
                    {t("site.discover.filters.clearAll")}
                  </Button>
                </CardContent>
              </Card>

              {/* Recently Viewed */}
              <Card className="shadow-xl border-none ring-1 ring-navy-200/50 bg-white p-6 space-y-4">
                <h3 className="text-sm font-bold text-navy-900 uppercase tracking-widest flex items-center gap-2">
                  <Clock className="w-4 h-4 text-ocean-600" />
                  {t("site.discover.recentlyViewed")}
                </h3>
                <div className="space-y-4">
                  {[
                    { name: "Marina Vallarta", loc: "Mexico" },
                    { name: "Marina Cabo", loc: "Mexico" },
                  ].map((p, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-3 group cursor-pointer"
                    >
                      <div className="w-10 h-10 rounded-lg bg-navy-50 flex items-center justify-center shrink-0 group-hover:bg-ocean-50 transition-colors">
                        <Anchor className="w-5 h-5 text-navy-400 group-hover:text-ocean-600" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-navy-900 group-hover:text-ocean-600 transition-colors">
                          {p.name}
                        </p>
                        <p className="text-xs text-navy-400">{p.loc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Tips Section */}
              <Card className="shadow-xl border-none bg-gradient-ocean p-6 text-white relative overflow-hidden group">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{
                    duration: 20,
                    repeat: Infinity,
                    ease: "linear",
                  }}
                  className="absolute -top-10 -right-10 w-32 h-32 bg-white/10 rounded-full blur-2xl"
                />
                <div className="relative z-10">
                  <h3 className="text-sm font-bold uppercase tracking-widest mb-3 flex items-center gap-2">
                    <Zap className="w-4 h-4" />
                    {t("site.discover.proTip.title")}
                  </h3>
                  <p className="text-xs leading-relaxed text-white/80">
                    {t("site.discover.proTip.body")}
                  </p>
                </div>
              </Card>
            </motion.aside>

            {/* Main Content Area */}
            <div ref={resultsRef} className="flex-1 space-y-8 scroll-mt-20">
              {/* Toolbar */}
              <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white p-4 rounded-2xl shadow-sm border border-navy-50">
                <div className="flex items-center gap-4">
                  <h2 className="text-xl font-bold text-navy-900">
                    {loading && marinas.length === 0 ? (
                      <span className="inline-block h-6 w-28 rounded-md skeleton-shimmer align-middle" />
                    ) : (
                      t("site.discover.toolbar.results", { count: pagination.total })
                    )}
                  </h2>
                  <Separator
                    orientation="vertical"
                    className="h-6 hidden sm:block"
                  />
                  <div className="flex bg-navy-50 p-1 rounded-xl">
                    <Button
                      variant={viewType === "list" ? "default" : "ghost"}
                      size="sm"
                      className={`rounded-lg px-4 font-bold transition-all ${viewType === "list" ? "shadow-sm text-white" : "text-navy-400"}`}
                      onClick={() => handleViewTypeChange("list")}
                    >
                      <ListIcon className="w-4 h-4 mr-2" />
                      {t("site.discover.toolbar.list")}
                    </Button>
                    <Button
                      variant={viewType === "map" ? "default" : "ghost"}
                      size="sm"
                      className={`rounded-lg px-4 font-bold transition-all ${viewType === "map" ? "shadow-sm text-white" : "text-navy-400"}`}
                      onClick={() => handleViewTypeChange("map")}
                    >
                      <MapIcon className="w-4 h-4 mr-2" />
                      {t("site.discover.toolbar.map")}
                    </Button>
                  </div>
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto">
                  <span className="text-sm font-bold text-navy-400 whitespace-nowrap">
                    {t("site.discover.toolbar.sortBy")}
                  </span>
                  <Select defaultValue="rating">
                    <SelectTrigger className="w-full sm:w-40 border-none bg-navy-50/50 hover:bg-navy-50 font-bold text-navy-900 rounded-xl px-4">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="rating">{t("site.discover.toolbar.sortTopRated")}</SelectItem>
                      <SelectItem value="price-low">{t("site.discover.toolbar.sortPriceLow")}</SelectItem>
                      <SelectItem value="price-high">{t("site.discover.toolbar.sortPriceHigh")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <AnimatePresence mode="wait">
                {viewType === "map" ? (
                  <motion.div
                    key="map-view"
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    className="w-full"
                  >
                    {loading && marinas.length === 0 ? (
                      <DiscoverMapSkeleton />
                    ) : (
                    <Card className="h-[500px] sm:h-[750px] shadow-2xl border-none overflow-hidden group ring-1 ring-navy-200/50">
                      <CardHeader className="bg-white border-b border-navy-50 px-8 py-6">
                        <CardTitle className="flex items-center justify-between text-2xl">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-ocean-50 rounded-xl flex items-center justify-center">
                              <MapPin className="w-5 h-5 text-ocean-600" />
                            </div>
                            {t("site.discover.map.title")}
                          </div>
                          <div className="text-sm font-normal text-navy-500">
                            {t("site.discover.map.shown", { count: marinas.length })}
                          </div>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="h-full p-0">
                        <div className="h-full">
                          <MarinaMap marinas={marinas} />
                        </div>
                      </CardContent>
                    </Card>
                    )}
                  </motion.div>
                ) : (
                  <motion.div
                    key="list-view"
                    variants={listVariants}
                    initial="hidden"
                    animate="visible"
                    className="grid md:grid-cols-2 xl:grid-cols-3 gap-6"
                  >
                    {loading && marinas.length === 0 ? (
                      <MarinaCardsGridSkeleton
                        count={6}
                        columns="md:grid-cols-2 xl:grid-cols-3 col-span-full"
                      />
                    ) : (
                    <>
                    {marinas.map((marina) => {
                      const availability = getAvailabilityStatus(marina);
                      const amenityIcons = getAmenityIcons(marina.amenities);

                      return (
                        <motion.div key={marina.id} variants={itemVariants}>
                          <Link
                            to={`/discover/${marina.slug}`}
                            className="block"
                          >
                            <Card className="hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 cursor-pointer border-none shadow-lg group overflow-hidden bg-white ring-1 ring-navy-100/50 h-full flex flex-col">
                              <CardContent className="p-0 flex-1 flex flex-col">
                                <div className="h-48 relative overflow-hidden">
                                  {!marina.is_directory_only && (
                                    <div className="absolute top-3 left-3 z-10 bg-ocean-600 text-white text-xs font-bold px-2.5 py-1 rounded-full shadow-md">
                                      {t("site.discover.card.bookNow")}
                                    </div>
                                  )}
                                  {marina.primary_image_url ? (
                                    <>
                                      <img
                                        src={marina.primary_image_url}
                                        alt={marina.name}
                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                      />
                                      <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
                                      {marina.total_images &&
                                        marina.total_images > 1 && (
                                          <div className="absolute top-3 right-3 bg-black/60 text-white text-xs px-2 py-1 rounded-full backdrop-blur-sm">
                                            {t("site.discover.card.morePhotos", { count: marina.total_images - 1 })}
                                          </div>
                                        )}
                                    </>
                                  ) : marina.is_directory_only &&
                                    Number.isFinite(Number(marina.latitude)) &&
                                    Number.isFinite(Number(marina.longitude)) ? (
                                    /* Directory listing without photos: map of its location (never stock photos). */
                                    <MapSnapshot
                                      latitude={Number(marina.latitude)}
                                      longitude={Number(marina.longitude)}
                                      maxWidth={520}
                                      maxHeight={260}
                                      label={marina.name}
                                      placeLabel={[marina.city, marina.state || marina.country].filter(Boolean).join(", ")}
                                    />
                                  ) : (
                                    <div className="h-full bg-gradient-ocean flex items-center justify-center relative overflow-hidden">
                                      <Anchor className="w-12 h-12 text-white/80 group-hover:rotate-12 transition-transform duration-500 relative z-10" />
                                      <motion.div
                                        animate={{
                                          scale: [1, 1.2, 1],
                                          rotate: [0, 90, 0],
                                        }}
                                        transition={{
                                          duration: 15,
                                          repeat: Infinity,
                                        }}
                                        className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-2xl"
                                      />
                                    </div>
                                  )}
                                </div>
                                <div className="flex-1 p-6 space-y-4">
                                  <div className="flex justify-between items-start">
                                    <div>
                                      <h3 className="font-bold text-xl text-navy-900 group-hover:text-ocean-600 transition-colors">
                                        {marina.name}
                                      </h3>
                                      <p className="text-navy-500 flex items-center gap-1.5 text-sm">
                                        <MapPin className="w-3.5 h-3.5 text-ocean-500" />
                                        {marina.city},{" "}
                                        {marina.state || marina.country}
                                      </p>
                                    </div>
                                    <Badge
                                      className={`${availability.class} border shadow-sm rounded-full px-3 font-bold`}
                                    >
                                      {availability.text}
                                    </Badge>
                                  </div>

                                  <div className="flex items-center gap-4 py-2 border-y border-navy-50">
                                    <div className="flex items-center gap-1.5">
                                      <Star className="w-4 h-4 fill-orange-400 text-orange-400" />
                                      <span className="font-bold text-navy-900">
                                        {displayRating(marina)?.value ?? t("site.discover.card.new")}
                                        {displayRating(marina)?.source === "google" && (
                                          <span className="ml-1 text-xs font-normal text-navy-500">Google</span>
                                        )}
                                      </span>
                                    </div>
                                    {/* Occupied / total slips: meaningless ("0/0") for directory listings. */}
                                    {!marina.is_directory_only && (
                                      <>
                                    <Separator
                                      orientation="vertical"
                                      className="h-4 bg-navy-100"
                                    />
                                    <div className="flex items-center gap-1.5 text-sm text-navy-500">
                                      <Users className="w-4 h-4 text-ocean-500" />
                                      <span>
                                        {marina.total_slips -
                                          marina.available_slips}
                                        /{marina.total_slips}
                                      </span>
                                    </div>
                                      </>
                                    )}
                                  </div>

                                  <div className="flex items-center justify-between pt-2">
                                    <div className="flex items-center gap-2">
                                      {amenityIcons
                                        .slice(0, 3)
                                        .map((Icon, index) => (
                                          <div
                                            key={index}
                                            className="w-8 h-8 bg-navy-50 rounded-lg flex items-center justify-center hover:bg-ocean-50 hover:text-ocean-600 transition-colors"
                                          >
                                            <Icon className="w-4 h-4" />
                                          </div>
                                        ))}
                                    </div>
                                    <div className="text-right">
                                      {marina.is_directory_only ? (
                                        <p className="text-sm font-bold text-navy-400">
                                          {t("site.discover.card.bookingUnavailable")}
                                        </p>
                                      ) : (
                                        <p className="text-2xl font-black text-navy-900">
                                          {formatPrice(Number(marina.price_per_day))}
                                          <span className="text-xs font-medium text-navy-400 ml-1">
                                            {t("site.discover.card.perDay")}
                                          </span>
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          </Link>
                        </motion.div>
                      );
                    })}
                    </>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {viewType === "list" && canLoadMore && (
                <Button
                  variant="ghost"
                  className="w-full h-14 rounded-2xl hover:bg-white text-navy-500 hover:text-ocean-600 font-bold transition-all border-dashed border-2 border-navy-100 mt-8"
                  onClick={handleLoadMore}
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      {t("site.discover.loadingMore")}
                    </>
                  ) : (
                    t("site.discover.loadMore")
                  )}
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
      <ShowResultsBar
        targetRef={resultsRef}
        filterVersion={filterVersion}
        count={pagination.total}
        loading={!!loading}
      />
    </Layout>
  );
};

export default Discover;
