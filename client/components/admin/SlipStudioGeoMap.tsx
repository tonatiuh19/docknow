import { useEffect, useRef, useState, type SyntheticEvent } from "react";
import {
  Check,
  Copy,
  Eye,
  Expand,
  MapPin,
  Maximize2,
  Minimize2,
  Move,
  Pentagon,
  PlugZap,
  Ship,
  Square,
  Waves,
  Magnet,
  Tags,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { resolveBasemapTileConfig } from "@/lib/basemapTiles";
import {
  closeRing,
  defaultSlipGeoMapState,
  parseSlipGeoMapState,
  rectRingFromCenter,
  ringCentroid,
  rotateRing,
  setRingVertex,
  snapLngLatToVertices,
  translateRing,
  translateRingByLngLat,
  newSlipGeoExtraId,
  SLIP_GEO_MARKER_KINDS,
  type LngLat,
  type SlipGeoMarker,
  type SlipGeoMarkerKind,
  type SlipGeoPontoon,
  type SlipGeoFeature,
  type SlipGeoMapState,
  type SlipStudioBasemapId,
} from "@shared/slipLayoutGeo";
import type { SlipStudioOpsItem } from "@shared/slipStudio";
import {
  BERTH_MAP_STYLE,
  BOAT_HULL_STYLE,
  INFRA_STYLE,
  SLIP_OPS_FILL,
} from "@/components/admin/SlipStudioLegend";
import {
  berthAxisFromRing,
  berthMapStatus,
  buildBoatHull,
  hullKindFromBoatType,
  pointInRing,
  resolveBowForward,
  type BerthMapStatus,
} from "@shared/slipBoatHull";
import { formatFeetFromMeters } from "@shared/units";
import { useAppLocale } from "@/i18n/useAppLocale";
import { cn } from "@/lib/utils";
import "leaflet/dist/leaflet.css";

type SlipLike = {
  id: number;
  slip_number: string;
  length_meters: number | null;
  width_meters: number | null;
  dock_id?: number | null;
  berth_type?: "fixed" | "floating" | "mooring" | null;
  is_available?: boolean;
  is_reserved?: boolean;
};

type DockLike = { id: number; name: string };

type DrawTool = "select" | "rect" | "polygon" | "marker" | "pontoon";
type LabelMode = "hover" | "always";

const LABEL_MODE_KEY = "docknow.slipStudio.geoLabelMode";
const SHOW_BOATS_KEY = "docknow.slipStudio.geoShowBoats";

export type SlipBoatMoveRequest = {
  bookingId: number;
  fromSlipId: number;
  toSlipId: number;
};

const INFRA_GLYPH: Record<SlipGeoMarkerKind, string> = {
  pedestal: "⚡",
  water: "💧",
  fuel: "⛽",
  pumpout: "♻️",
  office: "⚓",
};

interface SlipStudioGeoMapProps {
  marinaName: string;
  marinaLat: number | null | undefined;
  marinaLng: number | null | undefined;
  slips: SlipLike[];
  docks?: DockLike[];
  features: SlipGeoFeature[];
  mapState: SlipGeoMapState | null;
  opsBySlipId: Map<number, SlipStudioOpsItem>;
  selectedSlipId: number | null;
  pendingSlipId: number | null;
  canEdit: boolean;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  onSelectSlip: (slipId: number | null) => void;
  onFeaturesChange: (features: SlipGeoFeature[]) => void;
  onMapStateChange: (state: SlipGeoMapState) => void;
  /** Ops day (YYYY-MM-DD) — drives arriving / departing hull states. */
  opsDate?: string;
  markers?: SlipGeoMarker[];
  pontoons?: SlipGeoPontoon[];
  onExtrasChange?: (next: {
    markers: SlipGeoMarker[];
    pontoons: SlipGeoPontoon[];
  }) => void;
  /** Live mode: a boat was dropped onto another berth. */
  onMoveBooking?: (move: SlipBoatMoveRequest) => void;
}

const ESRI_SAT =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
const VERTEX_CLASS = "docknow-vertex";
const DRAFT_CLASS = "docknow-draft";
const EDIT_PANE = "docknowBerthEdit";
const SNAP_METERS = 2.5;

const GEO_MAP_MAX_ZOOM = 22;

function ringToLatLngs(ring: LngLat[]): [number, number][] {
  return ring.map(([lng, lat]) => [lat, lng]);
}

function readShowBoats(): boolean {
  try {
    return localStorage.getItem(SHOW_BOATS_KEY) !== "0";
  } catch {
    return true;
  }
}

function formatShortDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function readLabelMode(): LabelMode {
  try {
    const raw = localStorage.getItem(LABEL_MODE_KEY);
    return raw === "always" ? "always" : "hover";
  } catch {
    return "hover";
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function occupancyForSlip(
  slip: SlipLike | undefined,
  ops: SlipStudioOpsItem | undefined,
): keyof typeof SLIP_OPS_FILL | "available" {
  if (ops?.occupancy) return ops.occupancy;
  if (slip && slip.is_available === false) return "inactive";
  if (slip?.is_reserved) return "blocked";
  return "available";
}

export default function SlipStudioGeoMap({
  marinaName,
  marinaLat,
  marinaLng,
  slips,
  docks = [],
  features,
  mapState,
  opsBySlipId,
  selectedSlipId,
  pendingSlipId,
  canEdit,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  onSelectSlip,
  onFeaturesChange,
  onMapStateChange,
  opsDate,
  markers = [],
  pontoons = [],
  onExtrasChange,
  onMoveBooking,
}: SlipStudioGeoMapProps) {
  const { t } = useAppLocale();
  const shellRef = useRef<HTMLDivElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const layerRef = useRef<import("leaflet").LayerGroup | null>(null);
  const streetsRef = useRef<import("leaflet").TileLayer | null>(null);
  const satRef = useRef<import("leaflet").TileLayer | null>(null);
  const toolRef = useRef<DrawTool>("select");
  const [tool, setToolState] = useState<DrawTool>("select");
  const [hasDraft, setHasDraft] = useState(false);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [labelMode, setLabelMode] = useState<LabelMode>(() => readLabelMode());
  const [focusMode, setFocusMode] = useState(false);
  const [selectionAnchor, setSelectionAnchor] = useState<{
    left: number;
    top: number;
    side: "left" | "right" | "below";
  } | null>(null);
  const draftRef = useRef<LngLat[]>([]);
  const pendingRef = useRef<number | null>(pendingSlipId);
  const featuresRef = useRef(features);
  const slipsRef = useRef(slips);
  const docksRef = useRef(docks);
  const selectedRef = useRef(selectedSlipId);
  const canEditRef = useRef(canEdit);
  const snapRef = useRef(true);
  const opsRef = useRef(opsBySlipId);
  const labelModeRef = useRef<LabelMode>(labelMode);
  const bodyDragRef = useRef(false);
  const tRef = useRef(t);
  tRef.current = t;
  const [showBoats, setShowBoats] = useState<boolean>(() => readShowBoats());
  const [markerKind, setMarkerKind] = useState<SlipGeoMarkerKind>("pedestal");
  const showBoatsRef = useRef(showBoats);
  const markerKindRef = useRef<SlipGeoMarkerKind>(markerKind);
  const opsDateRef = useRef(opsDate || new Date().toISOString().slice(0, 10));
  const markersRef = useRef(markers);
  const pontoonsRef = useRef(pontoons);
  const onExtrasRef = useRef(onExtrasChange);
  const onMoveRef = useRef(onMoveBooking);
  const berthPolysRef = useRef(
    new Map<
      number,
      {
        poly: import("leaflet").Polygon;
        color: string;
        weight: number;
        dashArray: string | null;
      }
    >(),
  );
  showBoatsRef.current = showBoats;
  markerKindRef.current = markerKind;
  opsDateRef.current = opsDate || new Date().toISOString().slice(0, 10);
  markersRef.current = markers;
  pontoonsRef.current = pontoons;
  onExtrasRef.current = onExtrasChange;
  onMoveRef.current = onMoveBooking;

  const statusForSlip = (
    slip: SlipLike | undefined,
    ops: SlipStudioOpsItem | undefined,
  ): BerthMapStatus =>
    berthMapStatus(
      ops,
      opsDateRef.current,
      occupancyForSlip(slip, undefined) as BerthMapStatus,
    );

  const commitExtras = (
    next: Partial<{ markers: SlipGeoMarker[]; pontoons: SlipGeoPontoon[] }>,
  ) => {
    const merged = {
      markers: next.markers ?? markersRef.current,
      pontoons: next.pontoons ?? pontoonsRef.current,
    };
    markersRef.current = merged.markers;
    pontoonsRef.current = merged.pontoons;
    onExtrasRef.current?.(merged);
  };

  const findBerthAt = (point: LngLat): number | null => {
    for (const feature of featuresRef.current) {
      if (pointInRing(point, feature.coordinates)) return feature.slipId;
    }
    return null;
  };

  const fallback = defaultSlipGeoMapState({
    latitude: marinaLat,
    longitude: marinaLng,
  });
  const resolved = parseSlipGeoMapState(mapState, fallback);

  const selectedFeature =
    features.find((f) => f.slipId === selectedSlipId) || null;

  const updateSelectionAnchor = (ring?: LngLat[]) => {
    const map = mapRef.current;
    const coords =
      ring ||
      featuresRef.current.find((f) => f.slipId === selectedRef.current)
        ?.coordinates;
    if (!map || !coords || coords.length < 2) {
      setSelectionAnchor(null);
      return;
    }
    const open = coords.length > 1 ? coords.slice(0, -1) : coords;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const [lng, lat] of open) {
      const pt = map.latLngToContainerPoint([lat, lng]);
      minX = Math.min(minX, pt.x);
      maxX = Math.max(maxX, pt.x);
      minY = Math.min(minY, pt.y);
      maxY = Math.max(maxY, pt.y);
    }
    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;
    const mapSize = map.getSize();
    const toolbarH = 110;
    const toolbarW = 220;
    const preferBelow = maxY + toolbarH + 8 < mapSize.y;
    if (preferBelow) {
      setSelectionAnchor({
        left: midX,
        top: Math.min(maxY + 12, mapSize.y - 8),
        side: "below",
      });
      return;
    }
    const preferRight = maxX + toolbarW + 12 < mapSize.x;
    setSelectionAnchor({
      left: preferRight ? maxX + 14 : Math.max(8, minX - 14),
      top: Math.min(Math.max(midY, 24), mapSize.y - 24),
      side: preferRight ? "right" : "left",
    });
  };

  useEffect(() => {
    pendingRef.current = pendingSlipId;
    featuresRef.current = features;
    slipsRef.current = slips;
    docksRef.current = docks;
    selectedRef.current = selectedSlipId;
    canEditRef.current = canEdit;
    snapRef.current = snapEnabled;
    opsRef.current = opsBySlipId;
    labelModeRef.current = labelMode;
    if (pendingSlipId) {
      toolRef.current = "rect";
      setToolState("rect");
    }
  }, [
    pendingSlipId,
    features,
    slips,
    docks,
    selectedSlipId,
    canEdit,
    snapEnabled,
    opsBySlipId,
    labelMode,
  ]);

  useEffect(() => {
    try {
      localStorage.setItem(SHOW_BOATS_KEY, showBoats ? "1" : "0");
    } catch {
      /* ignore */
    }
  }, [showBoats]);

  useEffect(() => {
    try {
      localStorage.setItem(LABEL_MODE_KEY, labelMode);
    } catch {
      /* ignore */
    }
  }, [labelMode]);

  // Enter focus studio when editing a selected berth; leave when Live Ops / no edit.
  useEffect(() => {
    if (!canEdit) {
      setFocusMode(false);
      return;
    }
    if (selectedSlipId != null) {
      setFocusMode(true);
    }
  }, [canEdit, selectedSlipId]);

  useEffect(() => {
    if (!focusMode) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setFocusMode(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    const fitTimer = window.setTimeout(() => {
      const map = mapRef.current;
      if (!map) return;
      map.invalidateSize({ animate: false });
      const feature = featuresRef.current.find(
        (f) => f.slipId === selectedRef.current,
      );
      if (feature?.coordinates?.length) {
        map.fitBounds(ringToLatLngs(feature.coordinates), {
          padding: [72, 72],
          maxZoom: 21,
          animate: true,
        });
      }
    }, 60);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      window.clearTimeout(fitTimer);
      window.setTimeout(() => {
        mapRef.current?.invalidateSize({ animate: false });
      }, 60);
    };
  }, [focusMode]);

  useEffect(() => {
    let cancelled = false;
    let resizeObserver: ResizeObserver | null = null;
    const boot = async () => {
      if (!wrapRef.current || mapRef.current) return;
      const L = await import("leaflet");
      if (cancelled || !wrapRef.current) return;
      const map = L.map(wrapRef.current, {
        zoomControl: true,
        attributionControl: true,
        doubleClickZoom: false,
        maxZoom: GEO_MAP_MAX_ZOOM,
      }).setView([resolved.lat, resolved.lng], resolved.zoom);

      const streetsCfg = resolveBasemapTileConfig({});
      streetsRef.current = L.tileLayer(streetsCfg.url, {
        attribution: streetsCfg.attribution,
        subdomains: streetsCfg.subdomains,
        maxZoom: GEO_MAP_MAX_ZOOM,
        maxNativeZoom: streetsCfg.maxZoom,
      });
      satRef.current = L.tileLayer(ESRI_SAT, {
        attribution: "Tiles &copy; Esri",
        maxZoom: GEO_MAP_MAX_ZOOM,
        maxNativeZoom: 20,
      });
      const start =
        resolved.basemap === "satellite" ? satRef.current : streetsRef.current;
      start.addTo(map);
      layerRef.current = L.layerGroup().addTo(map);
      if (!map.getPane(EDIT_PANE)) {
        map.createPane(EDIT_PANE);
        const pane = map.getPane(EDIT_PANE);
        if (pane) {
          // Above tooltip pane (650) so resize handles stay clickable.
          pane.style.zIndex = "680";
        }
      }
      mapRef.current = map;

      const invalidate = () => {
        map.invalidateSize({ animate: false });
        updateSelectionAnchor();
      };
      requestAnimationFrame(() => {
        invalidate();
        window.setTimeout(invalidate, 50);
        window.setTimeout(invalidate, 250);
      });
      resizeObserver = new ResizeObserver(() => {
        invalidate();
      });
      resizeObserver.observe(wrapRef.current);

      map.on("moveend zoomend", () => {
        const center = map.getCenter();
        onMapStateChange({
          lat: center.lat,
          lng: center.lng,
          zoom: map.getZoom(),
          basemap: toolBasemap(map),
        });
        updateSelectionAnchor();
      });

      map.on("click", (event) => {
        if (!canEditRef.current) return;
        if (bodyDragRef.current) return;
        const currentTool = toolRef.current;
        const latlng = event.latlng;
        const slipId = pendingRef.current ?? selectedRef.current;
        if (currentTool === "marker") {
          commitExtras({
            markers: [
              ...markersRef.current,
              {
                id: newSlipGeoExtraId("mk"),
                kind: markerKindRef.current,
                lng: latlng.lng,
                lat: latlng.lat,
              },
            ],
          });
          return;
        }
        if (currentTool === "rect") {
          if (!slipId) return;
          const slip = slipsRef.current.find((s) => s.id === slipId);
          const lengthMeters = Math.max(Number(slip?.length_meters) || 12, 4);
          const widthMeters = Math.max(Number(slip?.width_meters) || 4, 2);
          const ring = rectRingFromCenter({
            lat: latlng.lat,
            lng: latlng.lng,
            lengthMeters,
            widthMeters,
            headingDeg: 0,
          });
          draftRef.current = ring;
          setHasDraft(true);
          renderDraft(L, ring);
          return;
        }
        if (currentTool === "polygon" || currentTool === "pontoon") {
          draftRef.current = [...draftRef.current, [latlng.lng, latlng.lat]];
          setHasDraft(draftRef.current.length > 0);
          renderDraft(L, draftRef.current);
        }
      });

      map.on("dblclick", (event) => {
        if (toolRef.current !== "polygon" && toolRef.current !== "pontoon") {
          return;
        }
        L.DomEvent.stop(event);
        if (draftRef.current.length >= 3) {
          draftRef.current = closeRing(draftRef.current);
          setHasDraft(true);
          renderDraft(L, draftRef.current);
        }
      });

      redrawFeatures();
      window.addEventListener("resize", invalidate);
      (
        map as unknown as { __docknowInvalidate?: () => void }
      ).__docknowInvalidate = invalidate;
    };

    void boot();
    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      const map = mapRef.current as
        | (import("leaflet").Map & { __docknowInvalidate?: () => void })
        | null;
      if (map?.__docknowInvalidate) {
        window.removeEventListener("resize", map.__docknowInvalidate);
      }
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      mapRef.current?.invalidateSize({ animate: false });
      updateSelectionAnchor();
    }, 120);
    return () => window.clearTimeout(id);
  }, [selectedSlipId, opsBySlipId]);

  const toolBasemap = (map: import("leaflet").Map): SlipStudioBasemapId => {
    if (satRef.current && map.hasLayer(satRef.current)) return "satellite";
    return "streets";
  };

  const renderDraft = async (
    Lmod?: typeof import("leaflet"),
    ring?: LngLat[],
  ) => {
    const L = Lmod ?? (await import("leaflet"));
    const layer = layerRef.current;
    if (!layer) return;
    layer.eachLayer((item) => {
      const anyLayer = item as { options?: { className?: string } };
      if (anyLayer.options?.className === DRAFT_CLASS) {
        layer.removeLayer(item);
      }
    });
    const coords = ring ?? draftRef.current;
    if (coords.length < 2) return;
    L.polygon(ringToLatLngs(closeRing(coords)), {
      className: DRAFT_CLASS,
      color: "#0284c7",
      weight: 2,
      dashArray: "6 4",
      fillColor: "#38bdf8",
      fillOpacity: 0.35,
    }).addTo(layer);
  };

  const commitFeatureUpdate = (
    slipId: number,
    ring: LngLat[],
    kind?: SlipGeoFeature["kind"],
    headingDelta = 0,
  ) => {
    const existing = featuresRef.current.find((f) => f.slipId === slipId);
    const slip = slipsRef.current.find((s) => s.id === slipId);
    const prevHeading = existing?.headingDeg ?? 0;
    const next: SlipGeoFeature = {
      slipId,
      kind: kind || existing?.kind || "polygon",
      coordinates: closeRing(ring),
      headingDeg: (((prevHeading + headingDelta) % 360) + 360) % 360,
      lengthMeters:
        existing?.lengthMeters ?? (Number(slip?.length_meters) || undefined),
      widthMeters:
        existing?.widthMeters ?? (Number(slip?.width_meters) || undefined),
    };
    const rest = featuresRef.current.filter((f) => f.slipId !== slipId);
    const updated = [...rest, next];
    featuresRef.current = updated;
    onFeaturesChange(updated);
  };

  const buildSlipLabelHtml = (
    slip: SlipLike | undefined,
    feature: SlipGeoFeature,
    mode: LabelMode,
  ): string => {
    const translate = tRef.current;
    const ops = opsRef.current.get(feature.slipId);
    const occupancy = occupancyForSlip(slip, ops);
    const mapStatus = statusForSlip(slip, ops);
    const fill = BERTH_MAP_STYLE[mapStatus].stroke || SLIP_OPS_FILL[occupancy];
    const code = escapeHtml(slip?.slip_number || `#${feature.slipId}`);
    if (mode === "always") {
      return `<span class="docknow-slip-chip"><span class="docknow-slip-chip-dot" style="background:${fill}"></span>${code}</span>`;
    }
    const dock =
      slip?.dock_id != null
        ? docksRef.current.find((d) => d.id === slip.dock_id)?.name
        : null;
    const berthType = slip?.berth_type
      ? translate(`admin.slips.berthTypes.${slip.berth_type}`)
      : null;
    const lengthFt =
      slip?.length_meters != null
        ? formatFeetFromMeters(slip.length_meters)
        : null;
    const widthFt =
      slip?.width_meters != null
        ? formatFeetFromMeters(slip.width_meters)
        : null;
    const status = translate(`admin.slips.boats.status.${mapStatus}`);
    const meta: string[] = [];
    const booking = ops?.booking;
    if (booking) {
      const boat = booking.boat;
      if (boat) {
        const length =
          boat.lengthMeters != null
            ? formatFeetFromMeters(boat.lengthMeters)
            : null;
        const beam =
          boat.widthMeters != null
            ? formatFeetFromMeters(boat.widthMeters)
            : null;
        meta.push(
          `<strong class="docknow-slip-tip-strong">🛥 ${escapeHtml(boat.name)}</strong>${
            length && beam
              ? ` · ${escapeHtml(translate("admin.slips.boats.vesselSize", { length, beam }))}`
              : length
                ? ` · ${escapeHtml(length)}`
                : ""
          }`,
        );
      }
      if (booking.guest?.fullName) {
        meta.push(
          escapeHtml(
            translate("admin.slips.boats.guest", {
              name: booking.guest.fullName,
            }),
          ),
        );
      }
      meta.push(
        escapeHtml(
          translate("admin.slips.boats.stay", {
            from: formatShortDate(booking.checkInDate),
            to: formatShortDate(booking.checkOutDate),
          }),
        ),
      );
    }
    if (ops && ops.alertSeverity !== "none" && ops.alertReasons.length) {
      meta.push(
        `<span class="docknow-slip-tip-alert docknow-slip-tip-alert-${ops.alertSeverity}">${escapeHtml(
          translate("admin.slips.boats.alerts", {
            count: ops.alertReasons.length,
          }),
        )}</span>`,
      );
    }
    if (dock) {
      meta.push(
        escapeHtml(translate("admin.slips.geo.tipDock", { name: dock })),
      );
    }
    if (berthType) meta.push(escapeHtml(berthType));
    if (lengthFt && widthFt) {
      meta.push(
        escapeHtml(
          translate("admin.slips.geo.tipSize", {
            length: lengthFt,
            width: widthFt,
          }),
        ),
      );
    }
    meta.push(
      `<span class="docknow-slip-tip-status">${escapeHtml(status)}</span>`,
    );
    meta.push(
      escapeHtml(translate("admin.slips.geo.tipId", { id: feature.slipId })),
    );
    const rows = meta
      .map((line) => `<span class="docknow-slip-tip-row">${line}</span>`)
      .join("");
    return `<div class="docknow-slip-tip"><div class="docknow-slip-tip-title"><span class="docknow-slip-chip-dot" style="background:${fill}"></span>${code}</div><div class="docknow-slip-tip-meta">${rows}</div></div>`;
  };

  const bindSlipLabel = (
    poly: import("leaflet").Polygon,
    feature: SlipGeoFeature,
    slip: SlipLike | undefined,
    opts?: { suppressHover?: boolean },
  ) => {
    const mode = labelModeRef.current;
    poly.unbindTooltip();
    // While editing a selected berth, hide sticky hover tips so they don't
    // cover the polygon / block drag + resize handles.
    if (opts?.suppressHover) {
      return;
    }
    const html = buildSlipLabelHtml(slip, feature, mode);
    const useChip = mode === "always";
    poly.bindTooltip(html, {
      permanent: useChip,
      direction: useChip ? "center" : "top",
      offset: useChip ? [0, 0] : [0, -10],
      sticky: !useChip,
      opacity: 1,
      interactive: false,
      className: useChip ? "docknow-slip-label" : "docknow-slip-tip-wrap",
    });
  };

  const drawPontoons = (
    L: typeof import("leaflet"),
    layer: import("leaflet").LayerGroup,
  ) => {
    const editable = canEditRef.current;
    for (const pontoon of pontoonsRef.current) {
      const poly = L.polygon(ringToLatLngs(pontoon.coordinates), {
        color: INFRA_STYLE.pontoonStroke,
        weight: 1,
        fillColor: INFRA_STYLE.pontoonFill,
        fillOpacity: 0.95,
        className: "docknow-pontoon",
        interactive: editable,
        bubblingMouseEvents: true,
      });
      if (editable) {
        poly.bindTooltip(
          escapeHtml(
            pontoon.name || tRef.current("admin.slips.infra.pontoonName"),
          ),
          { sticky: true, className: "docknow-infra-tip", opacity: 1 },
        );
        poly.on("contextmenu", (event) => {
          L.DomEvent.stop(event);
          commitExtras({
            pontoons: pontoonsRef.current.filter((p) => p.id !== pontoon.id),
          });
        });
      }
      poly.addTo(layer);
    }
  };

  const drawMarkers = (
    L: typeof import("leaflet"),
    layer: import("leaflet").LayerGroup,
  ) => {
    const editable = canEditRef.current;
    for (const item of markersRef.current) {
      const marker = L.marker([item.lat, item.lng], {
        draggable: editable,
        keyboard: false,
        bubblingMouseEvents: false,
        icon: L.divIcon({
          className: "docknow-infra-marker-wrap",
          html: `<div class="docknow-infra-marker docknow-infra-${item.kind}">${INFRA_GLYPH[item.kind]}</div>`,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        }),
      });
      marker.bindTooltip(
        escapeHtml(
          item.label || tRef.current(`admin.slips.infra.kinds.${item.kind}`),
        ),
        {
          direction: "top",
          offset: [0, -12],
          className: "docknow-infra-tip",
          opacity: 1,
        },
      );
      if (editable) {
        marker.on("dragend", () => {
          const ll = marker.getLatLng();
          commitExtras({
            markers: markersRef.current.map((m) =>
              m.id === item.id ? { ...m, lng: ll.lng, lat: ll.lat } : m,
            ),
          });
        });
        marker.on("contextmenu", (event) => {
          L.DomEvent.stop(event);
          commitExtras({
            markers: markersRef.current.filter((m) => m.id !== item.id),
          });
        });
      }
      marker.addTo(layer);
    }
  };

  const drawBoat = (
    L: typeof import("leaflet"),
    layer: import("leaflet").LayerGroup,
    map: import("leaflet").Map,
    feature: SlipGeoFeature,
    slip: SlipLike | undefined,
    ops: SlipStudioOpsItem | undefined,
    status: BerthMapStatus,
  ) => {
    const booking = ops?.booking;
    // Holder away (temporary exit): berth is empty, show it as sub-lettable.
    if (!showBoatsRef.current || !booking || status === "sublettable") return;
    const axis = berthAxisFromRing(feature.coordinates);
    if (!axis || axis.lengthMeters < 1 || axis.widthMeters < 0.5) return;
    const boat = booking.boat;
    const kind = hullKindFromBoatType(boat?.boatTypeSlug);
    let sternToward: { lat: number; lng: number } | null = null;
    let nearest = Infinity;
    for (const pontoon of pontoonsRef.current) {
      const open = pontoon.coordinates.slice(0, -1);
      for (let i = 0; i < open.length; i += 1) {
        // Closest point on each pontoon edge (cheap planar approximation).
        const [ax, ay] = open[i];
        const [bx, by] = open[(i + 1) % open.length];
        const px = axis.center.lng;
        const py = axis.center.lat;
        const dx = bx - ax;
        const dy = by - ay;
        const len2 = dx * dx + dy * dy || 1e-18;
        const tt = Math.max(
          0,
          Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2),
        );
        const cx = ax + tt * dx;
        const cy = ay + tt * dy;
        const d = (cx - px) ** 2 + (cy - py) ** 2;
        if (d < nearest) {
          nearest = d;
          sternToward = { lng: cx, lat: cy };
        }
      }
    }
    // Ignore pontoons farther than ~3 berth lengths away.
    const reachDeg = (axis.lengthMeters * 3) / 111_320;
    if (nearest > reachDeg * reachDeg) sternToward = null;
    const parts = buildBoatHull(
      axis,
      { lengthMeters: boat?.lengthMeters, beamMeters: boat?.widthMeters },
      kind,
      resolveBowForward(axis, {
        preferHeadingDeg: feature.headingDeg,
        sternToward,
      }),
    );
    const stroke =
      status === "arriving" || status === "departing"
        ? BOAT_HULL_STYLE.stroke[status]
        : BOAT_HULL_STYLE.stroke.booked;
    const interactive = !canEditRef.current;
    const draggable = interactive && Boolean(onMoveRef.current);
    const className = cn(
      "docknow-boat",
      `docknow-boat-${kind}`,
      status === "arriving" && "docknow-boat-arriving",
      status === "departing" && "docknow-boat-departing",
      draggable && "docknow-boat-draggable",
    );
    const shapes: import("leaflet").Polygon[] = [
      ...parts.hulls.map((ring) =>
        L.polygon(ringToLatLngs(ring), {
          color: stroke,
          weight: 1.5,
          fillColor: BOAT_HULL_STYLE.hullFill,
          fillOpacity: 0.97,
          className,
          interactive,
        }),
      ),
      ...parts.decks.map((ring) =>
        L.polygon(ringToLatLngs(ring), {
          color: stroke,
          weight: 0.75,
          opacity: 0.7,
          fillColor: BOAT_HULL_STYLE.deckFill,
          fillOpacity: 1,
          className: "docknow-boat-deck",
          interactive,
        }),
      ),
      ...parts.accents.map((ring) =>
        L.polygon(ringToLatLngs(ring), {
          stroke: false,
          fillColor: BOAT_HULL_STYLE.accentFill,
          fillOpacity: 0.85,
          className: "docknow-boat-deck",
          interactive,
        }),
      ),
    ];
    const group = L.featureGroup(shapes).addTo(layer);
    if (!interactive) return;

    group.bindTooltip(buildSlipLabelHtml(slip, feature, "hover"), {
      direction: "top",
      offset: [0, -10],
      sticky: true,
      opacity: 1,
      interactive: false,
      className: "docknow-slip-tip-wrap",
    });
    group.on("click", (event) => {
      L.DomEvent.stop(event);
      if (!draggable) onSelectSlip(feature.slipId);
    });
    if (!draggable) return;

    group.on("mousedown", (event) => {
      const original = event.originalEvent as MouseEvent | undefined;
      if (
        original &&
        typeof original.button === "number" &&
        original.button !== 0
      ) {
        return;
      }
      L.DomEvent.stop(event);
      const start = event.latlng;
      const startPt = map.latLngToContainerPoint(start);
      let moved = false;
      let targetId: number | null = null;
      let ghosts: import("leaflet").Polygon[] = [];
      map.dragging.disable();
      group.closeTooltip();

      const restoreTarget = () => {
        if (targetId == null) return;
        const entry = berthPolysRef.current.get(targetId);
        entry?.poly.setStyle({
          color: entry.color,
          weight: entry.weight,
          dashArray: entry.dashArray ?? undefined,
        });
      };

      const onMove = (moveEvent: { latlng: { lat: number; lng: number } }) => {
        if (!moved) {
          const pt = map.latLngToContainerPoint(moveEvent.latlng);
          if (pt.distanceTo(startPt) < 5) return;
          moved = true;
          group.setStyle({ opacity: 0.25, fillOpacity: 0.25 });
          shellRef.current?.classList.add("docknow-boat-dragging");
        }
        const dLng = moveEvent.latlng.lng - start.lng;
        const dLat = moveEvent.latlng.lat - start.lat;
        ghosts.forEach((g) => layer.removeLayer(g));
        ghosts = parts.hulls.map((ring) =>
          L.polygon(ringToLatLngs(translateRingByLngLat(ring, dLng, dLat)), {
            color: "#0284c7",
            weight: 2,
            dashArray: "4 3",
            fillColor: BOAT_HULL_STYLE.hullFill,
            fillOpacity: 0.9,
            className: "docknow-boat-ghost",
            interactive: false,
          }).addTo(layer),
        );
        const hit = findBerthAt([moveEvent.latlng.lng, moveEvent.latlng.lat]);
        const nextTarget = hit === feature.slipId ? null : hit;
        if (nextTarget !== targetId) {
          restoreTarget();
          targetId = nextTarget;
          if (targetId != null) {
            berthPolysRef.current.get(targetId)?.poly.setStyle({
              color: "#0284c7",
              weight: 3,
              dashArray: "6 4",
            });
          }
        }
      };

      const onUp = () => {
        map.dragging.enable();
        map.off("mousemove", onMove);
        map.off("mouseup", onUp);
        shellRef.current?.classList.remove("docknow-boat-dragging");
        ghosts.forEach((g) => layer.removeLayer(g));
        if (!moved) {
          onSelectSlip(feature.slipId);
          return;
        }
        restoreTarget();
        group.setStyle({ opacity: 1, fillOpacity: 0.97 });
        if (targetId != null) {
          onMoveRef.current?.({
            bookingId: booking.id,
            fromSlipId: feature.slipId,
            toSlipId: targetId,
          });
        }
        void redrawFeatures();
      };

      map.on("mousemove", onMove);
      map.on("mouseup", onUp);
    });
  };

  const redrawFeatures = async () => {
    const L = await import("leaflet");
    const layer = layerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;
    layer.clearLayers();
    map.eachLayer((item) => {
      const tipHost = item as { closeTooltip?: () => void };
      tipHost.closeTooltip?.();
    });

    berthPolysRef.current.clear();
    drawPontoons(L, layer);

    for (const feature of featuresRef.current) {
      const slip = slipsRef.current.find((s) => s.id === feature.slipId);
      const ops = opsRef.current.get(feature.slipId);
      const mapStatus = statusForSlip(slip, ops);
      const berthStyle = BERTH_MAP_STYLE[mapStatus];
      const hasBoat = Boolean(
        showBoatsRef.current && ops?.booking && mapStatus !== "sublettable",
      );
      const selected = selectedRef.current === feature.slipId;
      const editingSelected =
        selected &&
        canEditRef.current &&
        toolRef.current === "select" &&
        !draftRef.current.length;
      const baseColor = selected ? "#0284c7" : berthStyle.stroke;
      const baseWeight = selected ? 3 : 1.25;
      const baseDash = selected ? null : berthStyle.dash;
      const poly = L.polygon(ringToLatLngs(feature.coordinates), {
        color: baseColor,
        weight: baseWeight,
        dashArray: baseDash ?? undefined,
        fillColor: berthStyle.fill,
        fillOpacity: hasBoat ? berthStyle.opacity * 0.7 : berthStyle.opacity,
        className: cn(
          selected ? "docknow-slip-selected" : "docknow-slip",
          `docknow-berth-${mapStatus}`,
        ),
        bubblingMouseEvents: false,
      });
      berthPolysRef.current.set(feature.slipId, {
        poly,
        color: baseColor,
        weight: baseWeight,
        dashArray: baseDash,
      });
      bindSlipLabel(poly, feature, slip, { suppressHover: editingSelected });
      poly.on("click", (event) => {
        L.DomEvent.stop(event);
        onSelectSlip(feature.slipId);
        if (canEditRef.current) {
          toolRef.current = "select";
          setToolState("select");
        }
      });

      if (editingSelected) {
        poly.on("mousedown", (event) => {
          if (!canEditRef.current || toolRef.current !== "select") return;
          const original = event.originalEvent as MouseEvent | undefined;
          if (
            original &&
            typeof original.button === "number" &&
            original.button !== 0
          ) {
            return;
          }
          L.DomEvent.stop(event);
          const startLatLng = event.latlng;
          const startRing = feature.coordinates;
          let liveRing = startRing;
          let moved = false;
          bodyDragRef.current = false;
          map.dragging.disable();

          const onMove = (moveEvent: {
            latlng: { lat: number; lng: number };
          }) => {
            const dLng = moveEvent.latlng.lng - startLatLng.lng;
            const dLat = moveEvent.latlng.lat - startLatLng.lat;
            if (!moved && Math.abs(dLng) < 1e-9 && Math.abs(dLat) < 1e-9) {
              return;
            }
            moved = true;
            bodyDragRef.current = true;
            liveRing = translateRingByLngLat(startRing, dLng, dLat);
            poly.setLatLngs(ringToLatLngs(liveRing));
            updateSelectionAnchor(liveRing);
            layer.eachLayer((item) => {
              const anyLayer = item as {
                options?: { className?: string; pane?: string };
              };
              if (
                anyLayer.options?.className === VERTEX_CLASS ||
                anyLayer.options?.pane === EDIT_PANE
              ) {
                layer.removeLayer(item);
              }
            });
            const open = liveRing.length > 1 ? liveRing.slice(0, -1) : liveRing;
            open.forEach((vertex) => {
              L.marker([vertex[1], vertex[0]], {
                pane: EDIT_PANE,
                interactive: false,
                keyboard: false,
                icon: L.divIcon({
                  className: VERTEX_CLASS,
                  html: `<div class="docknow-vertex-handle"></div>`,
                  iconSize: [14, 14],
                  iconAnchor: [7, 7],
                }),
              }).addTo(layer);
            });
          };

          const onUp = () => {
            map.dragging.enable();
            map.off("mousemove", onMove);
            map.off("mouseup", onUp);
            window.setTimeout(() => {
              bodyDragRef.current = false;
            }, 0);
            if (moved) {
              commitFeatureUpdate(feature.slipId, liveRing, feature.kind);
            } else {
              void redrawFeatures();
            }
          };

          map.on("mousemove", onMove);
          map.on("mouseup", onUp);
        });
      }

      poly.addTo(layer);
      drawBoat(L, layer, map, feature, slip, ops, mapStatus);

      if (editingSelected) {
        const pathEl = (
          poly as unknown as { getElement?: () => HTMLElement | null }
        ).getElement?.();
        if (pathEl) pathEl.style.cursor = "move";

        const open =
          feature.coordinates.length > 1
            ? feature.coordinates.slice(0, -1)
            : feature.coordinates;
        open.forEach((vertex, index) => {
          const marker = L.marker([vertex[1], vertex[0]], {
            pane: EDIT_PANE,
            draggable: false,
            keyboard: false,
            icon: L.divIcon({
              className: VERTEX_CLASS,
              html: `<div class="docknow-vertex-handle"></div>`,
              iconSize: [14, 14],
              iconAnchor: [7, 7],
            }),
          });
          let dragging = false;
          let liveRing: LngLat[] = feature.coordinates;
          const onMove = (event: { latlng: { lat: number; lng: number } }) => {
            if (!dragging) return;
            let point: LngLat = [event.latlng.lng, event.latlng.lat];
            if (snapRef.current) {
              point = snapLngLatToVertices(point, featuresRef.current, {
                maxDistanceMeters: SNAP_METERS,
                skipSlipId: feature.slipId,
              });
            }
            marker.setLatLng([point[1], point[0]]);
            liveRing = setRingVertex(feature.coordinates, index, point);
            poly.setLatLngs(ringToLatLngs(liveRing));
            updateSelectionAnchor(liveRing);
          };
          const onUp = () => {
            if (!dragging) return;
            dragging = false;
            map.dragging.enable();
            map.off("mousemove", onMove);
            map.off("mouseup", onUp);
            window.setTimeout(() => {
              bodyDragRef.current = false;
            }, 0);
            commitFeatureUpdate(feature.slipId, liveRing, feature.kind);
          };
          marker.on("mousedown", (event) => {
            L.DomEvent.stop(event);
            dragging = true;
            bodyDragRef.current = true;
            map.dragging.disable();
            map.on("mousemove", onMove);
            map.on("mouseup", onUp);
          });
          marker.addTo(layer);
        });
      }
    }
    drawMarkers(L, layer);
    if (draftRef.current.length) {
      await renderDraft(L, draftRef.current);
    }
    if (
      selectedRef.current &&
      canEditRef.current &&
      toolRef.current === "select" &&
      !draftRef.current.length
    ) {
      const feat = featuresRef.current.find(
        (f) => f.slipId === selectedRef.current,
      );
      updateSelectionAnchor(feat?.coordinates);
    } else {
      setSelectionAnchor(null);
    }
  };

  useEffect(() => {
    void redrawFeatures();
  }, [
    features,
    selectedSlipId,
    opsBySlipId,
    slips,
    docks,
    tool,
    snapEnabled,
    labelMode,
    showBoats,
    markers,
    pontoons,
    opsDate,
    canEdit,
  ]);

  const setBasemap = async (id: SlipStudioBasemapId) => {
    const map = mapRef.current;
    if (!map || !streetsRef.current || !satRef.current) return;
    if (id === "satellite") {
      if (map.hasLayer(streetsRef.current)) map.removeLayer(streetsRef.current);
      if (!map.hasLayer(satRef.current)) satRef.current.addTo(map);
    } else {
      if (map.hasLayer(satRef.current)) map.removeLayer(satRef.current);
      if (!map.hasLayer(streetsRef.current)) streetsRef.current.addTo(map);
    }
    const center = map.getCenter();
    onMapStateChange({
      lat: center.lat,
      lng: center.lng,
      zoom: map.getZoom(),
      basemap: id,
    });
  };

  const setTool = (next: DrawTool) => {
    toolRef.current = next;
    setToolState(next);
    draftRef.current = [];
    setHasDraft(false);
    void redrawFeatures();
  };

  const confirmDraft = () => {
    if (toolRef.current === "pontoon") {
      if (draftRef.current.length < 3) return;
      commitExtras({
        pontoons: [
          ...pontoonsRef.current,
          {
            id: newSlipGeoExtraId("pt"),
            coordinates: closeRing(draftRef.current),
            name: tRef.current("admin.slips.infra.pontoonName"),
          },
        ],
      });
      draftRef.current = [];
      setHasDraft(false);
      toolRef.current = "select";
      setToolState("select");
      void redrawFeatures();
      return;
    }
    const slipId = pendingRef.current ?? selectedRef.current;
    if (!slipId || draftRef.current.length < 3) return;
    const ring = closeRing(draftRef.current);
    const slip = slipsRef.current.find((s) => s.id === slipId);
    const next: SlipGeoFeature = {
      slipId,
      kind: toolRef.current === "polygon" ? "polygon" : "rect",
      coordinates: ring,
      headingDeg: 0,
      lengthMeters: Number(slip?.length_meters) || undefined,
      widthMeters: Number(slip?.width_meters) || undefined,
    };
    const rest = featuresRef.current.filter((f) => f.slipId !== slipId);
    onFeaturesChange([...rest, next]);
    draftRef.current = [];
    setHasDraft(false);
    toolRef.current = "select";
    setToolState("select");
    onSelectSlip(slipId);
  };

  const cancelDraft = () => {
    draftRef.current = [];
    setHasDraft(false);
    toolRef.current = "select";
    setToolState("select");
    void redrawFeatures();
  };

  const rotateDraft = (delta: number) => {
    if (draftRef.current.length < 3) return;
    const c = ringCentroid(closeRing(draftRef.current));
    draftRef.current = rotateRing(
      closeRing(draftRef.current),
      c.lat,
      c.lng,
      delta,
    );
    void renderDraft(undefined, draftRef.current);
  };

  const rotateSelected = (delta: number) => {
    if (!canEditRef.current) return;
    const slipId = selectedRef.current;
    if (slipId == null) return;
    const feature = featuresRef.current.find((f) => f.slipId === slipId);
    if (!feature?.coordinates?.length) return;
    const c = ringCentroid(feature.coordinates);
    const next = rotateRing(feature.coordinates, c.lat, c.lng, delta);
    commitFeatureUpdate(feature.slipId, next, feature.kind, delta);
  };

  useEffect(() => {
    if (!canEdit) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target?.closest("input, textarea, select, [contenteditable='true']")
      ) {
        return;
      }
      if (toolRef.current !== "select" || selectedRef.current == null) return;
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      const fine = event.shiftKey ? 15 : 1;
      const delta = event.key === "ArrowLeft" ? -fine : fine;
      rotateSelected(delta);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [canEdit]);

  const duplicateSelected = () => {
    if (!selectedFeature || !canEdit) return;
    const targetId = pendingRef.current ?? selectedRef.current;
    if (!targetId) return;
    draftRef.current = translateRing(selectedFeature.coordinates, 6, 0);
    setHasDraft(true);
    toolRef.current = selectedFeature.kind === "polygon" ? "polygon" : "rect";
    setToolState(toolRef.current);
    void renderDraft(undefined, draftRef.current);
  };

  const deleteSelectedGeometry = () => {
    if (!selectedFeature || !canEdit) return;
    onFeaturesChange(
      featuresRef.current.filter((f) => f.slipId !== selectedFeature.slipId),
    );
  };

  const showSelectionChrome =
    Boolean(selectedFeature) &&
    canEdit &&
    !hasDraft &&
    tool === "select" &&
    selectionAnchor &&
    !focusMode;

  const selectedSlip = selectedSlipId
    ? slips.find((s) => s.id === selectedSlipId)
    : null;
  const selectedOps = selectedSlipId
    ? opsBySlipId.get(selectedSlipId)
    : undefined;
  const selectedOccupancy = occupancyForSlip(selectedSlip, selectedOps);
  const selectedDockName =
    selectedSlip?.dock_id != null
      ? docks.find((d) => d.id === selectedSlip.dock_id)?.name
      : null;

  return (
    <div
      className={cn(
        focusMode
          ? "fixed inset-0 z-[100] flex flex-col bg-background"
          : "relative overflow-hidden rounded-xl border border-border",
      )}
      aria-label={t("admin.slips.geo.mapAria", { marina: marinaName })}
    >
      {focusMode ? (
        <div className="flex items-center justify-between gap-3 border-b border-border bg-card px-4 py-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">
              {t("admin.slips.geo.focusTitle")}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {marinaName} · {t("admin.slips.geo.focusHint")}
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setFocusMode(false)}
          >
            <Minimize2 className="mr-1 h-3.5 w-3.5" />
            {t("admin.slips.geo.focusExit")}
            <kbd className="ml-2 hidden rounded border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground sm:inline">
              Esc
            </kbd>
          </Button>
        </div>
      ) : null}

      <div
        className={cn(
          "flex min-h-0",
          focusMode ? "flex-1 flex-col lg:flex-row" : "flex-col",
        )}
      >
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div className="flex flex-wrap items-center gap-2 border-b border-border bg-card px-3 py-2">
            <div className="inline-flex rounded-lg border border-border p-0.5">
              <Button
                type="button"
                size="sm"
                variant={tool === "select" ? "default" : "ghost"}
                className="h-8"
                onClick={() => setTool("select")}
              >
                <MapPin className="mr-1 h-3.5 w-3.5" />
                {t("admin.slips.geo.select")}
              </Button>
              <Button
                type="button"
                size="sm"
                variant={tool === "rect" ? "default" : "ghost"}
                className="h-8"
                disabled={!canEdit}
                onClick={() => setTool("rect")}
              >
                <Square className="mr-1 h-3.5 w-3.5" />
                {t("admin.slips.geo.rect")}
              </Button>
              <Button
                type="button"
                size="sm"
                variant={tool === "polygon" ? "default" : "ghost"}
                className="h-8"
                disabled={!canEdit}
                onClick={() => setTool("polygon")}
              >
                <Pentagon className="mr-1 h-3.5 w-3.5" />
                {t("admin.slips.geo.polygon")}
              </Button>
              <Button
                type="button"
                size="sm"
                variant={tool === "marker" ? "default" : "ghost"}
                className="h-8"
                disabled={!canEdit || !onExtrasChange}
                onClick={() => setTool("marker")}
              >
                <PlugZap className="mr-1 h-3.5 w-3.5" />
                {t("admin.slips.infra.marker")}
              </Button>
              <Button
                type="button"
                size="sm"
                variant={tool === "pontoon" ? "default" : "ghost"}
                className="h-8"
                disabled={!canEdit || !onExtrasChange}
                onClick={() => setTool("pontoon")}
              >
                <Waves className="mr-1 h-3.5 w-3.5" />
                {t("admin.slips.infra.pontoon")}
              </Button>
            </div>
            {tool === "marker" ? (
              <div
                className="inline-flex rounded-lg border border-border p-0.5"
                role="radiogroup"
                aria-label={t("admin.slips.infra.marker")}
              >
                {SLIP_GEO_MARKER_KINDS.map((kind) => (
                  <Button
                    key={kind}
                    type="button"
                    size="sm"
                    role="radio"
                    aria-checked={markerKind === kind}
                    variant={markerKind === kind ? "secondary" : "ghost"}
                    className="h-8 px-2"
                    title={t(`admin.slips.infra.kinds.${kind}`)}
                    onClick={() => setMarkerKind(kind)}
                  >
                    <span aria-hidden>{INFRA_GLYPH[kind]}</span>
                    <span className="sr-only">
                      {t(`admin.slips.infra.kinds.${kind}`)}
                    </span>
                  </Button>
                ))}
              </div>
            ) : null}
            <Button
              type="button"
              size="sm"
              variant={showBoats ? "default" : "outline"}
              className="h-8"
              onClick={() => setShowBoats((v) => !v)}
              title={t("admin.slips.boats.showHint")}
              aria-pressed={showBoats}
            >
              <Ship className="mr-1 h-3.5 w-3.5" />
              {t("admin.slips.boats.show")}
            </Button>
            <div className="inline-flex rounded-lg border border-border p-0.5">
              <Button
                type="button"
                size="sm"
                variant={resolved.basemap === "streets" ? "default" : "ghost"}
                className="h-8"
                onClick={() => void setBasemap("streets")}
              >
                {t("admin.slips.geo.streets")}
              </Button>
              <Button
                type="button"
                size="sm"
                variant={resolved.basemap === "satellite" ? "default" : "ghost"}
                className="h-8"
                onClick={() => void setBasemap("satellite")}
              >
                {t("admin.slips.geo.satellite")}
              </Button>
            </div>
            <Button
              type="button"
              size="sm"
              variant={snapEnabled ? "default" : "outline"}
              className="h-8"
              disabled={!canEdit}
              onClick={() => setSnapEnabled((v) => !v)}
              title={t("admin.slips.geo.snapHint")}
            >
              <Magnet className="mr-1 h-3.5 w-3.5" />
              {t("admin.slips.geo.snap")}
            </Button>
            {!focusMode && canEdit ? (
              <Button
                type="button"
                size="sm"
                variant="default"
                className="h-8"
                onClick={() => setFocusMode(true)}
              >
                <Maximize2 className="mr-1 h-3.5 w-3.5" />
                {t("admin.slips.geo.focusEnter")}
              </Button>
            ) : null}
            {canEdit ? (
              <div className="inline-flex gap-1">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8"
                  onClick={() => onUndo?.()}
                  disabled={!canUndo || !onUndo}
                  title={`${t("admin.slips.tools.undo")} (Ctrl/⌘Z)`}
                >
                  <Undo2 className="mr-1 h-3.5 w-3.5" />
                  {t("admin.slips.tools.undo")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8"
                  onClick={() => onRedo?.()}
                  disabled={!canRedo || !onRedo}
                  title={`${t("admin.slips.tools.redo")} (Ctrl/⌘⇧Z)`}
                >
                  <Undo2 className="mr-1 h-3.5 w-3.5 rotate-180" />
                  {t("admin.slips.tools.redo")}
                </Button>
              </div>
            ) : null}
            {pendingSlipId ? (
              <p className="text-xs text-muted-foreground">
                {t("admin.slips.geo.placeHint")}
              </p>
            ) : tool === "marker" ? (
              <p className="text-xs text-muted-foreground">
                {t("admin.slips.infra.markerHint", {
                  kind: t(
                    `admin.slips.infra.kinds.${markerKind}`,
                  ).toLowerCase(),
                })}
              </p>
            ) : tool === "pontoon" ? (
              <p className="text-xs text-muted-foreground">
                {t("admin.slips.infra.pontoonHint")}
              </p>
            ) : !canEdit && onMoveBooking && showBoats ? (
              <p className="hidden text-xs text-muted-foreground md:block">
                {t("admin.slips.boats.dragHint")}
              </p>
            ) : null}
          </div>

          <div
            ref={shellRef}
            className={cn(
              "relative z-0 w-full touch-none overscroll-contain bg-muted",
              focusMode ? "min-h-0 flex-1" : "h-[min(82vh,900px)]",
            )}
          >
            <div
              ref={wrapRef}
              className="h-full w-full [&_.leaflet-container]:h-full [&_.leaflet-container]:w-full [&_.leaflet-container]:bg-muted"
            />
            <div className="pointer-events-none absolute inset-0 z-[1100] overscroll-contain">
              {showSelectionChrome ? (
                <SelectionToolbar
                  left={selectionAnchor.left}
                  top={selectionAnchor.top}
                  side={selectionAnchor.side}
                  onRotate={rotateSelected}
                  onDuplicate={duplicateSelected}
                  onDelete={deleteSelectedGeometry}
                  onUndo={() => onUndo?.()}
                  canUndo={canUndo && Boolean(onUndo)}
                />
              ) : null}
              {hasDraft ? (
                <DraftToolbar
                  onConfirm={confirmDraft}
                  onCancel={cancelDraft}
                  onRotate={rotateDraft}
                  canEdit={canEdit}
                />
              ) : null}
            </div>
          </div>
        </div>

        {focusMode && canEdit ? (
          <aside className="flex w-full shrink-0 flex-col border-t border-border bg-card lg:w-[22rem] lg:border-l lg:border-t-0">
            <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-4">
              <div className="rounded-xl border border-border bg-muted/30 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {t("admin.slips.geo.focusSelected")}
                </p>
                {selectedSlip && selectedFeature ? (
                  <div className="mt-2 space-y-1.5">
                    <p className="flex items-center gap-2 text-base font-semibold text-foreground">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{
                          background:
                            SLIP_OPS_FILL[selectedOccupancy] || "#38bdf8",
                        }}
                      />
                      {selectedSlip.slip_number}
                    </p>
                    {selectedDockName ? (
                      <p className="text-xs text-muted-foreground">
                        {t("admin.slips.geo.tipDock", {
                          name: selectedDockName,
                        })}
                      </p>
                    ) : null}
                    {selectedSlip.berth_type ? (
                      <p className="text-xs text-muted-foreground">
                        {t(`admin.slips.berthTypes.${selectedSlip.berth_type}`)}
                      </p>
                    ) : null}
                    <p className="text-xs text-muted-foreground">
                      {t("admin.slips.geo.tipSize", {
                        length: formatFeetFromMeters(
                          selectedSlip.length_meters,
                        ),
                        width: formatFeetFromMeters(selectedSlip.width_meters),
                      })}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {t(`admin.slips.occupancy.${selectedOccupancy}`)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {t("admin.slips.geo.tipId", { id: selectedSlip.id })}
                    </p>
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-muted-foreground">
                    {t("admin.slips.geo.focusPickSlip")}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {t("admin.slips.geo.focusTools")}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t("admin.slips.geo.moveHint")}
                </p>
                <div className="grid grid-cols-4 gap-1.5">
                  {([-15, -1, 1, 15] as const).map((deg) => (
                    <Button
                      key={deg}
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-9 px-1 text-[11px] tabular-nums"
                      disabled={!selectedFeature}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => rotateSelected(deg)}
                    >
                      {deg > 0 ? `+${deg}°` : `−${Math.abs(deg)}°`}
                    </Button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={!selectedFeature}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={duplicateSelected}
                  >
                    <Copy className="mr-1 h-3.5 w-3.5" />
                    {t("admin.slips.geo.duplicate")}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="text-destructive"
                    disabled={!selectedFeature}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={deleteSelectedGeometry}
                  >
                    <Trash2 className="mr-1 h-3.5 w-3.5" />
                    {t("admin.slips.geo.deleteShape")}
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {t("admin.slips.geo.focusDisplay")}
                </p>
                <div className="inline-flex w-full rounded-lg border border-border p-0.5">
                  <Button
                    type="button"
                    size="sm"
                    variant={labelMode === "hover" ? "default" : "ghost"}
                    className="h-8 flex-1"
                    onClick={() => setLabelMode("hover")}
                  >
                    <Eye className="mr-1 h-3.5 w-3.5" />
                    {t("admin.slips.geo.labelsHover")}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={labelMode === "always" ? "default" : "ghost"}
                    className="h-8 flex-1"
                    onClick={() => setLabelMode("always")}
                  >
                    <Tags className="mr-1 h-3.5 w-3.5" />
                    {t("admin.slips.geo.labelsAlways")}
                  </Button>
                </div>
              </div>

              <div className="rounded-xl border border-border/70 bg-muted/20 p-3 text-xs text-muted-foreground">
                <p className="flex items-start gap-2">
                  <Expand className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                  {t("admin.slips.geo.focusBodyLocked")}
                </p>
              </div>
            </div>
          </aside>
        ) : null}
      </div>
    </div>
  );
}

function SelectionToolbar({
  left,
  top,
  side,
  onRotate,
  onDuplicate,
  onDelete,
  onUndo,
  canUndo,
}: {
  left: number;
  top: number;
  side: "left" | "right" | "below";
  onRotate: (delta: number) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onUndo: () => void;
  canUndo: boolean;
}) {
  const { t } = useAppLocale();
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    let cancelled = false;
    void import("leaflet").then((L) => {
      if (cancelled || !rootRef.current) return;
      L.DomEvent.disableClickPropagation(rootRef.current);
      L.DomEvent.disableScrollPropagation(rootRef.current);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const stopBubble = (event: SyntheticEvent) => {
    event.stopPropagation();
  };

  /** Prevent button focus from scrolling the page under the map. */
  const noFocusScroll = (event: SyntheticEvent) => {
    event.preventDefault();
    event.stopPropagation();
  };

  const positionClass =
    side === "below"
      ? "pointer-events-auto absolute z-[1100] flex -translate-x-1/2 flex-col gap-1 rounded-lg border border-border bg-card/95 p-1.5 shadow-md backdrop-blur-sm"
      : side === "right"
        ? "pointer-events-auto absolute z-[1100] flex -translate-y-1/2 flex-col gap-1 rounded-lg border border-border bg-card/95 p-1.5 shadow-md backdrop-blur-sm"
        : "pointer-events-auto absolute z-[1100] flex -translate-x-full -translate-y-1/2 flex-col gap-1 rounded-lg border border-border bg-card/95 p-1.5 shadow-md backdrop-blur-sm";

  return (
    <div
      ref={rootRef}
      className={positionClass}
      style={{ left, top }}
      onMouseDown={stopBubble}
      onPointerDown={stopBubble}
      onClick={stopBubble}
      onDoubleClick={stopBubble}
      onWheel={(event) => event.stopPropagation()}
    >
      <span className="inline-flex items-center gap-1 px-1 text-[10px] text-muted-foreground">
        <Move className="h-3 w-3 shrink-0" />
        {t("admin.slips.geo.dragBody")}
      </span>
      <div className="flex flex-wrap items-center gap-0.5">
        {([-15, -1, 1, 15] as const).map((deg) => (
          <Button
            key={deg}
            type="button"
            size="sm"
            variant="outline"
            className="h-7 px-1.5 text-[11px] tabular-nums"
            title={t("admin.slips.geo.rotateBy", { deg })}
            onMouseDown={noFocusScroll}
            onPointerDown={stopBubble}
            onClick={(event) => {
              stopBubble(event);
              onRotate(deg);
            }}
          >
            {deg > 0 ? `+${deg}°` : `−${Math.abs(deg)}°`}
          </Button>
        ))}
      </div>
      <div className="flex items-center gap-0.5">
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-7 px-2"
          onMouseDown={noFocusScroll}
          onPointerDown={stopBubble}
          onClick={(event) => {
            stopBubble(event);
            onDuplicate();
          }}
          title={t("admin.slips.geo.duplicate")}
        >
          <Copy className="h-3.5 w-3.5" />
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-7 px-2"
          onMouseDown={noFocusScroll}
          onPointerDown={stopBubble}
          onClick={(event) => {
            stopBubble(event);
            onUndo();
          }}
          disabled={!canUndo}
          title={`${t("admin.slips.tools.undo")} (Ctrl/⌘Z)`}
        >
          <Undo2 className="h-3.5 w-3.5" />
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-7 px-2 text-destructive"
          onMouseDown={noFocusScroll}
          onPointerDown={stopBubble}
          onClick={(event) => {
            stopBubble(event);
            onDelete();
          }}
          title={t("admin.slips.geo.deleteShape")}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

function DraftToolbar({
  onConfirm,
  onCancel,
  onRotate,
  canEdit,
}: {
  onConfirm: () => void;
  onCancel: () => void;
  onRotate: (delta: number) => void;
  canEdit: boolean;
}) {
  const { t } = useAppLocale();
  if (!canEdit) return null;
  return (
    <div className="absolute left-1/2 top-3 z-[1000] flex -translate-x-1/2 flex-wrap items-center justify-center gap-1 rounded-lg border border-border bg-card/95 px-2 py-1.5 shadow-md">
      <Button type="button" size="sm" variant="outline" onClick={onCancel}>
        <X className="mr-1 h-3.5 w-3.5" />
        {t("common.cancel")}
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="h-8 px-2 text-[11px] tabular-nums"
        onClick={() => onRotate(-15)}
        title={t("admin.slips.geo.rotateBy", { deg: -15 })}
      >
        −15°
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="h-8 px-2 text-[11px] tabular-nums"
        onClick={() => onRotate(-1)}
        title={t("admin.slips.geo.rotateBy", { deg: -1 })}
      >
        −1°
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="h-8 px-2 text-[11px] tabular-nums"
        onClick={() => onRotate(1)}
        title={t("admin.slips.geo.rotateBy", { deg: 1 })}
      >
        +1°
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="h-8 px-2 text-[11px] tabular-nums"
        onClick={() => onRotate(15)}
        title={t("admin.slips.geo.rotateBy", { deg: 15 })}
      >
        +15°
      </Button>
      <Button type="button" size="sm" onClick={onConfirm}>
        <Check className="mr-1 h-3.5 w-3.5" />
        {t("admin.slips.geo.confirm")}
      </Button>
    </div>
  );
}
