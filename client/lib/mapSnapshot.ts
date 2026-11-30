/**
 * Map "snapshot" for listings without photos (directory marinas): free CARTO Voyager raster tiles
 * (OpenStreetMap data), positioned so the marina's coordinates sit exactly in the middle.
 * No API key, nothing stored. Attribution "© OpenStreetMap © CARTO" must stay visible.
 */

/**
 * Rating to show on cards/popups: real DockNow reviews first, else the imported Google rating
 * (labelled as Google), else none. Never invents a rating.
 */
export function displayRating(m: { avg_rating?: number | string | null; google_rating?: number | string | null }): {
  value: string;
  source: "docknow" | "google";
} | null {
  const own = Number(m.avg_rating);
  if (m.avg_rating != null && Number.isFinite(own) && own > 0) return { value: own.toFixed(1), source: "docknow" };
  const g = Number(m.google_rating);
  if (m.google_rating != null && Number.isFinite(g) && g > 0) return { value: g.toFixed(1), source: "google" };
  return null;
}

export const MAP_SNAPSHOT_ATTRIBUTION = "© OpenStreetMap © CARTO";
const TILE = 256;
const SUBDOMAINS = ["a", "b", "c", "d"];

export function tileUrl(x: number, y: number, z: number): string {
  const n = 2 ** z;
  const wx = ((x % n) + n) % n; // wrap around the antimeridian
  return `https://${SUBDOMAINS[(wx + y) % SUBDOMAINS.length]}.basemaps.cartocdn.com/rastertiles/voyager/${z}/${wx}/${y}@2x.png`;
}

/** Fractional Web-Mercator tile coordinates of a point. */
export function lngLatToTile(lat: number, lng: number, z: number): { x: number; y: number } {
  const n = 2 ** z;
  const clampedLat = Math.max(-85.0511, Math.min(85.0511, lat));
  const rad = (clampedLat * Math.PI) / 180;
  return {
    x: ((lng + 180) / 360) * n,
    y: ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n,
  };
}

export type SnapshotTile = { url: string; left: number; top: number };

/**
 * Tiles (CSS pixel offsets from the container center) covering a box of `width`×`height` CSS px
 * centered on the point. Render each as an absolutely positioned 256×256 image at
 * `left: calc(50% + {left}px)`, `top: calc(50% + {top}px)`.
 */
export function snapshotTiles(lat: number, lng: number, width: number, height: number, z = 14): SnapshotTile[] {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return [];
  const p = lngLatToTile(lat, lng, z);
  const cx = Math.floor(p.x);
  const cy = Math.floor(p.y);
  const offX = (p.x - cx) * TILE; // point inside its tile
  const offY = (p.y - cy) * TILE;
  const rx = Math.ceil(width / 2 / TILE) + 1;
  const ry = Math.ceil(height / 2 / TILE) + 1;
  const tiles: SnapshotTile[] = [];
  const n = 2 ** z;
  for (let dy = -ry; dy <= ry; dy++) {
    const ty = cy + dy;
    if (ty < 0 || ty >= n) continue;
    for (let dx = -rx; dx <= rx; dx++) {
      const left = dx * TILE - offX;
      const top = dy * TILE - offY;
      // Skip tiles entirely outside the visible box.
      if (left + TILE < -width / 2 || left > width / 2 || top + TILE < -height / 2 || top > height / 2) continue;
      tiles.push({ url: tileUrl(cx + dx, ty, z), left, top });
    }
  }
  return tiles;
}
