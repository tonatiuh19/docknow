import { describe, expect, it } from "vitest";
import {
  buildDefaultSlipLayout,
  buildEnsenadaFingerLayout,
  buildMazatlanBasinLayout,
  buildMuellesLayout,
  compareSlipNumbers,
  parseMuelleGroup,
  prefersEnsenadaSlipLayout,
  prefersMazatlanSlipLayout,
} from "./slipLayout";

describe("parseMuelleGroup", () => {
  it("maps A/B/C and Muelle1 prefixes onto docks 1–3", () => {
    expect(parseMuelleGroup("A12")).toBe(1);
    expect(parseMuelleGroup("B25")).toBe(2);
    expect(parseMuelleGroup("C1")).toBe(3);
    expect(parseMuelleGroup("Muelle1-20-22")).toBe(1);
    expect(parseMuelleGroup("Muelle2-1")).toBe(2);
    expect(parseMuelleGroup("Muelle3-15")).toBe(3);
    expect(parseMuelleGroup("Dock-9")).toBe(0);
  });
});

describe("compareSlipNumbers", () => {
  it("sorts by muelle then puesto number, not string order", () => {
    const sorted = ["A10", "A2", "B1", "A1"].sort(compareSlipNumbers);
    expect(sorted).toEqual(["A1", "A2", "A10", "B1"]);
  });

  it("sorts MuelleN puesto numbers numerically", () => {
    const sorted = [
      "Muelle1-10",
      "Muelle1-2",
      "Muelle1-1",
      "Muelle1-20-22",
    ].sort(compareSlipNumbers);
    expect(sorted).toEqual([
      "Muelle1-1",
      "Muelle1-2",
      "Muelle1-10",
      "Muelle1-20-22",
    ]);
  });
});

describe("buildMuellesLayout", () => {
  it("separates each muelle into its own basin with a pier", () => {
    const layout = buildMuellesLayout(
      [
        { id: 1, slip_number: "Muelle1-1" },
        { id: 2, slip_number: "Muelle1-2" },
        { id: 3, slip_number: "Muelle2-1" },
        { id: 4, slip_number: "Muelle3-1" },
      ],
      1,
    );
    expect(layout.lanes.filter((lane) => lane.figureType === "rect")).toHaveLength(
      3,
    );
    expect(layout.lanes.map((lane) => lane.name).filter(Boolean)).toEqual([
      "Muelle 1",
      "Muelle 2",
      "Muelle 3",
    ]);
    expect(layout.nodes).toHaveLength(4);
    const xById = Object.fromEntries(
      layout.nodes.map((node) => [node.slipId, node.x]),
    );
    expect(xById[3]).toBeGreaterThan(xById[1]);
    expect(xById[4]).toBeGreaterThan(xById[3]);
  });
});

describe("buildEnsenadaFingerLayout", () => {
  it("builds a U-harbor with shore slips and opposing finger piers", () => {
    const slips = [
      { id: 1, slip_number: "Muelle1-1" },
      { id: 2, slip_number: "Muelle1-2" },
      { id: 3, slip_number: "Muelle2-1" },
      { id: 4, slip_number: "Muelle2-2" },
      { id: 5, slip_number: "Muelle3-1" },
    ];
    const ensenada = buildEnsenadaFingerLayout(slips, 1);
    const mazatlan = buildMuellesLayout(slips, 1);

    expect(ensenada.nodes).toHaveLength(5);
    expect(ensenada.lanes.some((lane) => lane.id.includes("ensenada-harbor"))).toBe(
      true,
    );
    expect(ensenada.lanes.filter((lane) => lane.figureType === "pier")).toHaveLength(
      3,
    );

    const e1 = ensenada.nodes.find((n) => n.slipId === 1)!;
    const e3 = ensenada.nodes.find((n) => n.slipId === 3)!;
    const e5 = ensenada.nodes.find((n) => n.slipId === 5)!;
    expect(e1.height).toBeGreaterThan(e1.width);
    expect(e3.y).toBeGreaterThan(e1.y);
    expect(e5.x).toBeGreaterThan(e3.x);

    const m1 = mazatlan.nodes.find((n) => n.slipId === 1)!;
    expect(e1.width).not.toBe(m1.width);
    expect(ensenada.lanes.map((l) => l.id).join(",")).not.toBe(
      mazatlan.lanes.map((l) => l.id).join(","),
    );
  });
});

describe("buildMazatlanBasinLayout", () => {
  it("builds an asymmetric El Cid harbor chart (not equal columns)", () => {
    const m1Nums = [
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, "20-22",
      21, 23, 25, 27,
    ];
    const slips = [
      ...m1Nums.map((n, i) => ({
        id: i + 1,
        slip_number: `Muelle1-${n}`,
      })),
      ...Array.from({ length: 25 }, (_, i) => ({
        id: 100 + i,
        slip_number: `Muelle2-${i + 1}`,
      })),
      ...Array.from({ length: 15 }, (_, i) => ({
        id: 200 + i,
        slip_number: `Muelle3-${i + 1}`,
      })),
    ];

    const layout = buildMazatlanBasinLayout(slips, 42);
    expect(layout.nodes).toHaveLength(64);
    expect(layout.lanes.some((l) => l.id.includes("mazatlan-basin"))).toBe(true);
    expect(layout.lanes.some((l) => l.name === "Pool")).toBe(true);
    expect(layout.lanes.some((l) => l.name === "Breakwater")).toBe(true);
    expect(layout.lanes.some((l) => l.figureType === "circle")).toBe(true);
    expect(layout.lanes.every((l) => l.name.trim().length > 0)).toBe(true);

    const m2 = layout.nodes.find((n) => n.slipId === 100)!;
    const m1 = layout.nodes.find((n) => n.slipId === 1)!;
    const m3 = layout.nodes.find((n) => n.slipId === 200)!;
    expect(m2.x).toBeLessThan(m1.x);
    expect(m3.x).toBeGreaterThan(m1.x);

    // Center pier is east-only: all Muelle 1 slips share a similar left edge
    const m1Nodes = layout.nodes.filter((n) => n.slipId >= 1 && n.slipId <= 24);
    const m1Xs = m1Nodes.map((n) => n.x);
    expect(Math.max(...m1Xs) - Math.min(...m1Xs)).toBeLessThan(30);

    const mega = layout.nodes.find((n) => n.slipId === 20)!;
    expect(mega.width).toBeGreaterThan(140);

    const diagonal = layout.nodes.filter((n) => n.rotation !== 0);
    expect(diagonal.length).toBeGreaterThan(0);
  });
});

describe("prefersEnsenadaSlipLayout / prefersMazatlan / buildDefaultSlipLayout", () => {
  it("routes Ensenada Coral to the finger layout", () => {
    expect(
      prefersEnsenadaSlipLayout({ slug: "marina-el-coral-ensenada" }),
    ).toBe(true);
    expect(prefersEnsenadaSlipLayout({ city: "Ensenada" })).toBe(true);
    expect(prefersEnsenadaSlipLayout({ city: "Mazatlán" })).toBe(false);

    const slips = [
      { id: 1, slip_number: "Muelle1-1" },
      { id: 2, slip_number: "Muelle2-1" },
    ];
    const layout = buildDefaultSlipLayout(slips, {
      slug: "marina-el-coral-ensenada",
    }, 9);
    expect(layout.lanes[0]?.id).toContain("ensenada-harbor");
  });

  it("routes El Cid Mazatlán to the basin finger layout", () => {
    expect(prefersMazatlanSlipLayout({ slug: "marina-el-cid-mazatlan" })).toBe(
      true,
    );
    expect(prefersMazatlanSlipLayout({ city: "Mazatlán" })).toBe(true);
    expect(prefersMazatlanSlipLayout({ slug: "marina-el-coral-ensenada" })).toBe(
      false,
    );

    const slips = [
      { id: 1, slip_number: "Muelle1-1" },
      { id: 2, slip_number: "Muelle2-1" },
      { id: 3, slip_number: "Muelle3-1" },
    ];
    const layout = buildDefaultSlipLayout(
      slips,
      { slug: "marina-el-cid-mazatlan", city: "Mazatlán" },
      11,
    );
    expect(layout.lanes[0]?.id).toContain("mazatlan-basin");
  });
});
