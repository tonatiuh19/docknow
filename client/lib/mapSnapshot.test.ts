import { describe, expect, it } from "vitest";
import { displayRating, lngLatToTile, mapSnapshotAttribution, mapSnapshotsEnabled, snapshotTiles, tileUrl } from "@/lib/mapSnapshot";
import { resolveBasemapTileConfig } from "@/lib/basemapTiles";

const OSM = resolveBasemapTileConfig({ cartoApiKey: "" });
const CARTO = resolveBasemapTileConfig({ cartoApiKey: "k123" });

describe("map snapshot", () => {
  it("projects coordinates to Web-Mercator tiles", () => {
    const t = lngLatToTile(0, 0, 1);
    expect(t.x).toBeCloseTo(1);
    expect(t.y).toBeCloseTo(1);
    const camden = lngLatToTile(36.3214089, -76.1767767, 14);
    expect(Math.floor(camden.x)).toBe(4725);
    expect(Math.floor(camden.y)).toBe(6415);
  });

  it("covers the requested box with the point at the center", () => {
    const tiles = snapshotTiles(36.3214089, -76.1767767, 520, 260, 14, OSM);
    expect(tiles.length).toBeGreaterThan(2);
    // Tile containing the point starts at most one tile left/up of the center.
    expect(tiles.some((t) => t.left <= 0 && t.left > -256 && t.top <= 0 && t.top > -256)).toBe(true);
    // No CARTO key → OpenStreetMap (anonymous CARTO tiles are watermarked "API KEY REQUIRED").
    for (const t of tiles) expect(t.url).toMatch(/^https:\/\/[a-c]\.tile\.openstreetmap\.org\/14\/\d+\/\d+\.png$/);
    expect(snapshotTiles(Number.NaN, 0, 100, 100)).toEqual([]);
  });

  it("wraps tile x around the antimeridian", () => {
    expect(tileUrl(-1, 0, 2, OSM)).toContain("/2/3/0.png");
  });

  it("uses keyed CARTO tiles only when a key is configured, with the matching credit", () => {
    expect(tileUrl(1, 2, 3, CARTO)).toMatch(/basemaps\.cartocdn\.com\/rastertiles\/voyager\/3\/1\/2@2x\.png\?key=k123$/);
    expect(mapSnapshotAttribution(CARTO)).toBe("© OpenStreetMap © CARTO");
    expect(mapSnapshotAttribution(OSM)).toBe("© OpenStreetMap");
    // Thumbnail grids never use OSM's volunteer servers (usage policy): placeholder instead.
    expect(mapSnapshotsEnabled(OSM)).toBe(false);
    expect(mapSnapshotsEnabled(CARTO)).toBe(true);
  });
});

describe("displayRating", () => {
  it("prefers DockNow reviews, then Google, never invents one", () => {
    expect(displayRating({ avg_rating: 4.234, google_rating: "3.9" })).toEqual({ value: "4.2", source: "docknow" });
    expect(displayRating({ avg_rating: null, google_rating: "4.5" })).toEqual({ value: "4.5", source: "google" });
    expect(displayRating({ avg_rating: null, google_rating: null })).toBeNull();
    expect(displayRating({ avg_rating: 0 })).toBeNull();
  });
});
