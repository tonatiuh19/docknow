import { useEffect, useMemo, useRef, useState } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import { motion } from "framer-motion";
import {
  Anchor,
  ChevronDown,
  CircleHelp,
  Download,
  Droplets,
  Eye,
  FileText,
  FlaskConical,
  LayoutTemplate,
  List,
  Lock,
  Map as MapIcon,
  Move,
  Plus,
  Puzzle,
  Radio,
  Ruler,
  Save,
  Search,
  Ship,
  Sparkles,
  SquareDashedMousePointer,
  Tag,
  Undo2,
  Unlock,
  Upload,
  Wallet,
  Zap,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  Stage,
  Layer,
  Group,
  Rect,
  Circle,
  Line,
  Path,
  Text,
} from "react-konva";
import type Konva from "konva";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import { SlipStudioChartLab } from "@/components/admin/SlipStudioChartLab";
import SlipStudioBerthList from "@/components/admin/SlipStudioBerthList";
import SlipStudioGeoMap, {
  type SlipBoatMoveRequest,
} from "@/components/admin/SlipStudioGeoMap";
import SlipStudioTimeline from "@/components/admin/SlipStudioTimeline";
import SlipBoatMoveDialog, {
  type SlipBoatMoveDetails,
} from "@/components/admin/SlipBoatMoveDialog";
import { assignHostBookingSlip } from "@/store/slices/adminBookingsSlice";
import { boatFitsBerth } from "@shared/slipBoatHull";
import { toast } from "sonner";
import SlipStudioPlanner from "@/components/admin/SlipStudioPlanner";
import AddBerthDialog, {
  type AddBerthFormValues,
} from "@/components/admin/AddBerthDialog";
import {
  resolveSlipStudioRenderer,
  writeChartLabEnabled,
} from "@/lib/slipStudioChartLab";
import { AdminSlipStudioSkeleton } from "@/components/admin/AdminSkeletons";
import SlipStudioLegend, {
  SLIP_ALERT_RING,
  SLIP_OPS_FILL,
} from "@/components/admin/SlipStudioLegend";
import SlipStudioOpsPanel from "@/components/admin/SlipStudioOpsPanel";
import { Shimmer } from "@/components/ui/shimmer";
import MetaHelmet from "@/components/MetaHelmet";
import AdminSectionCard from "@/components/admin/AdminSectionCard";
import AdminSidePanel, {
  AdminPanelSection,
} from "@/components/admin/AdminSidePanel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useAppLocale } from "@/i18n/useAppLocale";
import type { TFunction } from "i18next";
import {
  fetchHostMarinaManagement,
  manageMarinaSlips,
  manageMarinaDocks,
  type MarinaManagementItem,
} from "@/store/slices/adminMarinasSlice";
import {
  fetchSlipLayout,
  fetchSlipStudioOps,
  saveSlipLayout,
  selectSlipOpsById,
  setSlipStudioDate,
  setSlipStudioMode,
} from "@/store/slices/adminSlipsSlice";
import { setSelectedPortalMarinaId } from "@/store/slices/hostPortalSlice";
import {
  feetInputToMeters,
  formatFeetFromMeters,
  metersToFeetInput,
} from "@shared/units";
import {
  buildDefaultSlipLayout,
  buildEnsenadaFingerLayout,
  buildMazatlanBasinLayout,
  buildMuellesLayout,
  compareSlipNumbers,
  parseMuelleGroup,
  prefersEnsenadaSlipLayout,
  prefersMazatlanSlipLayout,
  MUELLE_COLORS,
} from "@shared/slipLayout";
import {
  defaultSlipGeoMapState,
  parseSlipGeoFeatures,
  parseSlipGeoMapState,
  parseSlipGeoMarkers,
  parseSlipGeoPontoons,
  pruneOrphanGeoFeatures,
  SLIP_LAYOUT_SCHEMA_V4,
  type SlipGeoFeature,
  type SlipGeoMapState,
  type SlipGeoMarker,
  type SlipGeoPontoon,
} from "@shared/slipLayoutGeo";

type SlipStudioTemplate =
  | "linear"
  | "dual-dock"
  | "harbor-grid"
  | "muelles"
  | "ensenada-fingers"
  | "mazatlan-basin";
import type { SlipStudioOpsItem } from "@shared/slipStudio";
import { cn, toApiErrorMessage } from "@/lib/utils";

type SlipLayoutNode = {
  slipId: number;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
};

type DockLane = {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  figureType?: "rect" | "circle" | "pier";
  radius?: number;
};

type CollaborationLock = {
  hostId: number;
  hostName: string;
  lockedAt: string;
};

type SlipLayoutPayload = {
  schemaVersion: number;
  viewport: {
    x: number;
    y: number;
    scale: number;
  };
  nodes: SlipLayoutNode[];
  lanes: DockLane[];
  collaborationLock: CollaborationLock | null;
  map?: SlipGeoMapState;
  features?: SlipGeoFeature[];
  markers?: SlipGeoMarker[];
  pontoons?: SlipGeoPontoon[];
};

type Snapshot = {
  nodes: SlipLayoutNode[];
  lanes: DockLane[];
  features: SlipGeoFeature[];
};

const GRID_SPACING = 24;

const getLaneFillOpacity = (lane: DockLane) => {
  const id = String(lane.id || "").toLowerCase();
  const name = String(lane.name || "").toLowerCase();
  if (id.includes("basin") || name.includes("basin")) return 0.38;
  if (id.includes("pool") || name.includes("pool")) return 0.55;
  if (
    id.includes("breakwater") ||
    name.includes("breakwater") ||
    name.includes("south wall")
  ) {
    return 0.58;
  }
  if (
    id.includes("land") ||
    id.includes("resort") ||
    name.includes("resort") ||
    name.includes("pool deck") ||
    name.includes("promenade")
  ) {
    return 0.52;
  }
  if (id.includes("fuel") || name.includes("fuel")) return 0.6;
  if (
    id.includes("muelle") ||
    id.includes("finger") ||
    id.includes("pier") ||
    name.startsWith("muelle") ||
    name.includes("south pier")
  ) {
    return 0.72;
  }
  return 0.18;
};

const toNumberOrUndefined = (value: string) => {
  if (!value.trim()) return undefined;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? undefined : parsed;
};

const deepClone = <T,>(value: T): T => JSON.parse(JSON.stringify(value));

type SlipAvailability = "reserved" | "available" | "unavailable";

const getSlipAvailability = (
  slip: MarinaManagementItem["slips"][number],
): SlipAvailability => {
  if (slip.is_reserved) return "reserved";
  if (slip.is_available) return "available";
  return "unavailable";
};

const getSlipStatus = (
  slip: MarinaManagementItem["slips"][number],
  t: TFunction,
) => t(`status.slip.${getSlipAvailability(slip)}`);

const getSlipColor = (slip: MarinaManagementItem["slips"][number]) => {
  const availability = getSlipAvailability(slip);
  if (availability === "reserved") return "#f59e0b";
  if (availability === "unavailable") return "#64748b";
  const group = parseMuelleGroup(slip.slip_number);
  return MUELLE_COLORS[group] || "#10b981";
};

const getLiveOpsFill = (
  ops: SlipStudioOpsItem | undefined,
  slip: MarinaManagementItem["slips"][number],
) => {
  if (!ops) return getSlipColor(slip);
  return SLIP_OPS_FILL[ops.occupancy] || SLIP_OPS_FILL.available;
};

const formatDimension = (value: number | null) =>
  formatFeetFromMeters(value, 1);

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const MIN_CANVAS_SCALE = 0.25;
const MAX_CANVAS_SCALE = 2.8;
const SHIP_ICON_PATH =
  "M3 20c1 .8 2.1 1.2 3.3 1.2 2.3 0 2.6-1.2 4.9-1.2 2.4 0 2.6 1.2 5 1.2 1.2 0 2.3-.4 3.3-1.2M18 16V5c0-1.1-.9-2-2-2H8c-1.1 0-2 .9-2 2v11M6 16h12";

const fitLayoutToViewport = (
  nodes: SlipLayoutNode[],
  lanes: DockLane[],
  viewport: { width: number; height: number },
) => {
  const allBounds: Array<{
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
  }> = [];

  for (const node of nodes) {
    allBounds.push({
      minX: node.x,
      minY: node.y,
      maxX: node.x + node.width,
      maxY: node.y + node.height,
    });
  }
  for (const lane of lanes) {
    allBounds.push({
      minX: lane.x,
      minY: lane.y,
      maxX: lane.x + lane.width,
      maxY: lane.y + lane.height,
    });
  }

  if (allBounds.length === 0) {
    return { scale: 1, position: { x: 0, y: 0 } };
  }

  const minX = Math.min(...allBounds.map((b) => b.minX));
  const minY = Math.min(...allBounds.map((b) => b.minY));
  const maxX = Math.max(...allBounds.map((b) => b.maxX));
  const maxY = Math.max(...allBounds.map((b) => b.maxY));
  const contentWidth = Math.max(1, maxX - minX);
  const contentHeight = Math.max(1, maxY - minY);

  const padding = 56;
  const availableWidth = Math.max(1, viewport.width - padding * 2);
  const availableHeight = Math.max(1, viewport.height - padding * 2);
  const scale = clamp(
    Math.min(availableWidth / contentWidth, availableHeight / contentHeight),
    MIN_CANVAS_SCALE,
    MAX_CANVAS_SCALE,
  );

  return {
    scale,
    position: {
      x: (viewport.width - contentWidth * scale) / 2 - minX * scale,
      y: (viewport.height - contentHeight * scale) / 2 - minY * scale,
    },
  };
};

const buildDockFigure = (
  id: string,
  index: number,
  x: number,
  y: number,
  figureType: "rect" | "circle" | "pier",
): DockLane => {
  if (figureType === "circle") {
    return {
      id,
      name: `Basin ${index + 1}`,
      x,
      y,
      width: 140,
      height: 140,
      radius: 70,
      color: "#0f766e",
      figureType,
    };
  }
  if (figureType === "pier") {
    return {
      id,
      name: `Pier ${index + 1}`,
      x,
      y,
      width: 260,
      height: 14,
      color: "#1d4ed8",
      figureType,
    };
  }
  return {
    id,
    name: `Dock ${index + 1}`,
    x,
    y,
    width: 260,
    height: 100,
    color: "#1d4ed8",
    figureType: "rect",
  };
};

const isObjectRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const toFiniteNumber = (value: unknown): number | null => {
  const parsed =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number(value)
        : NaN;
  return Number.isFinite(parsed) ? parsed : null;
};

const validateImportedLayout = (
  input: unknown,
  validSlipIds: Set<number>,
  t: TFunction,
): { layout: SlipLayoutPayload | null; error?: string } => {
  if (!isObjectRecord(input)) {
    return {
      layout: null,
      error: t("admin.slips.layout.invalidRoot"),
    };
  }

  const schemaVersion = toFiniteNumber(input.schemaVersion);
  if (schemaVersion !== null && (schemaVersion < 1 || schemaVersion > 4)) {
    return {
      layout: null,
      error: t("admin.slips.layout.invalidSchema"),
    };
  }

  const viewportRaw = isObjectRecord(input.viewport) ? input.viewport : {};
  const viewX = toFiniteNumber(viewportRaw.x);
  const viewY = toFiniteNumber(viewportRaw.y);
  const viewScale = toFiniteNumber(viewportRaw.scale);

  if (!Array.isArray(input.nodes)) {
    return {
      layout: null,
      error: t("admin.slips.layout.invalidNodes"),
    };
  }
  const nodes: SlipLayoutNode[] = [];
  for (let i = 0; i < input.nodes.length; i += 1) {
    const node = input.nodes[i];
    if (!isObjectRecord(node)) {
      return {
        layout: null,
        error: t("admin.slips.layout.invalidNode", { index: i }),
      };
    }
    const slipId = toFiniteNumber(node.slipId);
    const x = toFiniteNumber(node.x);
    const y = toFiniteNumber(node.y);
    const width = toFiniteNumber(node.width);
    const height = toFiniteNumber(node.height);
    const rotation = toFiniteNumber(node.rotation) ?? 0;
    if (
      !slipId ||
      slipId <= 0 ||
      !validSlipIds.has(Math.trunc(slipId)) ||
      x === null ||
      y === null ||
      width === null ||
      width <= 0 ||
      height === null ||
      height <= 0
    ) {
      return {
        layout: null,
        error: t("admin.slips.layout.invalidSlipRef", { index: i }),
      };
    }
    nodes.push({
      slipId: Math.trunc(slipId),
      x,
      y,
      width,
      height,
      rotation,
    });
  }

  if (input.lanes !== undefined && !Array.isArray(input.lanes)) {
    return {
      layout: null,
      error: t("admin.slips.layout.invalidLanes"),
    };
  }
  const lanes: DockLane[] = [];
  if (Array.isArray(input.lanes)) {
    for (let i = 0; i < input.lanes.length; i += 1) {
      const lane = input.lanes[i];
      if (!isObjectRecord(lane)) {
        return {
          layout: null,
          error: t("admin.slips.layout.invalidLane", { index: i }),
        };
      }
      const id = typeof lane.id === "string" ? lane.id.trim() : "";
      const name = typeof lane.name === "string" ? lane.name.trim() : "";
      const x = toFiniteNumber(lane.x);
      const y = toFiniteNumber(lane.y);
      const width = toFiniteNumber(lane.width);
      const height = toFiniteNumber(lane.height);
      const color = typeof lane.color === "string" ? lane.color.trim() : "";
      const figureTypeRaw =
        typeof lane.figureType === "string" ? lane.figureType : "rect";
      const figureType =
        figureTypeRaw === "circle" ||
        figureTypeRaw === "pier" ||
        figureTypeRaw === "rect"
          ? figureTypeRaw
          : "rect";
      const radius = toFiniteNumber(lane.radius);
      if (
        !id ||
        !name ||
        x === null ||
        y === null ||
        width === null ||
        width <= 0 ||
        height === null ||
        height <= 0 ||
        !color
      ) {
        return {
          layout: null,
          error: t("admin.slips.layout.invalidLanePayload", { index: i }),
        };
      }
      if (figureType === "circle" && (radius === null || radius <= 0)) {
        return {
          layout: null,
          error: t("admin.slips.layout.invalidCircleRadius", { index: i }),
        };
      }
      lanes.push({
        id,
        name,
        x,
        y,
        width,
        height,
        color,
        figureType,
        radius: figureType === "circle" ? radius || width / 2 : undefined,
      });
    }
  }

  if (
    input.collaborationLock !== undefined &&
    input.collaborationLock !== null
  ) {
    return {
      layout: null,
      error: t("admin.slips.layout.collaborationLock"),
    };
  }

  return {
    layout: {
      schemaVersion: schemaVersion
        ? Math.trunc(schemaVersion)
        : SLIP_LAYOUT_SCHEMA_V4,
      viewport: {
        x: viewX ?? 0,
        y: viewY ?? 0,
        scale: clamp(viewScale ?? 1, MIN_CANVAS_SCALE, MAX_CANVAS_SCALE),
      },
      nodes,
      lanes,
      collaborationLock: null,
      ...(input.map !== undefined
        ? {
            map: parseSlipGeoMapState(input.map, {
              lat: 0,
              lng: 0,
              zoom: 18,
              basemap: "streets",
            }),
          }
        : {}),
      features: parseSlipGeoFeatures(input.features),
    },
  };
};

const buildTemplate = (
  slips: MarinaManagementItem["slips"],
  template: SlipStudioTemplate,
  t: TFunction,
): { nodes: SlipLayoutNode[]; lanes: DockLane[] } => {
  if (template === "mazatlan-basin") {
    return buildMazatlanBasinLayout(slips);
  }
  if (template === "ensenada-fingers") {
    return buildEnsenadaFingerLayout(slips);
  }
  if (template === "muelles") {
    return buildMuellesLayout(slips);
  }
  if (template === "linear") {
    return {
      nodes: slips.map((slip, index) => ({
        slipId: slip.id,
        x: 80 + index * 88,
        y: 200,
        width: 72,
        height: 42,
        rotation: 0,
      })),
      lanes: [
        {
          id: `lane-${Date.now()}-1`,
          name: t("admin.slips.dockNames.mainDock"),
          x: 56,
          y: 246,
          width: Math.max(220, slips.length * 88),
          height: 42,
          color: "#1d4ed8",
        },
      ],
    };
  }

  if (template === "dual-dock") {
    return {
      nodes: slips.map((slip, index) => {
        const leftSide = index % 2 === 0;
        const row = Math.floor(index / 2);
        return {
          slipId: slip.id,
          x: leftSide ? 200 : 360,
          y: 80 + row * 70,
          width: 74,
          height: 40,
          rotation: leftSide ? 0 : 180,
        };
      }),
      lanes: [
        {
          id: `lane-${Date.now()}-1`,
          name: t("admin.slips.dockNames.westPier"),
          x: 260,
          y: 58,
          width: 26,
          height: Math.max(180, Math.ceil(slips.length / 2) * 70 + 42),
          color: "#0f766e",
        },
        {
          id: `lane-${Date.now()}-2`,
          name: t("admin.slips.dockNames.eastPier"),
          x: 330,
          y: 58,
          width: 26,
          height: Math.max(180, Math.ceil(slips.length / 2) * 70 + 42),
          color: "#0f766e",
        },
      ],
    };
  }

  return {
    nodes: slips.map((slip, index) => {
      const col = index % 8;
      const row = Math.floor(index / 8);
      return {
        slipId: slip.id,
        x: 70 + col * 92,
        y: 70 + row * 72,
        width: 72,
        height: 42,
        rotation: 0,
      };
    }),
    lanes: [
      {
        id: `lane-${Date.now()}-1`,
        name: t("admin.slips.dockNames.northDock"),
        x: 56,
        y: 48,
        width: 780,
        height: 22,
        color: "#0369a1",
      },
      {
        id: `lane-${Date.now()}-2`,
        name: t("admin.slips.dockNames.southDock"),
        x: 56,
        y: 70 + Math.max(1, Math.ceil(slips.length / 8)) * 72 + 8,
        width: 780,
        height: 22,
        color: "#0369a1",
      },
    ],
  };
};

const getWorldPointer = (
  stage: Konva.Stage | null,
  scale: number,
  position: { x: number; y: number },
) => {
  if (!stage) return null;
  const pointer = stage.getPointerPosition();
  if (!pointer) return null;
  return {
    x: (pointer.x - position.x) / scale,
    y: (pointer.y - position.y) / scale,
  };
};

const AdminSlips = () => {
  const { t, translateError } = useAppLocale();
  const dispatch = useAppDispatch();
  const { marinas, isLoading, saving, error } = useAppSelector(
    (state) => state.adminMarinas,
  );
  const { sessionToken, host } = useAppSelector((state) => state.hostAuth);
  const portalMarinaId = useAppSelector(
    (state) => state.hostPortal.selectedMarinaId,
  );
  const {
    mode: studioMode,
    selectedDate: opsDate,
    summary: opsSummary,
    opsLoading,
    opsError,
  } = useAppSelector((state) => state.adminSlips);
  const opsBySlipId = useAppSelector(selectSlipOpsById);

  const [selectedMarinaId, setSelectedMarinaId] = useState<number | null>(null);
  const [opsPanelOpen, setOpsPanelOpen] = useState(false);
  const [slipSearch, setSlipSearch] = useState("");
  const [layoutNodes, setLayoutNodes] = useState<SlipLayoutNode[]>([]);
  const [lanes, setLanes] = useState<DockLane[]>([]);
  const [layoutVersion, setLayoutVersion] = useState<number>(0);
  const [layoutLoading, setLayoutLoading] = useState(false);
  const [layoutSaving, setLayoutSaving] = useState(false);
  const [layoutError, setLayoutError] = useState<string | null>(null);
  const [selectedSlipId, setSelectedSlipId] = useState<number | null>(null);
  const [selectedSlipIds, setSelectedSlipIds] = useState<number[]>([]);
  const [selectedLaneId, setSelectedLaneId] = useState<string | null>(null);
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [laneToolEnabled, setLaneToolEnabled] = useState(false);
  const [selectedDockFigureType, setSelectedDockFigureType] = useState<
    "rect" | "circle" | "pier"
  >("rect");
  const [boxSelectEnabled, setBoxSelectEnabled] = useState(false);
  const [showOccupancyOverlay, setShowOccupancyOverlay] = useState(false);
  const [showRevenueOverlay, setShowRevenueOverlay] = useState(false);
  const [selectedTemplate, setSelectedTemplate] =
    useState<SlipStudioTemplate>("muelles");
  const [collaborationLock, setCollaborationLock] =
    useState<CollaborationLock | null>(null);
  const [lockUpdating, setLockUpdating] = useState(false);
  const [stageScale, setStageScale] = useState(1);
  const [stagePosition, setStagePosition] = useState({ x: 0, y: 0 });
  const [chartLabEnabled, setChartLabEnabled] = useState(false);
  const [studioView, setStudioView] = useState<
    "list" | "map" | "chart" | "planner"
  >("map");
  const [geoFeatures, setGeoFeatures] = useState<SlipGeoFeature[]>([]);
  const [geoMarkers, setGeoMarkers] = useState<SlipGeoMarker[]>([]);
  const [geoPontoons, setGeoPontoons] = useState<SlipGeoPontoon[]>([]);
  const [boatMove, setBoatMove] = useState<
    (SlipBoatMoveRequest & { details: SlipBoatMoveDetails }) | null
  >(null);
  const [boatMoveSubmitting, setBoatMoveSubmitting] = useState(false);
  const [geoMap, setGeoMap] = useState<SlipGeoMapState | null>(null);
  const [addBerthOpen, setAddBerthOpen] = useState(false);
  const [editorPanelOpen, setEditorPanelOpen] = useState(false);
  const [finderOpen, setFinderOpen] = useState(false);
  const [pendingPlaceSlipId, setPendingPlaceSlipId] = useState<number | null>(
    null,
  );
  const [canvasSize, setCanvasSize] = useState({ width: 900, height: 560 });
  const [loadedMarinaLayoutId, setLoadedMarinaLayoutId] = useState<
    number | null
  >(null);
  const [selectionRect, setSelectionRect] = useState<{
    startX: number;
    startY: number;
    x: number;
    y: number;
    width: number;
    height: number;
    active: boolean;
  }>({
    startX: 0,
    startY: 0,
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    active: false,
  });
  const [undoStack, setUndoStack] = useState<Snapshot[]>([]);
  const [redoStack, setRedoStack] = useState<Snapshot[]>([]);
  const [guideVisible, setGuideVisible] = useState(false);

  const stageRef = useRef<Konva.Stage | null>(null);
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const currentSnapshot = useMemo(
    () => ({
      nodes: deepClone(layoutNodes),
      lanes: deepClone(lanes),
      features: deepClone(geoFeatures),
    }),
    [layoutNodes, lanes, geoFeatures],
  );

  const marinasSorted = useMemo(() => {
    return [...marinas].sort((a, b) => {
      if (b.slips.length !== a.slips.length)
        return b.slips.length - a.slips.length;
      return a.name.localeCompare(b.name);
    });
  }, [marinas]);

  const preferredMarinaWithSlips = useMemo(() => {
    const elCid =
      marinasSorted.find(
        (marina) =>
          marina.slips.length > 0 && /el\s*cid/i.test(marina.name || ""),
      ) || null;
    return (
      elCid || marinasSorted.find((marina) => marina.slips.length > 0) || null
    );
  }, [marinasSorted]);

  const marinasWithSlipsCount = useMemo(
    () => marinas.filter((marina) => marina.slips.length > 0).length,
    [marinas],
  );

  const selectedMarina = useMemo(
    () => marinas.find((marina) => marina.id === selectedMarinaId) || null,
    [marinas, selectedMarinaId],
  );

  const selectedOps = useMemo(() => {
    if (!selectedSlipId) return null;
    return opsBySlipId.get(selectedSlipId) || null;
  }, [opsBySlipId, selectedSlipId]);

  useEffect(() => {
    if (!selectedMarina) return;
    if (prefersEnsenadaSlipLayout(selectedMarina)) {
      setSelectedTemplate("ensenada-fingers");
    } else if (prefersMazatlanSlipLayout(selectedMarina)) {
      setSelectedTemplate("mazatlan-basin");
    } else {
      setSelectedTemplate("muelles");
    }
  }, [selectedMarina?.id]);

  const selectedSlip = useMemo(() => {
    if (!selectedMarina || !selectedSlipId) return null;
    return (
      selectedMarina.slips.find((slip) => slip.id === selectedSlipId) || null
    );
  }, [selectedMarina, selectedSlipId]);

  const selectedLane = useMemo(
    () => lanes.find((lane) => lane.id === selectedLaneId) || null,
    [lanes, selectedLaneId],
  );

  const slipsById = useMemo(() => {
    return new Map(
      (selectedMarina?.slips || []).map((slip) => [slip.id, slip]),
    );
  }, [selectedMarina]);
  const marinaSlipIds = useMemo(
    () => new Set((selectedMarina?.slips || []).map((slip) => slip.id)),
    [selectedMarina],
  );

  const maxSlipPrice = useMemo(() => {
    if (!selectedMarina || selectedMarina.slips.length === 0) return 1;
    return Math.max(
      ...selectedMarina.slips.map((s) => Number(s.price_per_day || 0)),
      1,
    );
  }, [selectedMarina]);

  const canEdit = useMemo(() => {
    if (!collaborationLock) return true;
    return collaborationLock.hostId === host?.id;
  }, [collaborationLock, host?.id]);

  const isLiveMode = studioMode === "live";
  const layoutEditable = canEdit && !isLiveMode;
  const isChartLab = chartLabEnabled;

  // Leaving Edit Layout → clear CAD selection so Live Ops starts clean.
  useEffect(() => {
    if (!isLiveMode) return;
    setSelectedSlipId(null);
    setSelectedSlipIds([]);
    setSelectedLaneId(null);
    setPendingPlaceSlipId(null);
    setOpsPanelOpen(false);
  }, [isLiveMode]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get("chartLab");
    if (raw === "1" || raw === "true") {
      setChartLabEnabled(true);
      writeChartLabEnabled(true);
      return;
    }
    if (raw === "0" || raw === "false") {
      setChartLabEnabled(false);
      writeChartLabEnabled(false);
      return;
    }
    setChartLabEnabled(
      resolveSlipStudioRenderer({ search: null, storageEnabled: undefined }) ===
        "chart-lab",
    );
  }, []);

  const toggleChartLab = () => {
    setChartLabEnabled((prev) => {
      const next = !prev;
      writeChartLabEnabled(next);
      return next;
    });
  };

  const pushHistory = () => {
    setUndoStack((prev) => {
      const trimmed = prev.length > 50 ? prev.slice(prev.length - 50) : prev;
      return [...trimmed, currentSnapshot];
    });
    setRedoStack([]);
  };

  const undo = () => {
    if (undoStack.length === 0 || !canEdit) return;
    const last = undoStack[undoStack.length - 1];
    setRedoStack((redoPrev) => [...redoPrev, currentSnapshot]);
    setUndoStack((prev) => prev.slice(0, -1));
    setLayoutNodes(last.nodes);
    setLanes(last.lanes);
    setGeoFeatures(last.features);
    void saveLayout({
      nodes: last.nodes,
      lanes: last.lanes,
      features: last.features,
    });
  };

  const redo = () => {
    if (redoStack.length === 0 || !canEdit) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((undoPrev) => [...undoPrev, currentSnapshot]);
    setRedoStack((prev) => prev.slice(0, -1));
    setLayoutNodes(next.nodes);
    setLanes(next.lanes);
    setGeoFeatures(next.features);
    void saveLayout({
      nodes: next.nodes,
      lanes: next.lanes,
      features: next.features,
    });
  };

  const undoRef = useRef(undo);
  const redoRef = useRef(redo);
  undoRef.current = undo;
  redoRef.current = redo;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!canEdit || !layoutEditable) return;
      const target = event.target as HTMLElement | null;
      if (
        target?.closest("input, textarea, select, [contenteditable='true']")
      ) {
        return;
      }
      const mod = event.metaKey || event.ctrlKey;
      if (!mod) return;
      const key = event.key.toLowerCase();
      if (key === "z" && !event.shiftKey) {
        event.preventDefault();
        undoRef.current();
        return;
      }
      if ((key === "z" && event.shiftKey) || key === "y") {
        event.preventDefault();
        redoRef.current();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [canEdit, layoutEditable]);

  const snapCoordinate = (value: number) =>
    snapToGrid
      ? Math.round(value / GRID_SPACING) * GRID_SPACING
      : Math.round(value / 4) * 4;

  const fitMapInView = (
    nodes: SlipLayoutNode[] = layoutNodes,
    laneItems: DockLane[] = lanes,
  ) => {
    const fitted = fitLayoutToViewport(nodes, laneItems, canvasSize);
    setStageScale(fitted.scale);
    setStagePosition(fitted.position);
  };

  useEffect(() => {
    dispatch(fetchHostMarinaManagement());
  }, [dispatch]);

  useEffect(() => {
    if (marinas.length === 0) {
      setSelectedMarinaId(null);
      return;
    }

    const portalStillExists =
      portalMarinaId !== null &&
      marinas.some((marina) => marina.id === portalMarinaId);

    const selectedStillExists =
      selectedMarinaId !== null &&
      marinas.some((marina) => marina.id === selectedMarinaId);

    if (portalStillExists && portalMarinaId !== selectedMarinaId) {
      setSelectedMarinaId(portalMarinaId);
      return;
    }

    if (!selectedStillExists) {
      const fallbackMarina = preferredMarinaWithSlips || marinasSorted[0];
      const nextId = fallbackMarina?.id || null;
      setSelectedMarinaId(nextId);
      if (nextId != null) {
        dispatch(setSelectedPortalMarinaId(nextId));
      }
    }
  }, [
    marinas,
    marinasSorted,
    preferredMarinaWithSlips,
    selectedMarinaId,
    portalMarinaId,
    dispatch,
  ]);

  useEffect(() => {
    if (!selectedMarinaId) return;
    void dispatch(
      fetchSlipStudioOps({ marinaId: selectedMarinaId, date: opsDate }),
    );
  }, [dispatch, selectedMarinaId, opsDate]);

  const requestBoatMove = (move: SlipBoatMoveRequest) => {
    if (!selectedMarina) return;
    const fromOps = opsBySlipId.get(move.fromSlipId);
    const booking = fromOps?.booking;
    const target = selectedMarina.slips.find((s) => s.id === move.toSlipId);
    if (!booking || !target) return;
    const from = selectedMarina.slips.find((s) => s.id === move.fromSlipId);
    const targetOps = opsBySlipId.get(move.toSlipId);
    setBoatMove({
      ...move,
      details: {
        boatName:
          booking.boat?.name || booking.guest?.fullName || `#${booking.id}`,
        fromSlip:
          from?.slip_number || fromOps?.slipNumber || `#${move.fromSlipId}`,
        toSlip: target.slip_number,
        checkIn: booking.checkInDate,
        checkOut: booking.checkOutDate,
        fit: boatFitsBerth(
          {
            lengthMeters: booking.boat?.lengthMeters,
            beamMeters: booking.boat?.widthMeters,
          },
          {
            lengthMeters: target.length_meters,
            widthMeters: target.width_meters,
          },
        ),
        targetOccupied: Boolean(
          targetOps &&
            (targetOps.occupancy === "booked" ||
              targetOps.occupancy === "blocked"),
        ),
      },
    });
  };

  const confirmBoatMove = async () => {
    if (!boatMove || !selectedMarinaId) return;
    setBoatMoveSubmitting(true);
    const result = await dispatch(
      assignHostBookingSlip({
        bookingId: boatMove.bookingId,
        slipId: boatMove.toSlipId,
      }),
    );
    setBoatMoveSubmitting(false);
    if (assignHostBookingSlip.fulfilled.match(result)) {
      toast.success(
        t("admin.slips.boats.moveSuccess", {
          boat: boatMove.details.boatName,
          to: boatMove.details.toSlip,
        }),
      );
      setBoatMove(null);
      setSelectedSlipId(boatMove.toSlipId);
      void dispatch(
        fetchSlipStudioOps({ marinaId: selectedMarinaId, date: opsDate }),
      );
      return;
    }
    toast.error(
      translateError(result.payload as string) ||
        t("admin.slips.boats.moveFailed"),
    );
  };

  useEffect(() => {
    const el = canvasWrapRef.current;
    if (!el) return;
    const resize = () => {
      setCanvasSize({
        width: Math.max(520, el.clientWidth),
        height: 600,
      });
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const saveLayout = async (
    options?: Partial<{
      lock: CollaborationLock | null;
      nodes: SlipLayoutNode[];
      lanes: DockLane[];
      features: SlipGeoFeature[];
      map: SlipGeoMapState;
      markers: SlipGeoMarker[];
      pontoons: SlipGeoPontoon[];
    }>,
  ) => {
    if (!selectedMarina || !sessionToken) return false;
    setLayoutSaving(true);
    setLayoutError(null);
    try {
      const payload: SlipLayoutPayload = {
        schemaVersion: SLIP_LAYOUT_SCHEMA_V4,
        viewport: {
          x: stagePosition.x,
          y: stagePosition.y,
          scale: stageScale,
        },
        nodes: options?.nodes || layoutNodes,
        lanes: options?.lanes || lanes,
        collaborationLock:
          options?.lock === undefined ? collaborationLock : options.lock,
        map:
          options?.map ||
          geoMap ||
          defaultSlipGeoMapState({
            latitude: selectedMarina.latitude,
            longitude: selectedMarina.longitude,
          }),
        features:
          options?.features !== undefined ? options.features : geoFeatures,
        markers: options?.markers ?? geoMarkers,
        pontoons: options?.pontoons ?? geoPontoons,
      };

      const result = await dispatch(
        saveSlipLayout({
          marinaId: selectedMarina.id,
          layout: payload as unknown as Record<string, unknown>,
          version: layoutVersion,
        }),
      );
      if (!saveSlipLayout.fulfilled.match(result)) {
        setLayoutError(
          (result.payload as string) || t("admin.slips.layout.saveFailed"),
        );
        return false;
      }
      setLayoutVersion(Number(result.payload?.version || layoutVersion + 1));
      if (options?.lock !== undefined) {
        setCollaborationLock(options.lock);
      }
      return true;
    } catch (err: unknown) {
      setLayoutError(
        toApiErrorMessage(err, t("admin.slips.layout.saveFailed")),
      );
      return false;
    } finally {
      setLayoutSaving(false);
    }
  };

  const persistLayoutChanges = (
    nextNodes: SlipLayoutNode[] = layoutNodes,
    nextLanes: DockLane[] = lanes,
  ) => {
    if (!canEdit) return;
    void saveLayout({
      nodes: nextNodes,
      lanes: nextLanes,
    });
  };

  const resetGeoForMarina = (marina: MarinaManagementItem) => {
    setGeoFeatures([]);
    setGeoMarkers([]);
    setGeoPontoons([]);
    setGeoMap(
      defaultSlipGeoMapState({
        latitude: marina.latitude,
        longitude: marina.longitude,
      }),
    );
    setPendingPlaceSlipId(null);
  };

  useEffect(() => {
    let cancelled = false;
    const loadLayout = async () => {
      if (!selectedMarina || !sessionToken) return;
      const marinaId = selectedMarina.id;
      setLayoutLoading(true);
      setLayoutError(null);
      setLoadedMarinaLayoutId(marinaId);
      setUndoStack([]);
      setRedoStack([]);
      try {
        const result = await dispatch(fetchSlipLayout({ marinaId }));
        if (cancelled) return;
        if (!fetchSlipLayout.fulfilled.match(result)) {
          const template = buildDefaultSlipLayout(
            selectedMarina.slips,
            selectedMarina,
          );
          setLayoutNodes(template.nodes);
          setLanes(template.lanes);
          setCollaborationLock(null);
          resetGeoForMarina(selectedMarina);
          setLayoutVersion(0);
          setLayoutError(
            (result.payload as string) || t("admin.slips.layout.loadFailed"),
          );
          return;
        }

        const data = result.payload;
        const layout = data?.layout as SlipLayoutPayload | null;
        if (layout && Array.isArray(layout.nodes)) {
          const nextNodes = layout.nodes;
          const nextLanes = Array.isArray(layout.lanes) ? layout.lanes : [];
          setLayoutNodes(nextNodes);
          setLanes(nextLanes);
          setCollaborationLock(layout.collaborationLock || null);
          const slipIds = new Set(selectedMarina.slips.map((s) => s.id));
          setGeoFeatures(
            pruneOrphanGeoFeatures(
              parseSlipGeoFeatures(layout.features),
              slipIds,
            ),
          );
          setGeoMarkers(parseSlipGeoMarkers(layout.markers));
          setGeoPontoons(parseSlipGeoPontoons(layout.pontoons));
          setGeoMap(
            parseSlipGeoMapState(
              layout.map,
              defaultSlipGeoMapState({
                latitude: selectedMarina.latitude,
                longitude: selectedMarina.longitude,
              }),
            ),
          );
          setPendingPlaceSlipId(null);
          const fitted = fitLayoutToViewport(nextNodes, nextLanes, canvasSize);
          setStageScale(fitted.scale);
          setStagePosition(fitted.position);
        } else {
          const template = buildDefaultSlipLayout(
            selectedMarina.slips,
            selectedMarina,
          );
          setLayoutNodes(template.nodes);
          setLanes(template.lanes);
          setCollaborationLock(null);
          resetGeoForMarina(selectedMarina);
          const fitted = fitLayoutToViewport(
            template.nodes,
            template.lanes,
            canvasSize,
          );
          setStageScale(fitted.scale);
          setStagePosition(fitted.position);
        }
        setLayoutVersion(Number(data?.version || 0));
      } catch (err: unknown) {
        if (cancelled) return;
        const template = buildDefaultSlipLayout(
          selectedMarina.slips,
          selectedMarina,
        );
        setLayoutNodes(template.nodes);
        setLanes(template.lanes);
        setCollaborationLock(null);
        resetGeoForMarina(selectedMarina);
        setLayoutVersion(0);
        setLayoutError(
          toApiErrorMessage(err, t("admin.slips.layout.loadFailed")),
        );
      } finally {
        if (!cancelled) setLayoutLoading(false);
      }
    };

    loadLayout();
    return () => {
      cancelled = true;
    };
  }, [selectedMarina?.id, sessionToken, dispatch]);

  useEffect(() => {
    if (!selectedMarina || loadedMarinaLayoutId !== selectedMarina.id) return;

    const slipIds = new Set(selectedMarina.slips.map((s) => s.id));
    setGeoFeatures((prev) => pruneOrphanGeoFeatures(prev, slipIds));
    setPendingPlaceSlipId((prev) =>
      prev != null && !slipIds.has(prev) ? null : prev,
    );

    setLayoutNodes((prev) => {
      const prevBySlipId = new Map(prev.map((node) => [node.slipId, node]));
      const merged: SlipLayoutNode[] = [];
      let newCount = 0;

      for (const slip of selectedMarina.slips) {
        const existing = prevBySlipId.get(slip.id);
        if (existing) {
          merged.push(existing);
        } else {
          const index = selectedMarina.slips.length + newCount;
          merged.push({
            slipId: slip.id,
            x: 40 + (index % 10) * 92,
            y: 40 + Math.floor(index / 10) * 72,
            width: 74,
            height: 42,
            rotation: 0,
          });
          newCount += 1;
        }
      }
      return merged;
    });
  }, [selectedMarina, loadedMarinaLayoutId]);

  const toggleLock = async (nextLock: CollaborationLock | null) => {
    if (!selectedMarina || !host) return;
    setLockUpdating(true);
    const ok = await saveLayout({ lock: nextLock });
    setLockUpdating(false);
    if (ok) await dispatch(fetchHostMarinaManagement());
  };

  const applyTemplate = () => {
    if (!selectedMarina || !canEdit) return;
    pushHistory();
    const template = buildTemplate(selectedMarina.slips, selectedTemplate, t);
    setLayoutNodes(template.nodes);
    setLanes(template.lanes);
    persistLayoutChanges(template.nodes, template.lanes);
    fitMapInView(template.nodes, template.lanes);
  };

  const exportLayoutJson = () => {
    if (!selectedMarina) return;
    const exportPayload: SlipLayoutPayload = {
      schemaVersion: SLIP_LAYOUT_SCHEMA_V4,
      viewport: {
        x: stagePosition.x,
        y: stagePosition.y,
        scale: stageScale,
      },
      nodes: layoutNodes,
      lanes,
      collaborationLock,
      map:
        geoMap ||
        defaultSlipGeoMapState({
          latitude: selectedMarina.latitude,
          longitude: selectedMarina.longitude,
        }),
      features: geoFeatures,
      markers: geoMarkers,
      pontoons: geoPontoons,
    };
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${selectedMarina.name.toLowerCase().replace(/\s+/g, "-")}-slip-layout.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importLayoutJson = async (file: File) => {
    if (!selectedMarina || !canEdit) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const validation = validateImportedLayout(parsed, marinaSlipIds, t);
      if (!validation.layout) {
        setLayoutError(
          validation.error || t("admin.slips.layout.importFailed"),
        );
        return;
      }
      const imported = validation.layout;

      pushHistory();
      setLayoutNodes(imported.nodes);
      setLanes(imported.lanes);
      setCollaborationLock(null);
      const slipIds = new Set(selectedMarina.slips.map((s) => s.id));
      const nextFeatures = pruneOrphanGeoFeatures(
        imported.features || [],
        slipIds,
      );
      setGeoFeatures(nextFeatures);
      const rawImport = parsed as Record<string, unknown> | null;
      const importedMarkers = parseSlipGeoMarkers(rawImport?.markers);
      const importedPontoons = parseSlipGeoPontoons(rawImport?.pontoons);
      setGeoMarkers(importedMarkers);
      setGeoPontoons(importedPontoons);
      if (imported.map) {
        setGeoMap(
          parseSlipGeoMapState(
            imported.map,
            defaultSlipGeoMapState({
              latitude: selectedMarina.latitude,
              longitude: selectedMarina.longitude,
            }),
          ),
        );
      }
      setPendingPlaceSlipId(null);
      const fitted = fitLayoutToViewport(
        imported.nodes,
        imported.lanes,
        canvasSize,
      );
      setStagePosition(fitted.position);
      setStageScale(fitted.scale);
      setLayoutError(null);
      void saveLayout({
        nodes: imported.nodes,
        lanes: imported.lanes,
        features: nextFeatures,
        markers: importedMarkers,
        pontoons: importedPontoons,
        ...(imported.map ? { map: imported.map } : {}),
      });
    } catch {
      setLayoutError(t("admin.slips.layout.importFailed"));
    }
  };

  const filteredSlips = useMemo(() => {
    if (!selectedMarina) return [];
    const query = slipSearch.trim().toLowerCase();
    const rows = query
      ? selectedMarina.slips.filter((slip) => {
          return (
            slip.slip_number.toLowerCase().includes(query) ||
            String(slip.id).includes(query) ||
            (slip.notes || "").toLowerCase().includes(query)
          );
        })
      : selectedMarina.slips;
    return [...rows].sort((a, b) =>
      compareSlipNumbers(a.slip_number, b.slip_number),
    );
  }, [selectedMarina, slipSearch]);

  const slipsGroupedByDock = useMemo(() => {
    const docks = selectedMarina?.docks || [];
    const dockNameById = new Map(docks.map((d) => [d.id, d.name]));
    const unassignedLabel = t("admin.slips.docks.unassigned");
    const groups = new Map<string, typeof filteredSlips>();
    for (const slip of filteredSlips) {
      const key =
        slip.dock_id != null && dockNameById.has(slip.dock_id)
          ? String(dockNameById.get(slip.dock_id))
          : unassignedLabel;
      const list = groups.get(key) || [];
      list.push(slip);
      groups.set(key, list);
    }
    const orderedNames = [...docks.map((d) => d.name), unassignedLabel];
    const seen = new Set<string>();
    const out: Array<{ dockName: string; slips: typeof filteredSlips }> = [];
    for (const name of orderedNames) {
      const slips = groups.get(name);
      if (!slips?.length || seen.has(name)) continue;
      seen.add(name);
      out.push({ dockName: name, slips });
    }
    for (const [name, slips] of groups) {
      if (seen.has(name)) continue;
      out.push({ dockName: name, slips });
    }
    return out;
  }, [filteredSlips, selectedMarina?.docks, t]);

  const stats = useMemo(() => {
    if (!selectedMarina) {
      return { total: 0, available: 0, reserved: 0, utilities: 0 };
    }
    const total = selectedMarina.slips.length;
    const available = selectedMarina.slips.filter(
      (slip) => slip.is_available && !slip.is_reserved,
    ).length;
    const reserved = selectedMarina.slips.filter(
      (slip) => slip.is_reserved,
    ).length;
    const utilities = selectedMarina.slips.filter(
      (slip) => slip.has_power && slip.has_water,
    ).length;
    return { total, available, reserved, utilities };
  }, [selectedMarina]);

  const onWheelZoom = (event: Konva.KonvaEventObject<WheelEvent>) => {
    event.evt.preventDefault();
    const stage = stageRef.current;
    if (!stage) return;

    const oldScale = stageScale;
    const pointer = stage.getPointerPosition();
    if (!pointer) return;

    const scaleBy = 1.07;
    const direction = event.evt.deltaY > 0 ? -1 : 1;
    const newScale = clamp(
      direction > 0 ? oldScale * scaleBy : oldScale / scaleBy,
      MIN_CANVAS_SCALE,
      MAX_CANVAS_SCALE,
    );

    const mousePointTo = {
      x: (pointer.x - stagePosition.x) / oldScale,
      y: (pointer.y - stagePosition.y) / oldScale,
    };

    const newPos = {
      x: pointer.x - mousePointTo.x * newScale,
      y: pointer.y - mousePointTo.y * newScale,
    };

    setStageScale(newScale);
    setStagePosition(newPos);
  };

  const applyBulkPatch = async (
    patch: Partial<{
      is_available: boolean;
      is_reserved: boolean;
      has_power: boolean;
      has_water: boolean;
    }>,
  ) => {
    if (!selectedMarina || selectedSlipIds.length === 0 || !canEdit) return;

    const targets = selectedSlipIds.filter((id) =>
      selectedMarina.slips.some((slip) => slip.id === id),
    );
    if (targets.length === 0) return;

    for (const slipId of targets) {
      const result = await dispatch(
        manageMarinaSlips({
          action: "update",
          slipId,
          slip: patch,
        }),
      );
      if (!manageMarinaSlips.fulfilled.match(result)) {
        setLayoutError(t("admin.slips.layout.bulkUpdateFailed"));
        break;
      }
    }
    await dispatch(fetchHostMarinaManagement());
  };

  const attachSelectedSlipsToDock = () => {
    if (!selectedLane || selectedSlipIds.length === 0 || !canEdit) return;
    const targetIds = layoutNodes
      .filter((node) => selectedSlipIds.includes(node.slipId))
      .map((node) => node.slipId);
    if (targetIds.length === 0) return;

    const perItemWidth = 84;
    const spacing = 8;
    const nextNodes = layoutNodes.map((node) => ({ ...node }));
    targetIds.forEach((slipId, index) => {
      const node = nextNodes.find((item) => item.slipId === slipId);
      if (!node) return;

      if (selectedLane.figureType === "circle") {
        const radius = selectedLane.radius || selectedLane.width / 2;
        const cx = selectedLane.x + radius;
        const cy = selectedLane.y + radius;
        const angle =
          -Math.PI / 2 + (index / Math.max(1, targetIds.length)) * Math.PI * 2;
        node.x = snapCoordinate(
          cx + Math.cos(angle) * (radius + 18) - node.width / 2,
        );
        node.y = snapCoordinate(
          cy + Math.sin(angle) * (radius + 18) - node.height / 2,
        );
        node.rotation = (angle * 180) / Math.PI + 90;
        return;
      }

      const row = Math.floor(
        (index * perItemWidth) / Math.max(perItemWidth, selectedLane.width),
      );
      const xInLane =
        (index * perItemWidth) % Math.max(perItemWidth, selectedLane.width);
      node.x = snapCoordinate(selectedLane.x + xInLane + 8);
      node.y = snapCoordinate(
        selectedLane.figureType === "pier"
          ? selectedLane.y - node.height - 10
          : selectedLane.y + row * (node.height + spacing) + 8,
      );
      node.rotation =
        selectedLane.figureType === "pier" ? 0 : node.rotation || 0;
    });

    setLayoutNodes(nextNodes);
    persistLayoutChanges(nextNodes, lanes);
  };

  const emptyValues = {
    action: "create" as "create" | "update" | "delete",
    slipId: "",
    slip_number: "",
    length_ft: "",
    width_ft: "",
    depth_ft: "",
    price_per_day: "",
    power_capacity_amps: "",
    notes: "",
    dock_id: "none",
    berth_type: "fixed" as "fixed" | "floating" | "mooring",
    is_available: true,
    is_reserved: false,
    has_power: true,
    has_water: true,
  };

  const slipsFormik = useFormik({
    enableReinitialize: true,
    initialValues: emptyValues,
    validationSchema: Yup.object({
      action: Yup.string().required(),
      slipId: Yup.string().when("action", {
        is: (value: string) => value !== "create",
        then: (schema) => schema.required(t("validation.slipIdRequired")),
      }),
      slip_number: Yup.string().when("action", {
        is: (value: string) => value !== "delete",
        then: (schema) => schema.required(t("validation.slipNumberRequired")),
      }),
      length_ft: Yup.number().when("action", {
        is: (value: string) => value !== "delete",
        then: (schema) =>
          schema.min(1).required(t("validation.lengthRequired")),
      }),
      width_ft: Yup.number().when("action", {
        is: (value: string) => value !== "delete",
        then: (schema) => schema.min(1).required(t("validation.widthRequired")),
      }),
      price_per_day: Yup.number().when("action", {
        is: (value: string) => value !== "delete",
        then: (schema) => schema.min(0).required(t("validation.priceRequired")),
      }),
    }),
    onSubmit: async (values) => {
      if (!selectedMarina || !canEdit) return;
      if (values.action !== "create" && !values.slipId) return;
      setLayoutError(null);

      const payload: any = { action: values.action };
      if (values.action === "create") {
        payload.marinaId = selectedMarina.id;
      } else {
        payload.slipId = Number(values.slipId);
      }

      if (values.action !== "delete") {
        payload.slip = {
          slip_number: values.slip_number || undefined,
          length_meters: feetInputToMeters(values.length_ft),
          width_meters: feetInputToMeters(values.width_ft),
          depth_meters: feetInputToMeters(values.depth_ft),
          price_per_day: toNumberOrUndefined(values.price_per_day),
          power_capacity_amps: toNumberOrUndefined(values.power_capacity_amps),
          notes: values.notes || undefined,
          dock_id:
            values.dock_id === "none" ? null : Number(values.dock_id) || null,
          berth_type: values.berth_type,
          is_available: values.is_available,
          is_reserved: values.is_reserved,
          has_power: values.has_power,
          has_water: values.has_water,
        };
      }

      const result = await dispatch(manageMarinaSlips(payload));
      if (manageMarinaSlips.fulfilled.match(result)) {
        await dispatch(fetchHostMarinaManagement());
        slipsFormik.resetForm({ values: { ...emptyValues, action: "create" } });
        if (values.action === "delete") {
          setSelectedSlipId(null);
          setSelectedSlipIds((prev) =>
            prev.filter((id) => id !== Number(values.slipId)),
          );
        }
        if (values.action === "create") {
          const newId = Number((result.payload as { slipId?: number })?.slipId);
          if (Number.isFinite(newId) && newId > 0) {
            setPendingPlaceSlipId(newId);
            setSelectedSlipId(newId);
            setStudioView("map");
          }
        }
        setEditorPanelOpen(false);
      }
    },
  });

  const applySlipToForm = (
    slip: MarinaManagementItem["slips"][number],
    action: "update" | "delete" = "update",
  ) => {
    setSelectedSlipId(slip.id);
    setSelectedLaneId(null);
    setSelectedSlipIds((prev) => (prev.includes(slip.id) ? prev : [slip.id]));
    setEditorPanelOpen(true);
    slipsFormik.setValues({
      action,
      slipId: String(slip.id),
      slip_number: slip.slip_number,
      length_ft: metersToFeetInput(slip.length_meters),
      width_ft: metersToFeetInput(slip.width_meters),
      depth_ft: metersToFeetInput(slip.depth_meters),
      price_per_day: String(slip.price_per_day),
      power_capacity_amps:
        slip.power_capacity_amps !== null
          ? String(slip.power_capacity_amps)
          : "",
      notes: slip.notes || "",
      dock_id: slip.dock_id != null ? String(slip.dock_id) : "none",
      berth_type: slip.berth_type || "fixed",
      is_available: slip.is_available,
      is_reserved: slip.is_reserved,
      has_power: slip.has_power,
      has_water: slip.has_water,
    });
  };

  const resetToCreate = () => {
    setSelectedSlipId(null);
    setSelectedSlipIds([]);
    slipsFormik.resetForm({ values: { ...emptyValues, action: "create" } });
  };

  const openCreateEditor = () => {
    resetToCreate();
    setEditorPanelOpen(true);
  };

  const handleCreateDock = async (name: string): Promise<number | null> => {
    if (!selectedMarina) return null;
    const result = await dispatch(
      manageMarinaDocks({
        action: "create",
        marinaId: selectedMarina.id,
        dock: { name },
      }),
    );
    if (!manageMarinaDocks.fulfilled.match(result)) return null;
    await dispatch(fetchHostMarinaManagement());
    return Number(result.payload.dockId) || null;
  };

  const handleAddBerth = async (values: AddBerthFormValues) => {
    if (!selectedMarina) return;
    const result = await dispatch(
      manageMarinaSlips({
        action: "create",
        marinaId: selectedMarina.id,
        slip: {
          slip_number: values.slip_number,
          length_meters: feetInputToMeters(values.length_ft),
          width_meters: feetInputToMeters(values.width_ft),
          depth_meters: feetInputToMeters(values.depth_ft),
          price_per_day: Number(values.price_per_day),
          dock_id:
            values.dock_id === "none" ? null : Number(values.dock_id) || null,
          berth_type: values.berth_type,
          is_available: true,
          is_reserved: false,
          has_power: true,
          has_water: true,
        },
      }),
    );
    if (!manageMarinaSlips.fulfilled.match(result)) return;
    await dispatch(fetchHostMarinaManagement());
    const newId = Number(result.payload.slipId);
    setAddBerthOpen(false);
    if (Number.isFinite(newId) && newId > 0) {
      setPendingPlaceSlipId(newId);
      setSelectedSlipId(newId);
      setStudioView("map");
    }
  };

  return (
    <AdminLayout>
      <MetaHelmet
        title={t("admin.slips.metaTitle")}
        description={t("admin.slips.metaDescription")}
        noindex
      />
      <div className="space-y-6">
        <div className="mb-4 space-y-3">
          <AdminPageHeader
            icon={Anchor}
            title={t("admin.slips.pageTitle")}
            badge={
              !canEdit && collaborationLock ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
                  <Lock className="h-3.5 w-3.5" />
                  {t("admin.slips.lockedBy", {
                    host: collaborationLock.hostName,
                  })}
                </span>
              ) : null
            }
            actions={
              <Select
                value={selectedMarinaId ? String(selectedMarinaId) : "none"}
                onValueChange={(value) => {
                  const nextId = value === "none" ? null : Number(value);
                  setSelectedMarinaId(nextId);
                  if (nextId != null) {
                    dispatch(setSelectedPortalMarinaId(nextId));
                  }
                }}
              >
                <SelectTrigger className="h-9 w-full sm:w-64">
                  <SelectValue
                    placeholder={t("admin.slips.selectMarina.placeholder")}
                  />
                </SelectTrigger>
                <SelectContent>
                  {marinasSorted.map((marina) => (
                    <SelectItem key={marina.id} value={String(marina.id)}>
                      {marina.name} ({marina.slips.length})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            }
          />

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-border bg-card p-0.5">
              <Button
                type="button"
                size="sm"
                variant={isLiveMode ? "default" : "ghost"}
                className="h-8"
                onClick={() => dispatch(setSlipStudioMode("live"))}
              >
                <Radio className="mr-1.5 h-3.5 w-3.5" />
                {t("admin.slips.studio2.liveOps")}
              </Button>
              <Button
                type="button"
                size="sm"
                variant={!isLiveMode ? "default" : "ghost"}
                className="h-8"
                onClick={() => dispatch(setSlipStudioMode("edit"))}
              >
                <LayoutTemplate className="mr-1.5 h-3.5 w-3.5" />
                {t("admin.slips.studio2.editLayout")}
              </Button>
            </div>

            <div className="inline-flex rounded-lg border border-border bg-card p-0.5">
              <Button
                type="button"
                size="sm"
                variant={studioView === "list" ? "default" : "ghost"}
                className="h-8"
                onClick={() => setStudioView("list")}
              >
                <List className="mr-1.5 h-3.5 w-3.5" />
                {t("admin.slips.views.list")}
              </Button>
              <Button
                type="button"
                size="sm"
                variant={studioView === "map" ? "default" : "ghost"}
                className="h-8"
                onClick={() => setStudioView("map")}
              >
                <MapIcon className="mr-1.5 h-3.5 w-3.5" />
                {t("admin.slips.views.map")}
              </Button>
              <Button
                type="button"
                size="sm"
                variant={studioView === "chart" ? "default" : "ghost"}
                className="h-8"
                onClick={() => {
                  setStudioView("chart");
                  if (!chartLabEnabled) {
                    setChartLabEnabled(true);
                    writeChartLabEnabled(true);
                  }
                }}
              >
                <LayoutTemplate className="mr-1.5 h-3.5 w-3.5" />
                {t("admin.slips.views.chart")}
              </Button>
              <Button
                type="button"
                size="sm"
                variant={studioView === "planner" ? "default" : "ghost"}
                className="h-8"
                onClick={() => setStudioView("planner")}
              >
                <Puzzle className="mr-1.5 h-3.5 w-3.5" />
                {t("admin.slips.views.planner")}
              </Button>
            </div>

            <Button
              type="button"
              size="sm"
              className="h-8"
              onClick={openCreateEditor}
              disabled={!canEdit}
            >
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              {t("admin.slips.createNewSlip")}
            </Button>
          </div>

          {isLiveMode ? (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <SlipStudioLegend summary={opsSummary} />
                {opsLoading ? (
                  <p className="text-xs text-muted-foreground">
                    {t("admin.slips.studio2.loadingOps")}
                  </p>
                ) : null}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <Input
                  type="date"
                  aria-label={t("admin.slips.studio2.dateLabel")}
                  className="h-9 w-[150px]"
                  value={opsDate}
                  onChange={(e) =>
                    dispatch(setSlipStudioDate(e.target.value || opsDate))
                  }
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-9"
                  onClick={() =>
                    dispatch(
                      setSlipStudioDate(new Date().toISOString().slice(0, 10)),
                    )
                  }
                >
                  {t("admin.slips.studio2.today")}
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              {studioView === "chart" ? (
                <Button
                  type="button"
                  size="sm"
                  variant={isChartLab ? "default" : "outline"}
                  className="h-8"
                  onClick={toggleChartLab}
                  title={t("admin.slips.chartLab.toggleHint")}
                >
                  <FlaskConical className="mr-1.5 h-3.5 w-3.5" />
                  {t("admin.slips.chartLab.toggle")}
                </Button>
              ) : null}

              {canEdit ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8"
                  disabled={lockUpdating || !host}
                  onClick={() =>
                    toggleLock(
                      host
                        ? {
                            hostId: host.id,
                            hostName: host.full_name,
                            lockedAt: new Date().toISOString(),
                          }
                        : null,
                    )
                  }
                >
                  <Lock className="mr-1.5 h-3.5 w-3.5" />
                  {t("admin.slips.lock")}
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8"
                  disabled={lockUpdating || !host}
                  onClick={() => {
                    if (host?.id === collaborationLock?.hostId) {
                      toggleLock(null);
                    }
                  }}
                >
                  <Eye className="mr-1.5 h-3.5 w-3.5" />
                  {t("admin.slips.viewOnly")}
                </Button>
              )}

              {collaborationLock && host?.id === collaborationLock.hostId ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8"
                  disabled={lockUpdating}
                  onClick={() => toggleLock(null)}
                >
                  <Unlock className="mr-1.5 h-3.5 w-3.5" />
                  {t("admin.slips.unlock")}
                </Button>
              ) : null}

              <Button
                size="sm"
                className="h-8"
                onClick={() => saveLayout()}
                disabled={
                  !selectedMarina || layoutLoading || layoutSaving || !canEdit
                }
              >
                <Save className="mr-1.5 h-3.5 w-3.5" />
                {layoutSaving
                  ? t("admin.slips.savingMap")
                  : t("admin.slips.saveMap")}
              </Button>
            </div>
          )}
        </div>

        <AdminErrorMessage
          error={layoutError || error || opsError}
          className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3"
        />

        {guideVisible && (
          <AdminSectionCard
            title={t("admin.slips.quickGuide.title")}
            description={t("admin.slips.quickGuide.description")}
            icon={CircleHelp}
            toolbar={
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setGuideVisible(false)}
              >
                {t("admin.slips.hideGuide")}
              </Button>
            }
          >
            <div className="space-y-1 text-xs text-muted-foreground">
              <p>{t("admin.slips.guideSteps.step1")}</p>
              <p>{t("admin.slips.guideSteps.step2")}</p>
              <p>{t("admin.slips.guideSteps.step3")}</p>
              <p>{t("admin.slips.guideSteps.step4")}</p>
              <p>{t("admin.slips.guideSteps.step5")}</p>
            </div>
            <p className="mt-3 text-xs text-primary">
              {t("admin.slips.marinasWithSlips", {
                withSlips: marinasWithSlipsCount,
                total: marinas.length,
              })}
            </p>
          </AdminSectionCard>
        )}

        {isLoading ? (
          <AdminSlipStudioSkeleton />
        ) : !selectedMarina ? (
          <AdminSectionCard
            title={t("admin.slips.selectMarina.title")}
            description={t("admin.slips.selectMarina.description")}
            icon={Ship}
          >
            <p className="py-6 text-center text-sm text-muted-foreground">
              {t("admin.slips.selectMarinaPrompt")}
            </p>
          </AdminSectionCard>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
              <AdminSectionCard
                className={cn(
                  selectedSlipIds.length > 1 || selectedLane || finderOpen
                    ? "xl:col-span-8"
                    : "xl:col-span-12",
                )}
                title={t("admin.slips.visualMap", {
                  marina: selectedMarina.name,
                })}
                icon={Sparkles}
                toolbar={
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={finderOpen ? "default" : "outline"}
                      onClick={() => setFinderOpen((open) => !open)}
                      aria-expanded={finderOpen}
                    >
                      <Search className="w-4 h-4 mr-1" />
                      {t("admin.slips.slipFinder")}
                      <ChevronDown
                        className={cn(
                          "ml-1 h-3.5 w-3.5 transition-transform",
                          finderOpen && "rotate-180",
                        )}
                      />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={guideVisible ? "default" : "outline"}
                      onClick={() => setGuideVisible((v) => !v)}
                      title={t("admin.slips.showQuickGuide")}
                      aria-label={t("admin.slips.showQuickGuide")}
                    >
                      <CircleHelp className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={exportLayoutJson}
                    >
                      <Download className="w-4 h-4 mr-1" />
                      {t("common.export")}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => importInputRef.current?.click()}
                      disabled={!canEdit}
                    >
                      <Upload className="w-4 h-4 mr-1" />
                      {t("common.import")}
                    </Button>
                    <input
                      ref={importInputRef}
                      type="file"
                      accept="application/json"
                      className="hidden"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) {
                          void importLayoutJson(file);
                        }
                        event.target.value = "";
                      }}
                    />
                    {studioView === "chart" && !isChartLab ? (
                      <>
                        <Select
                          value={selectedTemplate}
                          onValueChange={(value) =>
                            setSelectedTemplate(value as SlipStudioTemplate)
                          }
                        >
                          <SelectTrigger className="w-[190px] h-9">
                            <SelectValue
                              placeholder={t("admin.slips.template")}
                            />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="mazatlan-basin">
                              {t("admin.slips.templates.mazatlanBasin")}
                            </SelectItem>
                            <SelectItem value="muelles">
                              {t("admin.slips.templates.separateMuelles")}
                            </SelectItem>
                            <SelectItem value="ensenada-fingers">
                              {t("admin.slips.templates.ensenadaFingers")}
                            </SelectItem>
                            <SelectItem value="harbor-grid">
                              {t("admin.slips.templates.harborGrid")}
                            </SelectItem>
                            <SelectItem value="linear">
                              {t("admin.slips.templates.linear")}
                            </SelectItem>
                            <SelectItem value="dual-dock">
                              {t("admin.slips.templates.dualDock")}
                            </SelectItem>
                          </SelectContent>
                        </Select>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={applyTemplate}
                          disabled={!canEdit}
                        >
                          <LayoutTemplate className="w-4 h-4 mr-1" />
                          {t("admin.slips.applyTemplate")}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant={snapToGrid ? "default" : "outline"}
                          onClick={() => setSnapToGrid((v) => !v)}
                        >
                          <LayoutTemplate className="w-4 h-4 mr-1" />
                          {t("admin.slips.canvas.snapToGrid")}
                        </Button>
                        <Select
                          value={selectedDockFigureType}
                          onValueChange={(value) =>
                            setSelectedDockFigureType(
                              value as "rect" | "circle" | "pier",
                            )
                          }
                        >
                          <SelectTrigger className="w-[130px] h-9">
                            <SelectValue
                              placeholder={t("admin.slips.dockFigure")}
                            />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="rect">
                              {t("admin.slips.dockFigures.dockBox")}
                            </SelectItem>
                            <SelectItem value="circle">
                              {t("admin.slips.dockFigures.roundBasin")}
                            </SelectItem>
                            <SelectItem value="pier">
                              {t("admin.slips.dockFigures.pierLine")}
                            </SelectItem>
                          </SelectContent>
                        </Select>
                        <Button
                          type="button"
                          size="sm"
                          variant={laneToolEnabled ? "default" : "outline"}
                          onClick={() => {
                            setLaneToolEnabled((v) => !v);
                            setBoxSelectEnabled(false);
                          }}
                          disabled={!canEdit}
                        >
                          <Ship className="w-4 h-4 mr-1" />
                          {t("admin.slips.tools.laneTool")}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant={boxSelectEnabled ? "default" : "outline"}
                          onClick={() => {
                            setBoxSelectEnabled((v) => !v);
                            setLaneToolEnabled(false);
                          }}
                        >
                          <SquareDashedMousePointer className="w-4 h-4 mr-1" />
                          {t("admin.slips.tools.boxSelect")}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant={showOccupancyOverlay ? "default" : "outline"}
                          onClick={() => setShowOccupancyOverlay((v) => !v)}
                        >
                          {t("admin.slips.tools.occupancy")}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant={showRevenueOverlay ? "default" : "outline"}
                          onClick={() => setShowRevenueOverlay((v) => !v)}
                        >
                          {t("admin.slips.tools.revenue")}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={undo}
                          disabled={undoStack.length === 0 || !canEdit}
                        >
                          <Undo2 className="w-4 h-4 mr-1" />
                          {t("admin.slips.tools.undo")}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={redo}
                          disabled={redoStack.length === 0 || !canEdit}
                        >
                          <Undo2 className="w-4 h-4 mr-1 rotate-180" />
                          {t("admin.slips.tools.redo")}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setStageScale((s) =>
                              clamp(
                                s / 1.15,
                                MIN_CANVAS_SCALE,
                                MAX_CANVAS_SCALE,
                              ),
                            )
                          }
                        >
                          <ZoomOut className="w-4 h-4 mr-1" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setStageScale((s) =>
                              clamp(
                                s * 1.15,
                                MIN_CANVAS_SCALE,
                                MAX_CANVAS_SCALE,
                              ),
                            )
                          }
                        >
                          <ZoomIn className="w-4 h-4 mr-1" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => fitMapInView()}
                        >
                          {t("admin.slips.tools.fit")}
                        </Button>
                        <Badge variant="outline" className="text-xs">
                          <Move className="w-3 h-3 mr-1" />
                          {t("admin.slips.tools.dragMapSlips")}
                        </Badge>
                      </>
                    ) : null}
                  </div>
                }
              >
                {studioView === "list" ? (
                  <SlipStudioBerthList
                    slips={selectedMarina.slips}
                    docks={selectedMarina.docks || []}
                    opsBySlipId={opsBySlipId}
                    currencyCode={selectedMarina.currency_code || "USD"}
                    seasonRates={selectedMarina.season_rates || []}
                    search={slipSearch}
                    onSearchChange={setSlipSearch}
                    selectedSlipId={selectedSlipId}
                    onSelectSlip={(id) => {
                      setSelectedSlipId(id);
                      const slip = selectedMarina.slips.find(
                        (s) => s.id === id,
                      );
                      if (slip) applySlipToForm(slip, "update");
                    }}
                    onAddBerth={() => setAddBerthOpen(true)}
                    canEdit={canEdit}
                  />
                ) : studioView === "planner" ? (
                  <SlipStudioPlanner
                    marinaId={selectedMarina.id}
                    docks={selectedMarina.docks || []}
                    currencyCode={selectedMarina.currency_code || "USD"}
                    selectedSlipId={selectedSlipId}
                    onSelectSlip={(id) => {
                      setSelectedSlipId(id);
                      const slip = selectedMarina.slips.find(
                        (s) => s.id === id,
                      );
                      if (slip) applySlipToForm(slip, "update");
                    }}
                    onPlaceOnMap={(id) => {
                      setSelectedSlipId(id);
                      setStudioView("map");
                    }}
                  />
                ) : studioView === "map" ? (
                  <div className="space-y-3">
                    {isLiveMode ? (
                      <SlipStudioTimeline
                        date={opsDate}
                        loading={opsLoading}
                        onDateChange={(next) =>
                          dispatch(setSlipStudioDate(next))
                        }
                      />
                    ) : null}
                    <SlipStudioGeoMap
                      marinaName={selectedMarina.name}
                      marinaLat={selectedMarina.latitude}
                      marinaLng={selectedMarina.longitude}
                      slips={selectedMarina.slips}
                      docks={selectedMarina.docks || []}
                      features={geoFeatures}
                      mapState={
                        geoMap ||
                        defaultSlipGeoMapState({
                          latitude: selectedMarina.latitude,
                          longitude: selectedMarina.longitude,
                        })
                      }
                      opsBySlipId={opsBySlipId}
                      selectedSlipId={selectedSlipId}
                      pendingSlipId={pendingPlaceSlipId}
                      canEdit={layoutEditable}
                      onSelectSlip={(id) => {
                        setSelectedSlipId(id);
                        if (id && isLiveMode) setOpsPanelOpen(true);
                      }}
                      onFeaturesChange={(next) => {
                        pushHistory();
                        setGeoFeatures(next);
                        setPendingPlaceSlipId(null);
                        void saveLayout({ features: next });
                      }}
                      onMapStateChange={(next) => {
                        setGeoMap(next);
                      }}
                      opsDate={opsDate}
                      markers={geoMarkers}
                      pontoons={geoPontoons}
                      onExtrasChange={(next) => {
                        setGeoMarkers(next.markers);
                        setGeoPontoons(next.pontoons);
                        void saveLayout(next);
                      }}
                      onMoveBooking={
                        isLiveMode && canEdit ? requestBoatMove : undefined
                      }
                      canUndo={undoStack.length > 0}
                      canRedo={redoStack.length > 0}
                      onUndo={undo}
                      onRedo={redo}
                    />
                  </div>
                ) : studioView === "chart" && isChartLab ? (
                  <SlipStudioChartLab
                    marinaName={selectedMarina.name}
                    slips={selectedMarina.slips}
                    opsBySlipId={opsBySlipId}
                    selectedSlipId={selectedSlipId}
                    isLiveMode={isLiveMode}
                    onSelectSlip={(slipId) => {
                      setSelectedSlipId(slipId);
                      if (isLiveMode) setOpsPanelOpen(true);
                    }}
                  />
                ) : (
                  <div
                    ref={canvasWrapRef}
                    className="w-full rounded-xl border border-border bg-muted overflow-hidden"
                  >
                    {layoutLoading ? (
                      <div className="h-[600px] relative bg-muted/20">
                        <Shimmer className="absolute inset-0 rounded-none opacity-40" />
                        <div className="absolute inset-0 grid grid-cols-4 grid-rows-3 gap-3 p-6">
                          {Array.from({ length: 12 }).map((_, i) => (
                            <Shimmer
                              key={i}
                              className="rounded-lg"
                              style={{ animationDelay: `${i * 50}ms` }}
                            />
                          ))}
                        </div>
                      </div>
                    ) : (
                      <Stage
                        ref={stageRef}
                        width={canvasSize.width}
                        height={canvasSize.height}
                        scaleX={stageScale}
                        scaleY={stageScale}
                        x={stagePosition.x}
                        y={stagePosition.y}
                        draggable={!boxSelectEnabled}
                        onDragEnd={(event) => {
                          // Avoid child drag events from mutating stage position.
                          if (event.target !== event.currentTarget) return;
                          setStagePosition({
                            x: event.currentTarget.x(),
                            y: event.currentTarget.y(),
                          });
                        }}
                        onWheel={onWheelZoom}
                        onMouseDown={(event) => {
                          const stage = event.target.getStage();
                          const world = getWorldPointer(
                            stage,
                            stageScale,
                            stagePosition,
                          );
                          if (!world) return;

                          if (
                            laneToolEnabled &&
                            event.target === stage &&
                            canEdit
                          ) {
                            pushHistory();
                            const id = `lane-${Date.now()}`;
                            const nextLanes = [
                              ...lanes,
                              buildDockFigure(
                                id,
                                lanes.length,
                                snapCoordinate(world.x),
                                snapCoordinate(world.y),
                                selectedDockFigureType,
                              ),
                            ];
                            setLanes(nextLanes);
                            persistLayoutChanges(layoutNodes, nextLanes);
                            setSelectedLaneId(id);
                            setSelectedSlipIds([]);
                            setSelectedSlipId(null);
                            return;
                          }

                          if (boxSelectEnabled && event.target === stage) {
                            setSelectionRect({
                              startX: world.x,
                              startY: world.y,
                              x: world.x,
                              y: world.y,
                              width: 0,
                              height: 0,
                              active: true,
                            });
                            return;
                          }

                          if (event.target === stage) {
                            setSelectedSlipId(null);
                            setSelectedSlipIds([]);
                            setSelectedLaneId(null);
                          }
                        }}
                        onMouseMove={(event) => {
                          if (!selectionRect.active || !boxSelectEnabled)
                            return;
                          const stage = event.target.getStage();
                          const world = getWorldPointer(
                            stage,
                            stageScale,
                            stagePosition,
                          );
                          if (!world) return;
                          const x = Math.min(selectionRect.startX, world.x);
                          const y = Math.min(selectionRect.startY, world.y);
                          const width = Math.abs(
                            world.x - selectionRect.startX,
                          );
                          const height = Math.abs(
                            world.y - selectionRect.startY,
                          );
                          setSelectionRect((prev) => ({
                            ...prev,
                            x,
                            y,
                            width,
                            height,
                          }));
                        }}
                        onMouseUp={() => {
                          if (!selectionRect.active || !boxSelectEnabled)
                            return;
                          const selected = layoutNodes
                            .filter((node) => {
                              const cx = node.x + node.width / 2;
                              const cy = node.y + node.height / 2;
                              return (
                                cx >= selectionRect.x &&
                                cx <= selectionRect.x + selectionRect.width &&
                                cy >= selectionRect.y &&
                                cy <= selectionRect.y + selectionRect.height
                              );
                            })
                            .map((node) => node.slipId);
                          setSelectedSlipIds(selected);
                          if (selected.length === 1) {
                            const slip = slipsById.get(selected[0]);
                            if (slip) applySlipToForm(slip, "update");
                          } else {
                            setSelectedSlipId(null);
                          }
                          setSelectionRect({
                            startX: 0,
                            startY: 0,
                            x: 0,
                            y: 0,
                            width: 0,
                            height: 0,
                            active: false,
                          });
                        }}
                      >
                        <Layer>
                          {Array.from({ length: 100 }).map((_, index) => {
                            const x = (index + 1) * GRID_SPACING;
                            const y = (index + 1) * GRID_SPACING;
                            return (
                              <Group key={`grid-${index}`}>
                                <Rect
                                  x={x}
                                  y={0}
                                  width={1}
                                  height={2400}
                                  fill="#dbe2ea"
                                  opacity={0.35}
                                />
                                <Rect
                                  x={0}
                                  y={y}
                                  width={2400}
                                  height={1}
                                  fill="#dbe2ea"
                                  opacity={0.35}
                                />
                              </Group>
                            );
                          })}

                          {showOccupancyOverlay &&
                            layoutNodes.map((node) => {
                              const slip = slipsById.get(node.slipId);
                              if (!slip) return null;
                              return (
                                <Circle
                                  key={`occ-${node.slipId}`}
                                  x={node.x + node.width / 2}
                                  y={node.y + node.height / 2}
                                  radius={
                                    Math.max(node.width, node.height) * 0.6
                                  }
                                  fill={
                                    slip.is_reserved ? "#dc2626" : "#16a34a"
                                  }
                                  opacity={slip.is_reserved ? 0.22 : 0.09}
                                />
                              );
                            })}

                          {showRevenueOverlay &&
                            layoutNodes.map((node) => {
                              const slip = slipsById.get(node.slipId);
                              if (!slip) return null;
                              const intensity = clamp(
                                Number(slip.price_per_day || 0) / maxSlipPrice,
                                0,
                                1,
                              );
                              return (
                                <Rect
                                  key={`rev-${node.slipId}`}
                                  x={node.x - 2}
                                  y={node.y - 2}
                                  width={node.width + 4}
                                  height={node.height + 4}
                                  fill="#7c3aed"
                                  opacity={0.08 + intensity * 0.2}
                                  cornerRadius={10}
                                />
                              );
                            })}

                          {lanes.map((lane) => {
                            const active = selectedLaneId === lane.id;
                            return (
                              <Group
                                key={lane.id}
                                x={lane.x}
                                y={lane.y}
                                draggable={layoutEditable}
                                onClick={(e) => {
                                  e.cancelBubble = true;
                                  if (isLiveMode) return;
                                  setSelectedLaneId(lane.id);
                                  setSelectedSlipId(null);
                                  setSelectedSlipIds([]);
                                }}
                                onDragStart={() =>
                                  layoutEditable && pushHistory()
                                }
                                onDragEnd={(event) => {
                                  if (!layoutEditable) return;
                                  const nx = snapCoordinate(event.target.x());
                                  const ny = snapCoordinate(event.target.y());
                                  const nextLanes = lanes.map((item) =>
                                    item.id === lane.id
                                      ? { ...item, x: nx, y: ny }
                                      : item,
                                  );
                                  setLanes(nextLanes);
                                  persistLayoutChanges(layoutNodes, nextLanes);
                                }}
                              >
                                {lane.figureType === "circle" ? (
                                  <Circle
                                    x={lane.radius || lane.width / 2}
                                    y={lane.radius || lane.width / 2}
                                    radius={lane.radius || lane.width / 2}
                                    fill={lane.color}
                                    opacity={getLaneFillOpacity(lane)}
                                    stroke={active ? "#0f172a" : lane.color}
                                    strokeWidth={active ? 2.5 : 1.5}
                                  />
                                ) : lane.figureType === "pier" ? (
                                  <Line
                                    points={[
                                      0,
                                      lane.height / 2,
                                      lane.width,
                                      lane.height / 2,
                                    ]}
                                    stroke={active ? "#0f172a" : lane.color}
                                    strokeWidth={Math.max(8, lane.height)}
                                    lineCap="round"
                                    opacity={Math.max(
                                      0.7,
                                      getLaneFillOpacity(lane),
                                    )}
                                  />
                                ) : (
                                  <Rect
                                    width={lane.width}
                                    height={lane.height}
                                    fill={lane.color}
                                    opacity={getLaneFillOpacity(lane)}
                                    stroke={active ? "#0f172a" : lane.color}
                                    strokeWidth={active ? 2.5 : 1.5}
                                    cornerRadius={
                                      lane.id.includes("muelle") ||
                                      lane.id.includes("breakwater")
                                        ? 4
                                        : 10
                                    }
                                  />
                                )}
                                {lane.name ? (
                                  <Text
                                    text={lane.name}
                                    x={8}
                                    y={6}
                                    fill="#0f172a"
                                    fontStyle="bold"
                                    fontSize={13}
                                  />
                                ) : null}
                              </Group>
                            );
                          })}

                          {layoutNodes.map((node) => {
                            const slip = slipsById.get(node.slipId);
                            if (!slip) return null;
                            const ops = opsBySlipId.get(slip.id);
                            const active =
                              selectedSlipId === slip.id ||
                              selectedSlipIds.includes(slip.id);
                            const fillColor = isLiveMode
                              ? getLiveOpsFill(ops, slip)
                              : getSlipColor(slip);
                            const alertRing =
                              isLiveMode && ops
                                ? SLIP_ALERT_RING[ops.alertSeverity]
                                : null;
                            const hasMeter =
                              isLiveMode && (ops?.devices.length || 0) > 0;
                            const hasTasks =
                              isLiveMode && (ops?.openTaskCount || 0) > 0;
                            return (
                              <Group
                                key={`slip-node-${node.slipId}`}
                                x={node.x}
                                y={node.y}
                                rotation={node.rotation || 0}
                                draggable={layoutEditable}
                                onClick={(e) => {
                                  e.cancelBubble = true;
                                  setSelectedSlipId(slip.id);
                                  if (isLiveMode) {
                                    setOpsPanelOpen(true);
                                    return;
                                  }
                                  applySlipToForm(slip, "update");
                                }}
                                onTap={() => {
                                  setSelectedSlipId(slip.id);
                                  if (isLiveMode) {
                                    setOpsPanelOpen(true);
                                    return;
                                  }
                                  applySlipToForm(slip, "update");
                                }}
                                onDragStart={() =>
                                  layoutEditable && pushHistory()
                                }
                                onDragEnd={(event) => {
                                  if (!layoutEditable) return;
                                  const nx = snapCoordinate(event.target.x());
                                  const ny = snapCoordinate(event.target.y());
                                  const dx = nx - node.x;
                                  const dy = ny - node.y;
                                  const targetIds =
                                    selectedSlipIds.length > 1 &&
                                    selectedSlipIds.includes(node.slipId)
                                      ? selectedSlipIds
                                      : [node.slipId];

                                  const nextNodes = layoutNodes.map((item) => {
                                    if (!targetIds.includes(item.slipId))
                                      return item;
                                    return {
                                      ...item,
                                      x: snapCoordinate(item.x + dx),
                                      y: snapCoordinate(item.y + dy),
                                    };
                                  });
                                  setLayoutNodes(nextNodes);
                                  persistLayoutChanges(nextNodes, lanes);
                                }}
                              >
                                {alertRing ? (
                                  <Rect
                                    x={-3}
                                    y={-3}
                                    width={node.width + 6}
                                    height={node.height + 6}
                                    cornerRadius={999}
                                    stroke={alertRing}
                                    strokeWidth={3}
                                    listening={false}
                                  />
                                ) : null}
                                <Rect
                                  width={node.width}
                                  height={node.height}
                                  fill={active ? "#f8fafc" : "#ffffff"}
                                  cornerRadius={999}
                                  stroke={active ? "#0f172a" : "#cbd5e1"}
                                  strokeWidth={active ? 2.5 : 1.5}
                                  shadowColor="#0f172a"
                                  shadowOpacity={0.12}
                                  shadowBlur={6}
                                  shadowOffset={{ x: 0, y: 2 }}
                                />
                                <Circle
                                  x={node.height * 0.52}
                                  y={node.height * 0.5}
                                  radius={node.height * 0.34}
                                  fill={fillColor}
                                />
                                <Path
                                  data={SHIP_ICON_PATH}
                                  x={node.height * 0.27}
                                  y={node.height * 0.22}
                                  scaleX={node.height * 0.03}
                                  scaleY={node.height * 0.03}
                                  stroke="#ffffff"
                                  strokeWidth={1.6}
                                  lineCap="round"
                                  lineJoin="round"
                                />
                                <Text
                                  text={slip.slip_number}
                                  x={node.height * 1.0}
                                  y={node.height * 0.12}
                                  fill="#0f172a"
                                  fontStyle="bold"
                                  fontSize={
                                    slip.slip_number.length > 10 ? 10 : 12
                                  }
                                />
                                <Text
                                  text={
                                    isLiveMode
                                      ? ops?.booking?.guest?.fullName
                                        ? ops.booking.guest.fullName.slice(
                                            0,
                                            16,
                                          )
                                        : t(
                                            `admin.slips.occupancy.${ops?.occupancy || "available"}`,
                                          )
                                      : slip.length_meters != null
                                        ? `${formatFeetFromMeters(slip.length_meters, 0)} · $${slip.price_per_day.toFixed(0)}`
                                        : `$${slip.price_per_day.toFixed(0)}`
                                  }
                                  x={node.height * 1.0}
                                  y={node.height * 0.52}
                                  fill="#334155"
                                  fontSize={10.5}
                                />
                                {hasMeter ? (
                                  <Circle
                                    x={node.width - 10}
                                    y={10}
                                    radius={5}
                                    fill="#0284c7"
                                    stroke="#ffffff"
                                    strokeWidth={1}
                                  />
                                ) : null}
                                {hasTasks ? (
                                  <Circle
                                    x={node.width - (hasMeter ? 22 : 10)}
                                    y={10}
                                    radius={5}
                                    fill="#0f172a"
                                    stroke="#ffffff"
                                    strokeWidth={1}
                                  />
                                ) : null}
                              </Group>
                            );
                          })}

                          {selectionRect.active && (
                            <Rect
                              x={selectionRect.x}
                              y={selectionRect.y}
                              width={selectionRect.width}
                              height={selectionRect.height}
                              stroke="#0284c7"
                              strokeWidth={1.5}
                              dash={[6, 4]}
                              fill="#0ea5e9"
                              opacity={0.12}
                            />
                          )}
                        </Layer>
                      </Stage>
                    )}
                  </div>
                )}
              </AdminSectionCard>

              {(finderOpen ||
                selectedSlipIds.length > 1 ||
                Boolean(selectedLane)) && (
                <div className="space-y-4 xl:col-span-4">
                  {finderOpen ? (
                    <AdminSectionCard
                      title={t("admin.slips.slipFinder")}
                      icon={Search}
                      toolbar={
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="h-8 px-2"
                          onClick={() => setFinderOpen(false)}
                          aria-label={t("admin.slips.collapseFinder")}
                        >
                          <ChevronDown className="h-4 w-4 rotate-180" />
                        </Button>
                      }
                    >
                      <div className="space-y-3">
                        <div className="relative">
                          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-3" />
                          <Input
                            value={slipSearch}
                            onChange={(event) =>
                              setSlipSearch(event.target.value)
                            }
                            placeholder={t("admin.slips.searchSlipPlaceholder")}
                            className="pl-9"
                          />
                        </div>
                        <div className="max-h-[min(60vh,420px)] overflow-auto border border-border rounded-xl">
                          {filteredSlips.length === 0 ? (
                            <p className="text-sm text-muted-foreground p-4">
                              {t("admin.slips.noSlipsFound")}
                            </p>
                          ) : (
                            slipsGroupedByDock.map((group) => (
                              <div key={`finder-dock-${group.dockName}`}>
                                <div className="sticky top-0 z-[1] flex items-center justify-between gap-2 border-b border-border bg-muted/80 px-3 py-1.5 backdrop-blur-sm">
                                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                    {group.dockName}
                                  </p>
                                  <span className="text-[11px] tabular-nums text-muted-foreground">
                                    {group.slips.length}
                                  </span>
                                </div>
                                {group.slips.map((slip) => (
                                  <button
                                    type="button"
                                    key={`finder-slip-${slip.id}`}
                                    className="w-full text-left p-3 border-b last:border-b-0 hover:bg-muted/50 transition-colors"
                                    onClick={() =>
                                      applySlipToForm(slip, "update")
                                    }
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <p className="font-semibold text-foreground flex items-center gap-1.5">
                                        <Ship className="w-3.5 h-3.5 text-primary" />
                                        {t("admin.slips.slipLabel", {
                                          number: slip.slip_number,
                                        })}
                                      </p>
                                      <Badge
                                        className={
                                          getSlipAvailability(slip) ===
                                          "available"
                                            ? "bg-accent/10 text-accent border-accent/30"
                                            : getSlipAvailability(slip) ===
                                                "reserved"
                                              ? "bg-secondary text-secondary-foreground border-border"
                                              : "bg-muted text-muted-foreground border-border"
                                        }
                                      >
                                        {getSlipStatus(slip, t)}
                                      </Badge>
                                    </div>
                                    <p className="text-xs text-muted-foreground mt-1">
                                      {t("admin.slips.slipIdLabel", {
                                        id: slip.id,
                                      })}{" "}
                                      · {formatDimension(slip.length_meters)} ×{" "}
                                      {formatDimension(slip.width_meters)}
                                    </p>
                                  </button>
                                ))}
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </AdminSectionCard>
                  ) : null}

                  {selectedSlipIds.length > 1 && (
                    <AdminSectionCard
                      title={t("admin.slips.bulkActionsTitle", {
                        count: selectedSlipIds.length,
                      })}
                      icon={SquareDashedMousePointer}
                    >
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            applyBulkPatch({
                              is_available: true,
                              is_reserved: false,
                            })
                          }
                          disabled={!canEdit}
                        >
                          {t("admin.slips.bulk.setAvailable")}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => applyBulkPatch({ is_reserved: true })}
                          disabled={!canEdit}
                        >
                          {t("admin.slips.bulk.setReserved")}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => applyBulkPatch({ has_power: true })}
                          disabled={!canEdit}
                        >
                          {t("admin.slips.bulk.powerOn")}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => applyBulkPatch({ has_water: true })}
                          disabled={!canEdit}
                        >
                          {t("admin.slips.bulk.waterOn")}
                        </Button>
                      </div>
                    </AdminSectionCard>
                  )}

                  {selectedLane && (
                    <AdminSectionCard
                      title={t("admin.slips.laneEditor")}
                      icon={Ship}
                    >
                      <div className="space-y-2">
                        <Input
                          value={selectedLane.name}
                          onChange={(event) => {
                            if (!canEdit) return;
                            const nextLanes = lanes.map((lane) =>
                              lane.id === selectedLane.id
                                ? { ...lane, name: event.target.value }
                                : lane,
                            );
                            setLanes(nextLanes);
                          }}
                          onBlur={() =>
                            persistLayoutChanges(layoutNodes, lanes)
                          }
                          placeholder={t("admin.slips.laneName")}
                          disabled={!canEdit}
                        />
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-muted-foreground">
                            {t("admin.slips.color")}
                          </span>
                          <input
                            type="color"
                            value={selectedLane.color}
                            disabled={!canEdit}
                            onChange={(event) => {
                              if (!canEdit) return;
                              const nextLanes = lanes.map((lane) =>
                                lane.id === selectedLane.id
                                  ? { ...lane, color: event.target.value }
                                  : lane,
                              );
                              setLanes(nextLanes);
                              persistLayoutChanges(layoutNodes, nextLanes);
                            }}
                          />
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={attachSelectedSlipsToDock}
                          disabled={!canEdit || selectedSlipIds.length === 0}
                        >
                          {t("admin.slips.attachSelectedSlips", {
                            count: selectedSlipIds.length || 0,
                          })}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-destructive border-destructive/30 hover:bg-destructive/5"
                          onClick={() => {
                            if (!canEdit) return;
                            pushHistory();
                            setLanes((prev) =>
                              prev.filter(
                                (lane) => lane.id !== selectedLane.id,
                              ),
                            );
                            persistLayoutChanges(
                              layoutNodes,
                              lanes.filter(
                                (lane) => lane.id !== selectedLane.id,
                              ),
                            );
                            setSelectedLaneId(null);
                          }}
                          disabled={!canEdit}
                        >
                          {t("admin.slips.deleteLane")}
                        </Button>
                      </div>
                    </AdminSectionCard>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </div>
      <AdminSidePanel
        open={editorPanelOpen}
        onOpenChange={setEditorPanelOpen}
        title={t("admin.slips.slipEditor")}
        description={
          slipsFormik.values.action === "create"
            ? t("admin.slips.editorPanel.createDescription")
            : slipsFormik.values.action === "delete"
              ? t("admin.slips.editorPanel.deleteDescription")
              : t("admin.slips.editorPanel.editDescription", {
                  number:
                    slipsFormik.values.slip_number ||
                    selectedSlip?.slip_number ||
                    "",
                })
        }
        width="wide"
        footer={
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  resetToCreate();
                }}
                disabled={!canEdit}
              >
                {t("admin.slips.newSlip")}
              </Button>
              {selectedSlip ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="text-destructive border-destructive/30 hover:bg-destructive/5"
                  onClick={() => applySlipToForm(selectedSlip, "delete")}
                  disabled={!canEdit}
                >
                  {t("admin.slips.deleteMode")}
                </Button>
              ) : null}
            </div>
            <Button
              type="button"
              disabled={saving || !canEdit}
              onClick={() => void slipsFormik.submitForm()}
            >
              {slipsFormik.values.action === "delete"
                ? t("admin.slips.slipForm.delete")
                : slipsFormik.values.action === "update"
                  ? t("admin.slips.slipForm.update")
                  : t("admin.slips.slipForm.create")}
            </Button>
          </div>
        }
      >
        <form onSubmit={slipsFormik.handleSubmit} className="space-y-3">
          <select
            name="action"
            className="w-full h-10 px-3 rounded-md border border-input"
            value={slipsFormik.values.action}
            onChange={slipsFormik.handleChange}
            disabled={!canEdit}
          >
            <option value="create">{t("common.create")}</option>
            <option value="update">{t("common.update")}</option>
            <option value="delete">{t("common.delete")}</option>
          </select>

          {slipsFormik.values.action !== "create" && (
            <Input
              name="slipId"
              placeholder={t("admin.slips.placeholders.slipId")}
              value={slipsFormik.values.slipId}
              onChange={slipsFormik.handleChange}
              disabled={!canEdit}
            />
          )}

          {slipsFormik.values.action !== "delete" && (
            <>
              <AdminPanelSection
                title={t("admin.slips.editorSections.identity")}
                description={t("admin.slips.editorSections.identityHint")}
                icon={<Tag className="h-4 w-4" />}
                className="border-border/70 bg-muted/20 p-3 shadow-none sm:p-3.5"
              >
                <div className="grid grid-cols-1 gap-2">
                  <Input
                    name="slip_number"
                    placeholder={t("admin.slips.placeholders.slipNumber")}
                    value={slipsFormik.values.slip_number}
                    onChange={slipsFormik.handleChange}
                    disabled={!canEdit}
                  />
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <Select
                      value={slipsFormik.values.dock_id}
                      onValueChange={(value) =>
                        slipsFormik.setFieldValue("dock_id", value)
                      }
                      disabled={!canEdit}
                    >
                      <SelectTrigger>
                        <SelectValue
                          placeholder={t("admin.slips.docks.label")}
                        />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">
                          {t("admin.slips.docks.unassigned")}
                        </SelectItem>
                        {(selectedMarina?.docks || []).map((dock) => (
                          <SelectItem key={dock.id} value={String(dock.id)}>
                            {dock.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select
                      value={slipsFormik.values.berth_type}
                      onValueChange={(value) =>
                        slipsFormik.setFieldValue("berth_type", value)
                      }
                      disabled={!canEdit}
                    >
                      <SelectTrigger>
                        <SelectValue
                          placeholder={t("admin.slips.berthTypes.label")}
                        />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="fixed">
                          {t("admin.slips.berthTypes.fixed")}
                        </SelectItem>
                        <SelectItem value="floating">
                          {t("admin.slips.berthTypes.floating")}
                        </SelectItem>
                        <SelectItem value="mooring">
                          {t("admin.slips.berthTypes.mooring")}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </AdminPanelSection>

              <AdminPanelSection
                title={t("admin.slips.editorSections.dimensions")}
                description={t("admin.slips.editorSections.dimensionsHint")}
                icon={<Ruler className="h-4 w-4" />}
                className="border-border/70 bg-muted/20 p-3 shadow-none sm:p-3.5"
              >
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <Input
                    name="length_ft"
                    type="number"
                    min="1"
                    step="0.1"
                    placeholder={t("admin.slips.placeholders.lengthFt")}
                    value={slipsFormik.values.length_ft}
                    onChange={slipsFormik.handleChange}
                    disabled={!canEdit}
                  />
                  <Input
                    name="width_ft"
                    type="number"
                    min="1"
                    step="0.1"
                    placeholder={t("admin.slips.placeholders.widthFt")}
                    value={slipsFormik.values.width_ft}
                    onChange={slipsFormik.handleChange}
                    disabled={!canEdit}
                  />
                  <Input
                    name="depth_ft"
                    type="number"
                    min="0"
                    step="0.1"
                    placeholder={t("admin.slips.placeholders.depthFt")}
                    value={slipsFormik.values.depth_ft}
                    onChange={slipsFormik.handleChange}
                    disabled={!canEdit}
                  />
                </div>
              </AdminPanelSection>

              <AdminPanelSection
                title={t("admin.slips.editorSections.utilities")}
                description={t("admin.slips.editorSections.utilitiesHint")}
                icon={<Zap className="h-4 w-4" />}
                className="border-border/70 bg-muted/20 p-3 shadow-none sm:p-3.5"
              >
                <div className="space-y-2">
                  <Input
                    name="power_capacity_amps"
                    type="number"
                    min="0"
                    step="1"
                    placeholder={t("admin.slips.placeholders.powerCapacity")}
                    value={slipsFormik.values.power_capacity_amps}
                    onChange={slipsFormik.handleChange}
                    disabled={!canEdit}
                  />
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    {(
                      [
                        ["has_power", t("admin.slips.slipFlags.has_power")],
                        ["has_water", t("admin.slips.slipFlags.has_water")],
                      ] as const
                    ).map(([field, label]) => (
                      <label key={field} className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          name={field}
                          checked={slipsFormik.values[field]}
                          onChange={slipsFormik.handleChange}
                          disabled={!canEdit}
                        />
                        {field === "has_water" ? (
                          <span className="inline-flex items-center gap-1.5">
                            <Droplets className="h-3.5 w-3.5 text-primary" />
                            {label}
                          </span>
                        ) : (
                          label
                        )}
                      </label>
                    ))}
                  </div>
                </div>
              </AdminPanelSection>

              <AdminPanelSection
                title={t("admin.slips.editorSections.pricing")}
                description={t("admin.slips.editorSections.pricingHint")}
                icon={<Wallet className="h-4 w-4" />}
                className="border-border/70 bg-muted/20 p-3 shadow-none sm:p-3.5"
              >
                <Input
                  name="price_per_day"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder={t("admin.slips.placeholders.pricePerDay")}
                  value={slipsFormik.values.price_per_day}
                  onChange={slipsFormik.handleChange}
                  disabled={!canEdit}
                />
              </AdminPanelSection>

              <AdminPanelSection
                title={t("admin.slips.editorSections.status")}
                description={t("admin.slips.editorSections.statusHint")}
                icon={<Radio className="h-4 w-4" />}
                className="border-border/70 bg-muted/20 p-3 shadow-none sm:p-3.5"
              >
                <div className="grid grid-cols-2 gap-2 text-sm">
                  {(
                    [
                      ["is_available", t("admin.slips.slipFlags.is_available")],
                      ["is_reserved", t("admin.slips.slipFlags.is_reserved")],
                    ] as const
                  ).map(([field, label]) => (
                    <label key={field} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        name={field}
                        checked={slipsFormik.values[field]}
                        onChange={slipsFormik.handleChange}
                        disabled={!canEdit}
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </AdminPanelSection>

              <AdminPanelSection
                title={t("admin.slips.editorSections.notes")}
                icon={<FileText className="h-4 w-4" />}
                className="border-border/70 bg-muted/20 p-3 shadow-none sm:p-3.5"
              >
                <Textarea
                  name="notes"
                  placeholder={t("admin.slips.placeholders.slipNotes")}
                  value={slipsFormik.values.notes}
                  onChange={slipsFormik.handleChange}
                  disabled={!canEdit}
                />
              </AdminPanelSection>
            </>
          )}
        </form>
      </AdminSidePanel>
      <AddBerthDialog
        open={addBerthOpen}
        docks={selectedMarina?.docks || []}
        saving={saving}
        onOpenChange={setAddBerthOpen}
        onCreateDock={handleCreateDock}
        onSubmit={handleAddBerth}
      />
      <SlipStudioOpsPanel
        open={opsPanelOpen && isLiveMode}
        onOpenChange={setOpsPanelOpen}
        slip={selectedOps}
        marinaId={selectedMarinaId}
        date={opsDate}
      />
      <SlipBoatMoveDialog
        details={boatMove?.details ?? null}
        submitting={boatMoveSubmitting}
        onConfirm={() => void confirmBoatMove()}
        onCancel={() => setBoatMove(null)}
      />
    </AdminLayout>
  );
};

export default AdminSlips;
