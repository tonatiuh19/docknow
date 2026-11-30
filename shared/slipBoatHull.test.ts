import { describe, expect, it } from "vitest";
import {
  berthAxisFromRing,
  berthMapStatus,
  boatFitsBerth,
  buildBoatHull,
  fitBoatToBerth,
  hullKindFromBoatType,
  pointInRing,
  resolveBowForward,
} from "./slipBoatHull";
import {
  distanceMeters,
  parseSlipGeoMarkers,
  parseSlipGeoPontoons,
  rectRingFromCenter,
} from "./slipLayoutGeo";

const CENTER = { lat: 23.2, lng: -106.4 };

describe("berthAxisFromRing", () => {
  it("recovers length, width and heading of a rotated rectangle", () => {
    const ring = rectRingFromCenter({
      ...CENTER,
      lengthMeters: 15,
      widthMeters: 5,
      headingDeg: 30,
    });
    const axis = berthAxisFromRing(ring)!;
    expect(axis.lengthMeters).toBeCloseTo(15, 0);
    expect(axis.widthMeters).toBeCloseTo(5, 0);
    // Long axis is undirected: 30° or 210°.
    expect([30, 210]).toContainEqual(Math.round(axis.headingDeg));
    expect(axis.center.lat).toBeCloseTo(CENTER.lat, 5);
    expect(axis.center.lng).toBeCloseTo(CENTER.lng, 5);
  });

  it("returns null for degenerate rings", () => {
    expect(berthAxisFromRing([])).toBeNull();
  });
});

describe("buildBoatHull", () => {
  const ring = rectRingFromCenter({
    ...CENTER,
    lengthMeters: 14,
    widthMeters: 5,
    headingDeg: 0,
  });
  const axis = berthAxisFromRing(ring)!;

  it("keeps the hull inside the berth", () => {
    const parts = buildBoatHull(
      axis,
      { lengthMeters: 30, beamMeters: 9 },
      "motor",
    );
    expect(parts.hulls).toHaveLength(1);
    for (const point of parts.hulls[0]) {
      expect(pointInRing(point, ring)).toBe(true);
    }
    expect(parts.lengthMeters).toBeLessThanOrEqual(14);
  });

  it("draws two hulls for catamarans", () => {
    const parts = buildBoatHull(
      axis,
      { lengthMeters: 11, beamMeters: 4 },
      "catamaran",
    );
    expect(parts.hulls).toHaveLength(2);
  });

  it("scales the silhouette to the real boat length", () => {
    const parts = buildBoatHull(axis, { lengthMeters: 10 }, "sail");
    const hull = parts.hulls[0];
    let longest = 0;
    for (const a of hull) {
      for (const b of hull) longest = Math.max(longest, distanceMeters(a, b));
    }
    expect(longest).toBeGreaterThan(9.5);
    expect(longest).toBeLessThan(10.6);
  });
});

describe("fitBoatToBerth / boatFitsBerth", () => {
  it("defaults to a proportional boat when size is unknown", () => {
    const fit = fitBoatToBerth(
      { center: CENTER, headingDeg: 0, lengthMeters: 10, widthMeters: 4 },
      {},
      "motor",
    );
    expect(fit.lengthMeters).toBeCloseTo(8.2, 1);
    expect(fit.beamMeters).toBeLessThanOrEqual(4 * 0.86);
  });

  it("classifies fit, tight, nofit and unknown", () => {
    const berth = { lengthMeters: 12, widthMeters: 4 };
    expect(boatFitsBerth({ lengthMeters: 10, beamMeters: 3 }, berth)).toBe(
      "fit",
    );
    expect(boatFitsBerth({ lengthMeters: 11.8 }, berth)).toBe("tight");
    expect(boatFitsBerth({ lengthMeters: 13 }, berth)).toBe("nofit");
    expect(boatFitsBerth({ lengthMeters: 10, beamMeters: 5 }, berth)).toBe(
      "nofit",
    );
    expect(boatFitsBerth({}, berth)).toBe("unknown");
  });
});

describe("hullKindFromBoatType", () => {
  it("maps boat type slugs to silhouettes", () => {
    expect(hullKindFromBoatType("catamaran")).toBe("catamaran");
    expect(hullKindFromBoatType("sailboat")).toBe("sail");
    expect(hullKindFromBoatType("yacht")).toBe("motor");
    expect(hullKindFromBoatType(null)).toBe("motor");
  });
});

describe("berthMapStatus", () => {
  const booking = (checkInDate: string, checkOutDate: string) => ({
    occupancy: "booked" as const,
    booking: { checkInDate, checkOutDate } as never,
  });

  it("flags arrivals and last nights", () => {
    expect(
      berthMapStatus(booking("2026-10-06", "2026-10-10"), "2026-10-06"),
    ).toBe("arriving");
    expect(
      berthMapStatus(booking("2026-10-01", "2026-10-07"), "2026-10-06"),
    ).toBe("departing");
    expect(
      berthMapStatus(booking("2026-10-01", "2026-10-20"), "2026-10-06"),
    ).toBe("booked");
  });

  it("passes through non-booked states and falls back without ops", () => {
    expect(
      berthMapStatus({ occupancy: "blocked", booking: null }, "2026-10-06"),
    ).toBe("blocked");
    expect(berthMapStatus(undefined, "2026-10-06", "inactive")).toBe(
      "inactive",
    );
  });
});

describe("geo infrastructure parsing", () => {
  it("keeps valid markers and drops unknown kinds", () => {
    const markers = parseSlipGeoMarkers([
      { id: "mk_1", kind: "pedestal", lng: -106.4, lat: 23.2, label: " A1 " },
      { id: "mk_2", kind: "spaceship", lng: 0, lat: 0 },
      { id: "", kind: "fuel", lng: 0, lat: 0 },
    ]);
    expect(markers).toEqual([
      { id: "mk_1", kind: "pedestal", lng: -106.4, lat: 23.2, label: "A1" },
    ]);
  });

  it("closes pontoon rings and rejects short ones", () => {
    const pontoons = parseSlipGeoPontoons([
      {
        id: "pt_1",
        coordinates: [
          [0, 0],
          [0, 1],
          [1, 1],
        ],
      },
      {
        id: "pt_2",
        coordinates: [
          [0, 0],
          [0, 1],
        ],
      },
    ]);
    expect(pontoons).toHaveLength(1);
    expect(pontoons[0].coordinates).toHaveLength(4);
  });
});

describe("resolveBowForward", () => {
  const axis = {
    center: { lat: 23.2, lng: -106.4 },
    headingDeg: 0,
    lengthMeters: 14,
    widthMeters: 5,
  };

  it("puts the stern toward the pontoon", () => {
    const north = { lat: 23.2001, lng: -106.4 };
    const south = { lat: 23.1999, lng: -106.4 };
    expect(resolveBowForward(axis, { sternToward: north })).toBe(false);
    expect(resolveBowForward(axis, { sternToward: south })).toBe(true);
  });

  it("follows the saved berth heading without pontoons", () => {
    expect(resolveBowForward(axis, { preferHeadingDeg: 180 })).toBe(false);
    expect(resolveBowForward(axis, { preferHeadingDeg: 10 })).toBe(true);
  });
});

describe("berthMapStatus sub-letting", () => {
  it("marks a berth whose holder is away as sub-lettable", () => {
    expect(
      berthMapStatus(
        {
          occupancy: "booked",
          booking: { checkInDate: "2026-01-01", checkOutDate: "2026-12-31" } as never,
          sublettable: true,
        },
        "2026-10-06",
      ),
    ).toBe("sublettable");
  });
});
