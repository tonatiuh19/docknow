export type MuelleLayoutNode = {
  slipId: number;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
};

export type MuelleLayoutLane = {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  figureType: "rect" | "pier" | "circle";
  radius?: number;
};

export const MUELLE_COLORS: Record<number, string> = {
  1: "#1d4ed8",
  2: "#0f766e",
  3: "#0369a1",
  0: "#475569",
};

export function parseMuelleGroup(slipNumber: string): number {
  const value = String(slipNumber || "").trim();
  const named = value.match(/^muelle\s*([123])\b/i);
  if (named) return Number(named[1]);
  const compact = value.match(/^m([123])[-_\s]/i);
  if (compact) return Number(compact[1]);
  const letter = value.match(/^([abc])(?=\d)/i);
  if (!letter) return 0;
  const map: Record<string, number> = { a: 1, b: 2, c: 3 };
  return map[letter[1].toLowerCase()] || 0;
}

export function muelleGroupLabel(group: number): string {
  if (group === 1 || group === 2 || group === 3) return `Muelle ${group}`;
  return "Other slips";
}

export function slipPuestoSortKey(slipNumber: string): number {
  const value = String(slipNumber || "").trim();
  const muelle = value.match(/^muelle\s*[123]\D+(\d+)/i);
  if (muelle) return Number(muelle[1]);
  const compact = value.match(/^m[123]\D+(\d+)/i);
  if (compact) return Number(compact[1]);
  const letter = value.match(/^[abc](\d+)/i);
  if (letter) return Number(letter[1]);
  const trailing = value.match(/(\d+)\s*$/);
  return trailing ? Number(trailing[1]) : 0;
}

export function compareSlipNumbers(a: string, b: string): number {
  const groupDiff = parseMuelleGroup(a) - parseMuelleGroup(b);
  if (groupDiff !== 0) return groupDiff;
  const puestoDiff = slipPuestoSortKey(a) - slipPuestoSortKey(b);
  if (puestoDiff !== 0) return puestoDiff;
  return a.localeCompare(b);
}

export function buildMuellesLayout(
  slips: Array<{ id: number; slip_number: string }>,
  now = Date.now(),
): { nodes: MuelleLayoutNode[]; lanes: MuelleLayoutLane[] } {
  const SLIP_W = 118;
  const SLIP_H = 44;
  const GAP_Y = 10;
  const PIER_W = 22;
  const PAD = 22;
  const TITLE = 28;
  const COL_GAP = 64;
  const ORIGIN_X = 32;
  const ORIGIN_Y = 28;

  const grouped = new Map<number, Array<{ id: number; slip_number: string }>>();
  const ordered = [...slips].sort((a, b) =>
    compareSlipNumbers(a.slip_number, b.slip_number),
  );
  for (const slip of ordered) {
    const group = parseMuelleGroup(slip.slip_number);
    const list = grouped.get(group) || [];
    list.push(slip);
    grouped.set(group, list);
  }

  const groupKeys = [...grouped.keys()].sort((a, b) => {
    if (a === 0) return 1;
    if (b === 0) return -1;
    return a - b;
  });

  const nodes: MuelleLayoutNode[] = [];
  const lanes: MuelleLayoutLane[] = [];
  let cursorX = ORIGIN_X;

  for (const group of groupKeys) {
    const groupSlips = grouped.get(group) || [];
    if (groupSlips.length === 0) continue;
    const rows = Math.max(1, Math.ceil(groupSlips.length / 2));
    const innerW = SLIP_W * 2 + PIER_W + 16;
    const basinW = PAD * 2 + innerW;
    const basinH = TITLE + PAD + rows * (SLIP_H + GAP_Y) + PAD;
    const color = MUELLE_COLORS[group] || MUELLE_COLORS[0];

    lanes.push({
      id: `muelle-basin-${group}-${now}`,
      name: muelleGroupLabel(group),
      x: cursorX,
      y: ORIGIN_Y,
      width: basinW,
      height: basinH,
      color,
      figureType: "rect",
    });
    lanes.push({
      id: `muelle-pier-${group}-${now}`,
      name: "",
      x: cursorX + PAD + SLIP_W + 8,
      y: ORIGIN_Y + TITLE + 8,
      width: PIER_W,
      height: basinH - TITLE - PAD,
      color,
      figureType: "pier",
    });

    groupSlips.forEach((slip, index) => {
      const left = index % 2 === 0;
      const row = Math.floor(index / 2);
      nodes.push({
        slipId: slip.id,
        x: left
          ? cursorX + PAD
          : cursorX + PAD + SLIP_W + PIER_W + 16,
        y: ORIGIN_Y + TITLE + 12 + row * (SLIP_H + GAP_Y),
        width: SLIP_W,
        height: SLIP_H,
        rotation: 0,
      });
    });

    cursorX += basinW + COL_GAP;
  }

  return { nodes, lanes };
}

/**
 * Ensenada (Hotel Coral) Slip Studio layout: U-shaped harbor with a shoreline
 * promenade for Muelle 1 and two opposing finger piers for Muelles 2–3.
 * Visually distinct from El Cid’s three side-by-side vertical basins.
 */
export function buildEnsenadaFingerLayout(
  slips: Array<{ id: number; slip_number: string }>,
  now = Date.now(),
): { nodes: MuelleLayoutNode[]; lanes: MuelleLayoutLane[] } {
  const SHORE_SLIP_W = 48;
  const SHORE_SLIP_H = 100;
  const FINGER_SLIP_W = 110;
  const FINGER_SLIP_H = 42;
  const GAP = 10;
  const PIER = 24;
  const PAD = 20;
  const ORIGIN_X = 40;
  const ORIGIN_Y = 36;
  const CHANNEL_W = 200;
  const TITLE_BAND = 28;

  const grouped = new Map<number, Array<{ id: number; slip_number: string }>>();
  const ordered = [...slips].sort((a, b) =>
    compareSlipNumbers(a.slip_number, b.slip_number),
  );
  for (const slip of ordered) {
    const group = parseMuelleGroup(slip.slip_number);
    const list = grouped.get(group) || [];
    list.push(slip);
    grouped.set(group, list);
  }

  const m1 = grouped.get(1) || [];
  const m2 = grouped.get(2) || [];
  const m3 = grouped.get(3) || [];
  const other = grouped.get(0) || [];

  const shoreCols = Math.max(6, Math.ceil(Math.sqrt(Math.max(m1.length, 1) * 1.6)));
  const shoreRows = Math.max(1, Math.ceil(m1.length / shoreCols));
  const fingerRows2 = Math.max(1, Math.ceil(m2.length / 2));
  const fingerRows3 = Math.max(1, Math.ceil(m3.length / 2));
  const fingerH =
    Math.max(fingerRows2, fingerRows3) * (FINGER_SLIP_H + GAP) + PAD * 2;

  const shoreInnerW = shoreCols * (SHORE_SLIP_W + GAP) - GAP;
  const westFingerInnerW = FINGER_SLIP_W * 2 + PIER + 16;
  const eastFingerInnerW = FINGER_SLIP_W * 2 + PIER + 16;
  const harborW = Math.max(
    780,
    PAD * 2 + westFingerInnerW + CHANNEL_W + eastFingerInnerW + PAD * 2,
    PAD * 2 + shoreInnerW,
  );
  const shoreBandH = TITLE_BAND + PAD + shoreRows * (SHORE_SLIP_H + GAP) + PAD;
  const harborH = shoreBandH + fingerH + PAD * 2;

  const nodes: MuelleLayoutNode[] = [];
  const lanes: MuelleLayoutLane[] = [];

  lanes.push({
    id: `ensenada-harbor-${now}`,
    name: "",
    x: ORIGIN_X,
    y: ORIGIN_Y,
    width: harborW,
    height: harborH,
    color: "#0c4a6e",
    figureType: "rect",
  });

  lanes.push({
    id: `ensenada-shore-${now}`,
    name: muelleGroupLabel(1),
    x: ORIGIN_X + PAD,
    y: ORIGIN_Y + PAD,
    width: harborW - PAD * 2,
    height: PIER,
    color: MUELLE_COLORS[1],
    figureType: "pier",
  });

  const shoreStartX =
    ORIGIN_X + (harborW - (shoreCols * (SHORE_SLIP_W + GAP) - GAP)) / 2;
  const shoreStartY = ORIGIN_Y + PAD + PIER + 12;
  m1.forEach((slip, index) => {
    const col = index % shoreCols;
    const row = Math.floor(index / shoreCols);
    nodes.push({
      slipId: slip.id,
      x: shoreStartX + col * (SHORE_SLIP_W + GAP),
      y: shoreStartY + row * (SHORE_SLIP_H + GAP),
      width: SHORE_SLIP_W,
      height: SHORE_SLIP_H,
      rotation: 0,
    });
  });

  const fingerTop = ORIGIN_Y + shoreBandH;
  const westX = ORIGIN_X + PAD * 2;
  lanes.push({
    id: `ensenada-finger-2-${now}`,
    name: muelleGroupLabel(2),
    x: westX + FINGER_SLIP_W + 8,
    y: fingerTop,
    width: PIER,
    height: fingerH - PAD,
    color: MUELLE_COLORS[2],
    figureType: "pier",
  });
  m2.forEach((slip, index) => {
    const left = index % 2 === 0;
    const row = Math.floor(index / 2);
    nodes.push({
      slipId: slip.id,
      x: left ? westX : westX + FINGER_SLIP_W + PIER + 16,
      y: fingerTop + PAD / 2 + row * (FINGER_SLIP_H + GAP),
      width: FINGER_SLIP_W,
      height: FINGER_SLIP_H,
      rotation: 0,
    });
  });

  const eastBlockX = ORIGIN_X + harborW - PAD * 2 - westFingerInnerW;
  lanes.push({
    id: `ensenada-finger-3-${now}`,
    name: muelleGroupLabel(3),
    x: eastBlockX + FINGER_SLIP_W + 8,
    y: fingerTop,
    width: PIER,
    height: fingerH - PAD,
    color: MUELLE_COLORS[3],
    figureType: "pier",
  });
  m3.forEach((slip, index) => {
    const left = index % 2 === 0;
    const row = Math.floor(index / 2);
    nodes.push({
      slipId: slip.id,
      x: left ? eastBlockX : eastBlockX + FINGER_SLIP_W + PIER + 16,
      y: fingerTop + PAD / 2 + row * (FINGER_SLIP_H + GAP),
      width: FINGER_SLIP_W,
      height: FINGER_SLIP_H,
      rotation: 0,
    });
  });

  other.forEach((slip, index) => {
    nodes.push({
      slipId: slip.id,
      x: ORIGIN_X + harborW / 2 - 40 + (index % 3) * 88,
      y: fingerTop + fingerH / 2 + Math.floor(index / 3) * 56,
      width: 74,
      height: 42,
      rotation: 0,
    });
  });

  return { nodes, lanes };
}

/**
 * Mazatlán (El Cid) Slip Studio layout — schematic harbor chart of the real
 * aerial basin (not a photo, not a spreadsheet of equal columns):
 *
 *   [Resort + pool on NW land]
 *   West pier (Muelle 2) — both sides, by the pool
 *   Center pier (Muelle 1) — EAST-ONLY large yacht / catamaran fingers
 *   NE pier (Muelle 3) — shorter double pier
 *   SE diagonal pier (Muelle 3 south)
 *   Breakwater along east + south
 */
export function buildMazatlanBasinLayout(
  slips: Array<{ id: number; slip_number: string }>,
  now = Date.now(),
): { nodes: MuelleLayoutNode[]; lanes: MuelleLayoutLane[] } {
  const BERTH_H = 30;
  const GAP = 10;
  const SPINE = 28;
  const ORIGIN_X = 40;
  const ORIGIN_Y = 36;
  const CHANNEL = 110;
  const LAND_TOP = 88;
  const LAND_WEST = 100;

  const grouped = new Map<number, Array<{ id: number; slip_number: string }>>();
  const ordered = [...slips].sort((a, b) =>
    compareSlipNumbers(a.slip_number, b.slip_number),
  );
  for (const slip of ordered) {
    const group = parseMuelleGroup(slip.slip_number);
    const list = grouped.get(group) || [];
    list.push(slip);
    grouped.set(group, list);
  }

  const m1 = grouped.get(1) || [];
  const m2 = grouped.get(2) || [];
  const m3 = grouped.get(3) || [];
  const other = grouped.get(0) || [];

  const m3NeCount = Math.min(m3.length, Math.max(8, Math.ceil(m3.length * 0.6)));
  const m3Ne = m3.slice(0, m3NeCount);
  const m3Se = m3.slice(m3NeCount);

  const westLeftW = 78;
  const westRightW = 92;
  const centerFingerW = 140;
  const eastFingerW = 86;

  const westRows = Math.max(1, Math.ceil(m2.length / 2));
  const centerRows = Math.max(1, m1.length);
  const eastRows = Math.max(1, Math.ceil(m3Ne.length / 2));
  const mainRows = Math.max(westRows, centerRows, eastRows);
  const pierH = mainRows * (BERTH_H + GAP) + 24;

  const westBlockW = westLeftW + SPINE + westRightW + 16;
  const centerBlockW = SPINE + centerFingerW + 12;
  const eastBlockW = eastFingerW + SPINE + eastFingerW + 16;
  const seReserve = 260;
  const breakwater = 36;

  const harborW =
    LAND_WEST +
    westBlockW +
    CHANNEL +
    centerBlockW +
    CHANNEL +
    eastBlockW +
    48 +
    breakwater;
  const harborH = LAND_TOP + pierH + seReserve + 48;

  const nodes: MuelleLayoutNode[] = [];
  const lanes: MuelleLayoutLane[] = [];

  lanes.push({
    id: `mazatlan-basin-${now}`,
    name: "Basin",
    x: ORIGIN_X,
    y: ORIGIN_Y,
    width: harborW,
    height: harborH,
    color: "#0284c7",
    figureType: "rect",
  });

  lanes.push({
    id: `mazatlan-land-top-${now}`,
    name: "Resort / clubhouse",
    x: ORIGIN_X,
    y: ORIGIN_Y,
    width: harborW - breakwater,
    height: LAND_TOP - 8,
    color: "#d6d3d1",
    figureType: "rect",
  });
  lanes.push({
    id: `mazatlan-land-west-${now}`,
    name: "Pool deck",
    x: ORIGIN_X,
    y: ORIGIN_Y + LAND_TOP - 8,
    width: LAND_WEST,
    height: Math.min(pierH * 0.55, 280),
    color: "#e7e5e4",
    figureType: "rect",
  });
  lanes.push({
    id: `mazatlan-pool-${now}`,
    name: "Pool",
    x: ORIGIN_X + 18,
    y: ORIGIN_Y + LAND_TOP + 12,
    width: 64,
    height: 64,
    color: "#38bdf8",
    figureType: "circle",
    radius: 32,
  });

  lanes.push({
    id: `mazatlan-breakwater-e-${now}`,
    name: "Breakwater",
    x: ORIGIN_X + harborW - breakwater,
    y: ORIGIN_Y + 8,
    width: breakwater,
    height: harborH - 16,
    color: "#78716c",
    figureType: "rect",
  });
  lanes.push({
    id: `mazatlan-breakwater-s-${now}`,
    name: "South wall",
    x: ORIGIN_X + 8,
    y: ORIGIN_Y + harborH - 28,
    width: harborW - breakwater - 16,
    height: 22,
    color: "#78716c",
    figureType: "pier",
  });

  lanes.push({
    id: `mazatlan-promenade-${now}`,
    name: "Promenade",
    x: ORIGIN_X + LAND_WEST,
    y: ORIGIN_Y + LAND_TOP - 18,
    width: harborW - LAND_WEST - breakwater - 12,
    height: 14,
    color: "#a8a29e",
    figureType: "pier",
  });

  const docksTop = ORIGIN_Y + LAND_TOP + 6;
  const westSpineX = ORIGIN_X + LAND_WEST + westLeftW + 8;
  const centerSpineX = westSpineX + westRightW + CHANNEL + 8;
  const eastSpineX =
    centerSpineX + SPINE + centerFingerW + CHANNEL + eastFingerW + 8;

  const pushBerth = (
    slip: { id: number; slip_number: string },
    x: number,
    y: number,
    width: number,
    rotation = 0,
  ) => {
    nodes.push({
      slipId: slip.id,
      x,
      y,
      width,
      height: BERTH_H,
      rotation,
    });
  };

  lanes.push({
    id: `mazatlan-muelle-2-${now}`,
    name: "Muelle 2",
    x: westSpineX,
    y: docksTop,
    width: SPINE,
    height: westRows * (BERTH_H + GAP) + 16,
    color: MUELLE_COLORS[2],
    figureType: "rect",
  });
  m2.forEach((slip, index) => {
    const left = index % 2 === 0;
    const row = Math.floor(index / 2);
    const y = docksTop + 8 + row * (BERTH_H + GAP);
    if (left) {
      pushBerth(slip, westSpineX - westLeftW - 6, y, westLeftW);
    } else {
      pushBerth(slip, westSpineX + SPINE + 6, y, westRightW);
    }
  });

  lanes.push({
    id: `mazatlan-fuel-${now}`,
    name: "Fuel / service",
    x: westSpineX - 10,
    y: docksTop + westRows * (BERTH_H + GAP) + 20,
    width: 56,
    height: 40,
    color: "#c2410c",
    figureType: "rect",
  });

  lanes.push({
    id: `mazatlan-muelle-1-${now}`,
    name: "Muelle 1",
    x: centerSpineX,
    y: docksTop,
    width: SPINE,
    height: centerRows * (BERTH_H + GAP) + 16,
    color: MUELLE_COLORS[1],
    figureType: "rect",
  });
  const m1Sorted = [...m1].sort((a, b) => {
    const aMega = /20-22/i.test(a.slip_number) ? 1 : 0;
    const bMega = /20-22/i.test(b.slip_number) ? 1 : 0;
    if (aMega !== bMega) return bMega - aMega;
    return compareSlipNumbers(a.slip_number, b.slip_number);
  });
  m1Sorted.forEach((slip, index) => {
    const isMega = /20-22/i.test(slip.slip_number);
    const w = isMega ? centerFingerW * 1.2 : centerFingerW;
    pushBerth(
      slip,
      centerSpineX + SPINE + 6,
      docksTop + 8 + index * (BERTH_H + GAP),
      w,
    );
  });

  const eastPierH = eastRows * (BERTH_H + GAP) + 16;
  lanes.push({
    id: `mazatlan-muelle-3-ne-${now}`,
    name: "Muelle 3",
    x: eastSpineX,
    y: docksTop,
    width: SPINE,
    height: eastPierH,
    color: MUELLE_COLORS[3],
    figureType: "rect",
  });
  m3Ne.forEach((slip, index) => {
    const left = index % 2 === 0;
    const row = Math.floor(index / 2);
    const y = docksTop + 8 + row * (BERTH_H + GAP);
    if (left) {
      pushBerth(slip, eastSpineX - eastFingerW - 6, y, eastFingerW);
    } else {
      pushBerth(slip, eastSpineX + SPINE + 6, y, eastFingerW);
    }
  });

  const seX = eastSpineX - 20;
  const seY = docksTop + eastPierH + 70;
  const diagAngle = -42;
  const diagLen = Math.max(160, m3Se.length * 36);
  lanes.push({
    id: `mazatlan-muelle-3-se-${now}`,
    name: "Muelle 3 · South",
    x: seX,
    y: seY,
    width: diagLen,
    height: 20,
    color: MUELLE_COLORS[3],
    figureType: "pier",
  });
  lanes.push({
    id: `mazatlan-muelle-3-se-spine-${now}`,
    name: "South pier",
    x: seX + 10,
    y: seY + 8,
    width: 18,
    height: Math.max(120, m3Se.length * 28),
    color: MUELLE_COLORS[3],
    figureType: "rect",
  });

  m3Se.forEach((slip, index) => {
    const side = index % 2 === 0 ? 1 : -1;
    const along = Math.floor(index / 2);
    const t = 28 + along * (BERTH_H + GAP + 8);
    const rad = (diagAngle * Math.PI) / 180;
    const cx = seX + 30 + Math.cos(rad) * t;
    const cy = seY + 24 + Math.sin(rad) * t;
    const nx = -Math.sin(rad) * side * (eastFingerW * 0.55 + 14);
    const ny = Math.cos(rad) * side * (eastFingerW * 0.55 + 14);
    pushBerth(
      slip,
      cx + nx - eastFingerW / 2,
      cy + ny - BERTH_H / 2,
      eastFingerW,
      diagAngle,
    );
  });

  other.forEach((slip, index) => {
    pushBerth(
      slip,
      ORIGIN_X + harborW / 2 - 40 + (index % 3) * 74,
      ORIGIN_Y + harborH - 80 + Math.floor(index / 3) * 40,
      68,
    );
  });

  return { nodes, lanes };
}

export function prefersEnsenadaSlipLayout(marina: {
  name?: string | null;
  city?: string | null;
  slug?: string | null;
}): boolean {
  const slug = String(marina.slug || "").toLowerCase();
  if (slug.includes("el-coral") || slug.includes("ensenada")) return true;
  const city = String(marina.city || "").toLowerCase();
  if (city.includes("ensenada")) return true;
  const name = String(marina.name || "").toLowerCase();
  return name.includes("coral") && name.includes("ensenada");
}

export function prefersMazatlanSlipLayout(marina: {
  name?: string | null;
  city?: string | null;
  slug?: string | null;
}): boolean {
  const slug = String(marina.slug || "").toLowerCase();
  if (slug.includes("el-cid") || slug.includes("mazatlan") || slug.includes("mazatl")) {
    return true;
  }
  const city = String(marina.city || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  if (city.includes("mazatlan")) return true;
  const name = String(marina.name || "").toLowerCase();
  return name.includes("el cid") || name.includes("mazatl");
}

export function buildDefaultSlipLayout(
  slips: Array<{ id: number; slip_number: string }>,
  marina?: { name?: string | null; city?: string | null; slug?: string | null },
  now = Date.now(),
): { nodes: MuelleLayoutNode[]; lanes: MuelleLayoutLane[] } {
  if (marina && prefersEnsenadaSlipLayout(marina)) {
    return buildEnsenadaFingerLayout(slips, now);
  }
  if (marina && prefersMazatlanSlipLayout(marina)) {
    return buildMazatlanBasinLayout(slips, now);
  }
  return buildMuellesLayout(slips, now);
}
