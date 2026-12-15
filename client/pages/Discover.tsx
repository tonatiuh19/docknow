import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Layout from "@/components/Layout";
import MetaHelmet from "@/components/MetaHelmet";
import { DiscoverMapSkeleton } from "@/components/ui/page-skeletons";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { motion, AnimatePresence, MotionConfig } from "framer-motion";
import {
  MapPin,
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
  Waves,
  Loader2,
  Mountain,
  Compass,
  MapIcon as MapPinIcon,
  Settings,
  Shield,
  Sparkles,
  Info,
} from "lucide-react";
import { Map as MapIcon, List as ListIcon } from "lucide-react";
import MarinaMap from "@/components/MarinaMap";
import { useGuestLocale } from "@/i18n/useGuestLocale";

// Redux imports
import MapSnapshot from "@/components/marina/MapSnapshot";
import { displayRating } from "@/lib/mapSnapshot";
import ShowResultsBar from "@/components/discover/ShowResultsBar";
import LocationSearch, { locationLabel } from "@/components/discover/LocationSearch";
import DateRangeField from "@/components/discover/DateRangeField";
import BoatSizeFields, { useLengthUnit } from "@/components/discover/BoatSizeFields";
import FilterCheckboxGroup from "@/components/discover/FilterCheckboxGroup";
import ActiveFilterChips, { type ActiveFilterChip } from "@/components/discover/ActiveFilterChips";
import {
  DiscoverResultsSkeleton,
  FilterOptionsSkeleton,
  type FilterSkeletonSection,
  MarinaResultCardSkeleton,
} from "@/components/discover/DiscoverResultsSkeleton";
import ResultsProgressBar from "@/components/discover/ResultsProgressBar";
import MarinaCardImage from "@/components/discover/MarinaCardImage";
import DiscoverEmptyState from "@/components/discover/DiscoverEmptyState";
import {
  DEFAULT_DISCOVER_FILTERS,
  PRICE_MAX,
  countActiveFilters,
  fromIsoDay,
  metersToUnit,
  parseDiscoverFilters,
  serializeDiscoverFilters,
  toMarinaSearchParams,
  toggleInList,
  type DiscoverFilters,
} from "@/lib/discoverFilters";
import { useRecentlyViewed } from "@/lib/recentlyViewed";
import type { MarinaSearchSort } from "@shared/api";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  fetchMarinaFilters,
  searchMarinas,
  loadMoreMarinas,
  updateSearchParams,
  setViewType,
} from "@/store/slices/discoverySlice";
import {
  selectDiscoveryViewData,
  selectFilterOptionsData,
  selectLoadMoreLoading,
  selectPagination,
  selectResultsVersion,
  selectSearchError,
  selectSearchLoading,
} from "@/store/selectors/discoverySelectors";

/** Mirrors the loaded sidebar below (order, rows shown before "Show all"): keeps the page still when options load. */
const FILTER_SKELETON: FilterSkeletonSection[] = [
  { kind: "select" }, // marina type
  { kind: "checks", rows: 6, more: true }, // amenities
  { kind: "checks", rows: 6, more: true }, // features
  { kind: "select" }, // protection
  { kind: "checks", rows: 5, more: true }, // seabed
  { kind: "checks", rows: 5 }, // mooring
  { kind: "checks", rows: 4, more: true }, // anchorage
  { kind: "checks", rows: 6, more: true }, // points of interest
];

const SORT_RECOMMENDED = "recommended";
const ANY = "all";

const Discover = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { t, appLocale } = useGuestLocale();
  const [urlSearchParams, setUrlSearchParams] = useSearchParams();

  // Redux selectors
  const { marinas, viewType } = useAppSelector(selectDiscoveryViewData);
  // Result states read the exact flags (the combined "loading" also covers filters / load more).
  const searchLoading = useAppSelector(selectSearchLoading);
  const loadMoreLoading = useAppSelector(selectLoadMoreLoading);
  const searchError = useAppSelector(selectSearchError);
  const resultsVersion = useAppSelector(selectResultsVersion);
  const { filters: options, loading: filtersLoading } = useAppSelector(
    selectFilterOptionsData,
  );
  const pagination = useAppSelector(selectPagination);
  const recentlyViewed = useRecentlyViewed();
  const [lengthUnit, setLengthUnit] = useLengthUnit(appLocale);

  // Every filter lives in one object that mirrors the URL (back / refresh / share keep them).
  const [filters, setFilters] = useState<DiscoverFilters>(() =>
    parseDiscoverFilters(urlSearchParams),
  );
  const patch = useCallback(
    (next: Partial<DiscoverFilters>) => setFilters((f) => ({ ...f, ...next })),
    [],
  );
  /** Query string we last wrote or adopted: anything else in the URL came from outside. */
  const lastUrlRef = useRef(urlSearchParams.toString());
  const setUrlRef = useRef(setUrlSearchParams);
  setUrlRef.current = setUrlSearchParams;
  const firstSearchRef = useRef(true);
  /** Filters as last sent to the API: differs from the current ones during the debounce. */
  const filtersKey = useMemo(() => serializeDiscoverFilters(filters).toString(), [filters]);
  const [sentKey, setSentKey] = useState<string | null>(null);
  // Mobile: results sit below the filters; ShowResultsBar points to them after each filter change.
  const resultsRef = useRef<HTMLDivElement>(null);
  const [filterVersion, setFilterVersion] = useState(0);

  // Filter labels (amenity / business type names) follow the site language.
  useEffect(() => {
    dispatch(fetchMarinaFilters());
  }, [dispatch, appLocale]);

  // Back / forward or a link to /discover?… while already here: adopt the URL's filters.
  useEffect(() => {
    const qs = urlSearchParams.toString();
    if (qs === lastUrlRef.current) return;
    lastUrlRef.current = qs;
    setFilters(parseDiscoverFilters(urlSearchParams));
  }, [urlSearchParams]);

  // Search right away on load, then debounced while filters change; the URL follows.
  useEffect(() => {
    const run = () => {
      const params = toMarinaSearchParams(filters);
      dispatch(updateSearchParams(params));
      dispatch(searchMarinas(params));
      const qs = serializeDiscoverFilters(filters).toString();
      setSentKey(qs);
      if (qs !== lastUrlRef.current) {
        lastUrlRef.current = qs;
        setUrlRef.current(new URLSearchParams(qs), { replace: true });
      }
    };
    if (firstSearchRef.current) {
      firstSearchRef.current = false;
      run();
      return;
    }
    const timeoutId = window.setTimeout(() => {
      run();
      setFilterVersion((v) => v + 1);
    }, 350);
    return () => window.clearTimeout(timeoutId);
  }, [filters, dispatch]);

  // Clear filters (the chosen sort order is a preference, not a filter: it stays).
  const handleClearFilters = () =>
    setFilters((f) => ({ ...DEFAULT_DISCOVER_FILTERS, sort: f.sort }));

  const activeCount = countActiveFilters(filters);

  /*
   * Result states. "pending" starts the moment a filter changes (not 350 ms later when the request
   * leaves), so feedback is instant; it ends when the newest search answers.
   *  - first load / nothing on screen → card skeletons
   *  - results on screen → keep them, dimmed with a sweep + progress bar (no layout jump)
   *  - settled with 0 → empty state with one-tap ways out; failed → error with retry
   */
  const pending = searchLoading || sentKey !== filtersKey;
  const hasLoaded = resultsVersion > 0;
  const refreshing = pending && marinas.length > 0;
  const showSkeleton = marinas.length === 0 && (pending || !hasLoaded) && !(searchError && !pending);
  const showError = !!searchError && !pending;
  const showEmpty = hasLoaded && !pending && !searchError && marinas.length === 0;
  const retrySearch = () => dispatch(searchMarinas(toMarinaSearchParams(filters)));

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

  const priceActive = filters.minPrice > 0 || filters.maxPrice < PRICE_MAX;
  const priceLabel = `${formatPrice(filters.minPrice)} – ${
    filters.maxPrice >= PRICE_MAX ? `${formatPrice(PRICE_MAX)}+` : formatPrice(filters.maxPrice)
  }`;
  const lengthLabel = (m: number) =>
    `${new Intl.NumberFormat(appLocale).format(metersToUnit(m, lengthUnit))} ${t(`site.discover.filters.boat.${lengthUnit}`)}`;
  const bookableTotal = useMemo(
    () => (options?.locationTree ?? []).reduce((sum, c) => sum + c.bookable, 0),
    [options?.locationTree],
  );

  // Removable chips for everything narrowing the results.
  const chips: ActiveFilterChip[] = [];
  const placeLabel = locationLabel(options?.locationTree, filters);
  if (placeLabel)
    chips.push({ key: "place", label: placeLabel, onRemove: () => patch({ q: "", country: "", state: "", city: "" }) });
  if (filters.checkIn) {
    const day = (iso: string) => {
      const d = fromIsoDay(iso);
      return d ? new Intl.DateTimeFormat(appLocale, { month: "short", day: "numeric" }).format(d) : "…";
    };
    chips.push({
      key: "dates",
      label: `${day(filters.checkIn)} – ${filters.checkOut ? day(filters.checkOut) : "…"}`,
      onRemove: () => patch({ checkIn: "", checkOut: "" }),
    });
  }
  if (filters.bookableOnly)
    chips.push({ key: "bookable", label: t("site.discover.filters.bookableNow"), onRemove: () => patch({ bookableOnly: false }) });
  if (filters.boatLengthM > 0)
    chips.push({
      key: "length",
      label: t("site.discover.filters.chips.length", { value: lengthLabel(filters.boatLengthM) }),
      onRemove: () => patch({ boatLengthM: 0 }),
    });
  if (filters.draftM > 0)
    chips.push({
      key: "draft",
      label: t("site.discover.filters.chips.draft", { value: lengthLabel(filters.draftM) }),
      onRemove: () => patch({ draftM: 0 }),
    });
  if (priceActive)
    chips.push({ key: "price", label: priceLabel, onRemove: () => patch({ minPrice: 0, maxPrice: PRICE_MAX }) });
  const businessType = options?.businessTypes?.find((b) => String(b.id) === filters.businessTypeId);
  if (businessType)
    chips.push({ key: "type", label: businessType.name, onRemove: () => patch({ businessTypeId: "" }) });
  const protection = options?.protectionLevels?.find((l) => l.value === filters.protectionLevel);
  if (protection)
    chips.push({ key: "protection", label: protection.label, onRemove: () => patch({ protectionLevel: "" }) });
  const listChips = <V extends string | number>(
    key: keyof DiscoverFilters,
    selected: V[],
    lookup: (v: V) => string | undefined,
  ) => {
    for (const v of selected) {
      const label = lookup(v);
      if (label)
        chips.push({
          key: `${String(key)}:${v}`,
          label,
          onRemove: () => setFilters((f) => ({ ...f, [key]: (f[key] as V[]).filter((x) => x !== v) })),
        });
    }
  };
  listChips("amenities", filters.amenities, (v) => options?.amenityTypes?.find((a) => a.slug === v)?.name);
  listChips("marinaFeatures", filters.marinaFeatures, (v) => options?.marinaFeatures?.find((a) => a.key === v)?.name);
  listChips("seabedTypes", filters.seabedTypes, (v) => options?.seabedTypes?.find((a) => a.id === v)?.name);
  listChips("mooringTypes", filters.mooringTypes, (v) => options?.mooringTypes?.find((a) => a.id === v)?.name);
  listChips("anchorageTypes", filters.anchorageTypes, (v) => options?.anchorageTypes?.find((a) => a.id === v)?.name);
  listChips("pointTypes", filters.pointTypes, (v) => options?.pointTypes?.find((a) => a.id === v)?.name);

  // Fast, capped reveal: 20 cards used to take 2 s (0.1 s stagger); now the last starts by ~0.35 s.
  const itemVariants = {
    hidden: { opacity: 0, y: 18, scale: 0.98 },
    visible: (i: number) => ({
      opacity: 1,
      y: 0,
      scale: 1,
      transition: { delay: Math.min(i % 20, 8) * 0.045, duration: 0.4, ease: [0.22, 1, 0.36, 1] },
    }),
  };

  const sectionLabel = "text-navy-900 font-bold flex items-center gap-2";
  const selectTrigger = "h-11 rounded-xl border-navy-100 bg-navy-50/50";

  return (
    <Layout>
      <MotionConfig reducedMotion="user">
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
              // Never a scroll anchor: its content swaps (skeleton → options, "Show all"), and on phones Chrome
              // anchored to it and jumped the page ~900px while the visitor was already looking at results.
              className="w-full lg:w-80 shrink-0 space-y-6 [overflow-anchor:none]"
            >
              <Card className="shadow-2xl border-none ring-1 ring-navy-200/50 overflow-hidden">
                <CardHeader className="bg-navy-900 text-white py-6">
                  <CardTitle className="flex items-center gap-2 text-xl font-bold">
                    <Filter className="w-5 h-5 text-ocean-400" />
                    {t("site.discover.filters.title")}
                    <AnimatePresence>
                      {activeCount > 0 && (
                        <motion.span
                          key="count"
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          exit={{ scale: 0 }}
                          className="flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-bold text-primary-foreground"
                        >
                          {activeCount}
                        </motion.span>
                      )}
                    </AnimatePresence>
                    {filtersLoading && (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-7">
                  {/* Bookable now */}
                  <label
                    htmlFor="discover-bookable-only"
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors ${
                      filters.bookableOnly ? "border-primary/40 bg-primary/5" : "border-navy-100 hover:border-primary/30"
                    }`}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Sparkles className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold text-navy-900">
                        {t("site.discover.filters.bookableNow")}
                        {bookableTotal > 0 && (
                          <span className="ml-1.5 font-medium text-muted-foreground">
                            ({new Intl.NumberFormat(appLocale).format(bookableTotal)})
                          </span>
                        )}
                      </span>
                      <span className="block text-xs text-muted-foreground">{t("site.discover.filters.bookableNowHint")}</span>
                    </span>
                    <Switch
                      id="discover-bookable-only"
                      checked={filters.bookableOnly}
                      onCheckedChange={(v) => patch({ bookableOnly: v })}
                    />
                  </label>

                  {/* Where */}
                  <div className="space-y-3">
                    <Label className={sectionLabel}>
                      <MapPin className="w-4 h-4 text-primary" />
                      {t("site.discover.filters.location")}
                    </Label>
                    <LocationSearch
                      tree={options?.locationTree}
                      value={filters}
                      onChange={(v) => patch(v)}
                      onSelectMarina={(slug) => navigate(`/discover/${slug}`)}
                    />
                  </div>

                  {/* When */}
                  <div className="space-y-3">
                    <Label className={sectionLabel}>
                      <Calendar className="w-4 h-4 text-primary" />
                      {t("site.discover.filters.dates")}
                    </Label>
                    <DateRangeField
                      checkIn={filters.checkIn}
                      checkOut={filters.checkOut}
                      onChange={(checkIn, checkOut) => patch({ checkIn, checkOut })}
                    />
                  </div>

                  <Separator className="bg-navy-100" />

                  {/* Your boat */}
                  <BoatSizeFields
                    lengthM={filters.boatLengthM}
                    draftM={filters.draftM}
                    onChange={({ lengthM, draftM }) => patch({ boatLengthM: lengthM, draftM })}
                    unit={lengthUnit}
                    onUnitChange={setLengthUnit}
                  />

                  <Separator className="bg-navy-100" />

                  {/* Price Range */}
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <Label className={sectionLabel}>
                        <DollarSign className="w-4 h-4 text-primary" />
                        {t("site.discover.filters.pricePerDay")}
                      </Label>
                      <span className="text-xs font-bold text-primary">{priceLabel}</span>
                    </div>
                    <Slider
                      value={[filters.minPrice, filters.maxPrice]}
                      max={PRICE_MAX}
                      step={10}
                      minStepsBetweenThumbs={1}
                      onValueChange={([minPrice, maxPrice]) => patch({ minPrice, maxPrice })}
                      className="py-4"
                    />
                    <AnimatePresence initial={false}>
                      {priceActive && !filters.bookableOnly && (
                        <motion.p
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          className="flex items-start gap-2 rounded-lg bg-accent/10 p-2.5 text-xs text-navy-700"
                        >
                          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                          {t("site.discover.filters.priceBookableOnly")}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>

                  <Separator className="bg-navy-100" />

                  {/* Option lists arrive with /filters: hold their space instead of popping in. */}
                  {!options && filtersLoading && <FilterOptionsSkeleton sections={FILTER_SKELETON} />}

                  {/* Business Type */}
                  {options?.businessTypes && options.businessTypes.length > 0 && (
                    <div className="space-y-3">
                      <Label className={sectionLabel}>
                        <Anchor className="w-4 h-4 text-primary" />
                        {t("site.discover.filters.marinaType")}
                      </Label>
                      <Select
                        value={filters.businessTypeId || ANY}
                        onValueChange={(v) => patch({ businessTypeId: v === ANY ? "" : v })}
                      >
                        <SelectTrigger className={selectTrigger}>
                          <SelectValue placeholder={t("site.discover.filters.allTypes")} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={ANY}>{t("site.discover.filters.allTypes")}</SelectItem>
                          {options.businessTypes.map((type) => (
                            <SelectItem key={type.id} value={type.id.toString()}>
                              {type.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <FilterCheckboxGroup
                    icon={Zap}
                    title={t("site.discover.filters.amenities")}
                    idPrefix="amenity"
                    options={(options?.amenityTypes ?? []).map((a) => ({ value: a.slug, label: a.name }))}
                    selected={filters.amenities}
                    onToggle={(v) => patch({ amenities: toggleInList(filters.amenities, v) })}
                  />

                  <FilterCheckboxGroup
                    icon={Settings}
                    title={t("site.discover.filters.marinaFeatures")}
                    idPrefix="feature"
                    options={(options?.marinaFeatures ?? []).map((f) => ({ value: f.key, label: f.name }))}
                    selected={filters.marinaFeatures}
                    onToggle={(v) => patch({ marinaFeatures: toggleInList(filters.marinaFeatures, v) })}
                  />

                  <Separator className="bg-navy-100" />

                  {/* Anchorage Protection Level */}
                  {options?.protectionLevels && options.protectionLevels.length > 0 && (
                    <div className="space-y-3">
                      <Label className={sectionLabel}>
                        <Shield className="w-4 h-4 text-primary" />
                        {t("site.discover.filters.protectionLevel")}
                      </Label>
                      <Select
                        value={filters.protectionLevel || ANY}
                        onValueChange={(v) => patch({ protectionLevel: v === ANY ? "" : v })}
                      >
                        <SelectTrigger className={selectTrigger}>
                          <SelectValue placeholder={t("site.discover.filters.allLevels")} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={ANY}>{t("site.discover.filters.allLevels")}</SelectItem>
                          {options.protectionLevels.map((level) => (
                            <SelectItem key={level.value} value={level.value}>
                              {level.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <FilterCheckboxGroup
                    icon={Mountain}
                    title={t("site.discover.filters.seabedTypes")}
                    idPrefix="seabed"
                    initialVisible={5}
                    options={(options?.seabedTypes ?? []).map((o) => ({ value: o.id, label: o.name }))}
                    selected={filters.seabedTypes}
                    onToggle={(v) => patch({ seabedTypes: toggleInList(filters.seabedTypes, v) })}
                  />
                  <FilterCheckboxGroup
                    icon={Anchor}
                    title={t("site.discover.filters.mooringTypes")}
                    idPrefix="mooring"
                    initialVisible={5}
                    options={(options?.mooringTypes ?? []).map((o) => ({ value: o.id, label: o.name }))}
                    selected={filters.mooringTypes}
                    onToggle={(v) => patch({ mooringTypes: toggleInList(filters.mooringTypes, v) })}
                  />
                  <FilterCheckboxGroup
                    icon={Compass}
                    title={t("site.discover.filters.anchorageTypes")}
                    idPrefix="anchorage"
                    initialVisible={4}
                    options={(options?.anchorageTypes ?? []).map((o) => ({ value: o.id, label: o.name }))}
                    selected={filters.anchorageTypes}
                    onToggle={(v) => patch({ anchorageTypes: toggleInList(filters.anchorageTypes, v) })}
                  />
                  <FilterCheckboxGroup
                    icon={MapPinIcon}
                    title={t("site.discover.filters.pointsOfInterest")}
                    idPrefix="point"
                    options={(options?.pointTypes ?? []).map((o) => ({ value: o.id, label: o.name }))}
                    selected={filters.pointTypes}
                    onToggle={(v) => patch({ pointTypes: toggleInList(filters.pointTypes, v) })}
                  />

                  <Button
                    variant="ghost"
                    className="w-full text-navy-400 hover:text-navy-900 hover:bg-navy-50 font-bold text-xs uppercase tracking-widest"
                    onClick={handleClearFilters}
                    disabled={activeCount === 0}
                  >
                    {t("site.discover.filters.clearAll")}
                  </Button>
                </CardContent>
              </Card>

              {/* Recently Viewed (this browser) */}
              {recentlyViewed.length > 0 && (
                <Card className="shadow-xl border-none ring-1 ring-navy-200/50 bg-white p-6 space-y-4">
                  <h3 className="text-sm font-bold text-navy-900 uppercase tracking-widest flex items-center gap-2">
                    <Clock className="w-4 h-4 text-primary" />
                    {t("site.discover.recentlyViewed")}
                  </h3>
                  <div className="space-y-3">
                    {recentlyViewed.map((m) => (
                      <Link
                        key={m.slug}
                        to={`/discover/${m.slug}`}
                        className="flex items-center gap-3 group rounded-xl -mx-2 px-2 py-1.5 transition-colors hover:bg-primary/5"
                      >
                        <div className="w-11 h-11 rounded-lg bg-navy-50 flex items-center justify-center shrink-0 overflow-hidden">
                          {m.imageUrl ? (
                            <img src={m.imageUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
                          ) : (
                            <Anchor className="w-5 h-5 text-navy-400 group-hover:text-primary" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-navy-900 group-hover:text-primary transition-colors">
                            {m.name}
                          </p>
                          <p className="truncate text-xs text-navy-400">
                            {[m.city, m.region].filter(Boolean).join(", ")}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </Card>
              )}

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
              <div className="relative overflow-hidden space-y-3 bg-white p-4 rounded-2xl shadow-sm border border-navy-50">
              <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                <div className="flex items-center gap-4">
                  <h2 className="flex items-center gap-2 text-xl font-bold text-navy-900">
                    {!hasLoaded || showSkeleton ? (
                      <span className="inline-block h-6 w-28 rounded-md skeleton-shimmer align-middle" />
                    ) : (
                      <motion.span
                        key={pagination.total}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: pending ? 0.45 : 1, y: 0 }}
                        transition={{ duration: 0.25 }}
                      >
                        {t("site.discover.toolbar.results", { count: pagination.total })}
                      </motion.span>
                    )}
                    <AnimatePresence>
                      {refreshing && (
                        <motion.span
                          initial={{ opacity: 0, scale: 0.6 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.6 }}
                          className="flex items-center gap-1.5 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary"
                        >
                          <Loader2 className="h-3 w-3 animate-spin" />
                          <span className="hidden sm:inline">{t("site.discover.results.updating")}</span>
                        </motion.span>
                      )}
                    </AnimatePresence>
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
                  <Select
                    value={filters.sort || SORT_RECOMMENDED}
                    onValueChange={(v) => patch({ sort: v === SORT_RECOMMENDED ? "" : (v as MarinaSearchSort) })}
                  >
                    <SelectTrigger className="w-full sm:w-48 border-none bg-navy-50/50 hover:bg-navy-50 font-bold text-navy-900 rounded-xl px-4">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={SORT_RECOMMENDED}>{t("site.discover.toolbar.sortRecommended")}</SelectItem>
                      <SelectItem value="rating">{t("site.discover.toolbar.sortTopRated")}</SelectItem>
                      <SelectItem value="price_asc">{t("site.discover.toolbar.sortPriceLow")}</SelectItem>
                      <SelectItem value="price_desc">{t("site.discover.toolbar.sortPriceHigh")}</SelectItem>
                      <SelectItem value="name">{t("site.discover.toolbar.sortName")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <ActiveFilterChips chips={chips} onClearAll={handleClearFilters} />
              <ResultsProgressBar active={pending && hasLoaded} />
              </div>

              {/* Screen readers hear the new count once results settle. */}
              <p className="sr-only" aria-live="polite">
                {hasLoaded && !pending && !searchError ? t("site.discover.results.announce", { count: pagination.total }) : ""}
              </p>

              <AnimatePresence mode="wait">
                {viewType === "map" ? (
                  <motion.div
                    key="map-view"
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    className="w-full"
                  >
                    {showSkeleton ? (
                      <DiscoverMapSkeleton />
                    ) : showError ? (
                      <DiscoverEmptyState variant="error" onRetry={retrySearch} />
                    ) : showEmpty ? (
                      <DiscoverEmptyState variant="empty" chips={chips} onClearAll={handleClearFilters} />
                    ) : (
                    <Card className="relative h-[500px] sm:h-[750px] shadow-2xl border-none overflow-hidden group ring-1 ring-navy-200/50">
                      <AnimatePresence>
                        {refreshing && (
                          <motion.div
                            initial={{ opacity: 0, y: -12 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -12 }}
                            className="absolute left-1/2 top-24 z-[500] flex -translate-x-1/2 items-center gap-2 rounded-full bg-background/95 px-4 py-2 text-xs font-semibold text-primary shadow-lg ring-1 ring-border backdrop-blur"
                          >
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            {t("site.discover.results.mapUpdating")}
                          </motion.div>
                        )}
                      </AnimatePresence>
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
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="relative"
                    aria-busy={pending}
                  >
                  {/* Stale results stay put while a new search runs: dimmed after a beat (no flicker on fast answers). */}
                  <motion.div
                    key={`results-${resultsVersion}`}
                    initial="hidden"
                    animate="visible"
                    data-testid="discover-results"
                    className="grid md:grid-cols-2 xl:grid-cols-3 gap-6"
                    style={{ pointerEvents: refreshing ? "none" : undefined }}
                  >
                    {showSkeleton ? (
                      <DiscoverResultsSkeleton count={6} label={t("site.discover.results.loading")} />
                    ) : showError ? (
                      <DiscoverEmptyState variant="error" onRetry={retrySearch} />
                    ) : showEmpty ? (
                      <DiscoverEmptyState variant="empty" chips={chips} onClearAll={handleClearFilters} />
                    ) : (
                    <>
                    {marinas.map((marina, index) => {
                      const availability = getAvailabilityStatus(marina);
                      const amenityIcons = getAmenityIcons(marina.amenities);

                      return (
                        <motion.div
                          key={marina.id}
                          custom={index}
                          variants={itemVariants}
                          animate={refreshing ? { opacity: 0.4, scale: 0.985, filter: "saturate(0.4)", transition: { delay: 0.12, duration: 0.25 } } : "visible"}
                        >
                          <Link
                            to={`/discover/${marina.slug}`}
                            className="block"
                            data-testid="marina-card"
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
                                      <MarinaCardImage
                                        src={marina.primary_image_url}
                                        alt={marina.name}
                                        className="group-hover:scale-105"
                                        fallback={
                                          <div className="h-full bg-gradient-ocean flex items-center justify-center">
                                            <Anchor className="w-12 h-12 text-white/80" />
                                          </div>
                                        }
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
                    <AnimatePresence>
                      {loadMoreLoading &&
                        [0, 1, 2].map((i) => <MarinaResultCardSkeleton key={`more-${i}`} index={i} />)}
                    </AnimatePresence>
                    </>
                    )}
                  </motion.div>
                  {/* Light sweep across the dimmed results while the new ones load. */}
                  <AnimatePresence>
                    {refreshing && (
                      <motion.div
                        aria-hidden
                        className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1, transition: { delay: 0.12 } }}
                        exit={{ opacity: 0 }}
                      >
                        <motion.div
                          className="absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-background/70 to-transparent"
                          animate={{ x: ["0%", "400%"] }}
                          transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>
                  </motion.div>
                )}
              </AnimatePresence>

              {viewType === "list" && pagination.hasMore && marinas.length > 0 && !showSkeleton && (
                <Button
                  variant="ghost"
                  className="w-full h-14 rounded-2xl hover:bg-white text-navy-500 hover:text-ocean-600 font-bold transition-all border-dashed border-2 border-navy-100 mt-8"
                  onClick={handleLoadMore}
                  disabled={loadMoreLoading || pending}
                >
                  {loadMoreLoading ? (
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
        loading={pending}
      />
      </MotionConfig>
    </Layout>
  );
};

export default Discover;
