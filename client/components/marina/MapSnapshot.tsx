import { memo, useMemo } from "react";
import { Anchor, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { mapSnapshotAttribution, mapSnapshotsEnabled, snapshotTiles } from "@/lib/mapSnapshot";

interface MapSnapshotProps {
  latitude: number;
  longitude: number;
  /** Largest box this will be shown in (CSS px): only tiles inside it are requested. */
  maxWidth?: number;
  maxHeight?: number;
  zoom?: number;
  className?: string;
  label?: string;
  /** Shown on the placeholder when map tiles are not available (e.g. "Mohawk, MI"). */
  placeLabel?: string;
}

/** Static map centered on a marina, used as the cover image for listings without photos. */
function MapSnapshotImpl({ latitude, longitude, maxWidth = 640, maxHeight = 400, zoom = 14, className, label, placeLabel }: MapSnapshotProps) {
  const enabled = mapSnapshotsEnabled();
  const tiles = useMemo(
    () => (enabled ? snapshotTiles(latitude, longitude, maxWidth, maxHeight, zoom) : []),
    [enabled, latitude, longitude, maxWidth, maxHeight, zoom],
  );
  if (!enabled) return <MapPlaceholder className={className} label={label} placeLabel={placeLabel} />;
  return (
    <div className={cn("relative h-full w-full overflow-hidden bg-secondary", className)} role="img" aria-label={label || "Map of the marina location"}>
      {tiles.map((t) => (
        <img
          key={t.url}
          src={t.url}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
          className="pointer-events-none absolute h-64 w-64 max-w-none select-none"
          style={{ left: `calc(50% + ${t.left}px)`, top: `calc(50% + ${t.top}px)` }}
        />
      ))}
      <div className="absolute inset-0 bg-gradient-to-t from-primary/25 via-transparent to-transparent" />
      <span className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-full flex-col items-center drop-shadow-lg">
        <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-background bg-primary text-primary-foreground">
          <MapPin className="h-5 w-5" />
        </span>
      </span>
      <span className="absolute bottom-1 right-1.5 rounded bg-background/80 px-1 text-[9px] leading-tight text-muted-foreground">
        {mapSnapshotAttribution()}
      </span>
    </div>
  );
}

const MapSnapshot = memo(MapSnapshotImpl);
export default MapSnapshot;

/** Branded cover used when keyed map tiles aren't configured: water pattern + anchor + place name. */
function MapPlaceholder({ className, label, placeLabel }: { className?: string; label?: string; placeLabel?: string }) {
  return (
    <div
      className={cn("relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br from-primary/90 to-primary", className)}
      role="img"
      aria-label={label || "Marina"}
    >
      <svg className="absolute inset-0 h-full w-full text-primary-foreground/10" aria-hidden="true">
        <defs>
          <pattern id="dn-waves" width="48" height="16" patternUnits="userSpaceOnUse">
            <path d="M0 8 Q 12 0 24 8 T 48 8" fill="none" stroke="currentColor" strokeWidth="2" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#dn-waves)" />
      </svg>
      <div className="relative flex flex-col items-center gap-2 text-primary-foreground">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-foreground/15 backdrop-blur-sm">
          <Anchor className="h-6 w-6" />
        </span>
        {placeLabel && <span className="rounded-full bg-primary-foreground/15 px-3 py-0.5 text-xs font-semibold backdrop-blur-sm">{placeLabel}</span>}
      </div>
    </div>
  );
}
