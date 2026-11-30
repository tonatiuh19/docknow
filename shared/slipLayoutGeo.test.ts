import { describe, expect, it } from "vitest";
import {
  closeRing,
  defaultSlipGeoMapState,
  offsetSlipGeoFeature,
  parseSlipGeoFeatures,
  parseSlipGeoMapState,
  pruneOrphanGeoFeatures,
  rectRingFromCenter,
  ringsEqual,
  rotateRing,
  ringCentroid,
  setRingVertex,
  snapLngLatToVertices,
  translateRing,
  translateRingByLngLat,
} from "./slipLayoutGeo";

describe("slipLayoutGeo", () => {
  it("builds a closed rectangle ring around a marina center", () => {
    const ring = rectRingFromCenter({
      lat: 23.2448,
      lng: -106.4111,
      lengthMeters: 20,
      widthMeters: 6,
      headingDeg: 0,
    });
    expect(ring.length).toBe(5);
    expect(ring[0]).toEqual(ring[4]);
    const c = ringCentroid(ring);
    expect(c.lat).toBeCloseTo(23.2448, 4);
    expect(c.lng).toBeCloseTo(-106.4111, 4);
  });

  it("closes an open ring", () => {
    const closed = closeRing([
      [-106.4, 23.2],
      [-106.39, 23.2],
      [-106.39, 23.21],
    ]);
    expect(closed[0]).toEqual(closed[closed.length - 1]);
  });

  it("rotates a ring around its centroid without dropping vertices", () => {
    const ring = rectRingFromCenter({
      lat: 20.65,
      lng: -105.24,
      lengthMeters: 12,
      widthMeters: 4,
      headingDeg: 15,
    });
    const c = ringCentroid(ring);
    const rotated = rotateRing(ring, c.lat, c.lng, 45);
    expect(rotated.length).toBe(ring.length);
    expect(rotated[0]).toEqual(rotated[rotated.length - 1]);
  });

  it("parses valid geo features and drops invalid ones", () => {
    const ring = rectRingFromCenter({
      lat: 20.65,
      lng: -105.24,
      lengthMeters: 10,
      widthMeters: 4,
    });
    const parsed = parseSlipGeoFeatures([
      { slipId: 12, kind: "rect", coordinates: ring, headingDeg: 90 },
      { slipId: "bad", coordinates: ring },
      { slipId: 13, kind: "polygon", coordinates: [[1, 2]] },
    ]);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].slipId).toBe(12);
    expect(parsed[0].headingDeg).toBe(90);
  });

  it("defaults map state from marina coordinates", () => {
    const map = defaultSlipGeoMapState({
      latitude: 20.654383,
      longitude: -105.245547,
    });
    expect(map.lat).toBeCloseTo(20.654383);
    expect(map.lng).toBeCloseTo(-105.245547);
    expect(map.zoom).toBe(18);
    expect(map.basemap).toBe("streets");
  });

  it("falls back when marina lat/lng are null or invalid", () => {
    const map = defaultSlipGeoMapState({
      latitude: null,
      longitude: undefined,
    });
    expect(Number.isFinite(map.lat)).toBe(true);
    expect(Number.isFinite(map.lng)).toBe(true);
    expect(map.zoom).toBe(18);

    const bad = defaultSlipGeoMapState({
      latitude: Number.NaN,
      longitude: Number.POSITIVE_INFINITY,
    });
    expect(bad.lat).toBe(23.24);
    expect(bad.lng).toBe(-106.41);
  });

  it("parseSlipGeoMapState clamps zoom and ignores bad basemap", () => {
    const parsed = parseSlipGeoMapState(
      { lat: 10, lng: 20, zoom: 99, basemap: "nope" },
      { lat: 1, lng: 2, zoom: 12, basemap: "streets" },
    );
    expect(parsed.lat).toBe(10);
    expect(parsed.lng).toBe(20);
    expect(parsed.zoom).toBe(22);
    expect(parsed.basemap).toBe("streets");

    const fallback = parseSlipGeoMapState(null, {
      lat: 1,
      lng: 2,
      zoom: 12,
      basemap: "satellite",
    });
    expect(fallback.basemap).toBe("satellite");
  });

  it("pruneOrphanGeoFeatures drops deleted slips and keeps valid ones", () => {
    const ring = rectRingFromCenter({
      lat: 20.65,
      lng: -105.24,
      lengthMeters: 8,
      widthMeters: 3,
    });
    const features = [
      { slipId: 1, kind: "rect" as const, coordinates: ring },
      { slipId: 2, kind: "rect" as const, coordinates: ring },
      { slipId: 99, kind: "polygon" as const, coordinates: ring },
    ];
    expect(pruneOrphanGeoFeatures(features, [1, 2])).toEqual([
      features[0],
      features[1],
    ]);
    expect(pruneOrphanGeoFeatures(features, new Set([99]))).toEqual([
      features[2],
    ]);
    expect(pruneOrphanGeoFeatures(features, [])).toEqual([]);
    expect(pruneOrphanGeoFeatures(features, [0, -1, Number.NaN])).toEqual([]);
  });

  it("ringsEqual compares closed rings within epsilon", () => {
    const a: [number, number][] = [
      [-106.4, 23.2],
      [-106.39, 23.2],
      [-106.39, 23.21],
      [-106.4, 23.2],
    ];
    const b = a.map(([lng, lat]) => [lng + 1e-12, lat] as [number, number]);
    expect(ringsEqual(a, b)).toBe(true);
    expect(ringsEqual(a, [...a.slice(0, -1), [-106.41, 23.2]])).toBe(false);
    expect(ringsEqual(a, a.slice(0, 3))).toBe(false);
  });

  it("translateRing and offsetSlipGeoFeature move geometry", () => {
    const ring = rectRingFromCenter({
      lat: 20.65,
      lng: -105.24,
      lengthMeters: 10,
      widthMeters: 4,
    });
    const moved = translateRing(ring, 5, 0);
    const c0 = ringCentroid(ring);
    const c1 = ringCentroid(moved);
    expect(c1.lng).toBeGreaterThan(c0.lng);
    expect(Math.abs(c1.lat - c0.lat)).toBeLessThan(0.0001);

    const feature = {
      slipId: 1,
      kind: "rect" as const,
      coordinates: ring,
    };
    const offset = offsetSlipGeoFeature(feature, 0, 8);
    expect(ringCentroid(offset.coordinates).lat).toBeGreaterThan(c0.lat);
  });

  it("translateRingByLngLat shifts every vertex by delta", () => {
    const ring: [number, number][] = [
      [-105.24, 20.65],
      [-105.239, 20.65],
      [-105.239, 20.651],
      [-105.24, 20.651],
      [-105.24, 20.65],
    ];
    const moved = translateRingByLngLat(ring, 0.001, -0.002);
    expect(moved[0][0]).toBeCloseTo(-105.239, 6);
    expect(moved[0][1]).toBeCloseTo(20.648, 6);
    expect(moved[moved.length - 1]).toEqual(moved[0]);
  });

  it("snapLngLatToVertices snaps within threshold and skips own slip", () => {
    const ring = rectRingFromCenter({
      lat: 20.65,
      lng: -105.24,
      lengthMeters: 10,
      widthMeters: 4,
    });
    const features = [
      { slipId: 1, kind: "rect" as const, coordinates: ring },
      {
        slipId: 2,
        kind: "rect" as const,
        coordinates: translateRing(ring, 20, 0),
      },
    ];
    const target = ring[0];
    const near: [number, number] = [target[0] + 0.00001, target[1]];
    const snapped = snapLngLatToVertices(near, features, {
      maxDistanceMeters: 5,
      skipSlipId: 2,
    });
    expect(snapped[0]).toBeCloseTo(target[0], 6);
    expect(snapped[1]).toBeCloseTo(target[1], 6);

    const far: [number, number] = [target[0] + 0.01, target[1]];
    const unsnapped = snapLngLatToVertices(far, features, {
      maxDistanceMeters: 2,
    });
    expect(unsnapped).toEqual(far);
  });

  it("setRingVertex updates an open vertex and recloses", () => {
    const ring = rectRingFromCenter({
      lat: 20.65,
      lng: -105.24,
      lengthMeters: 8,
      widthMeters: 3,
    });
    const next = setRingVertex(ring, 0, [-105.241, 20.651]);
    expect(next[0]).toEqual([-105.241, 20.651]);
    expect(next[0]).toEqual(next[next.length - 1]);
  });
});
