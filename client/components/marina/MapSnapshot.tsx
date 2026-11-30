import { memo, useMemo } from "react";
import { MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { MAP_SNAPSHOT_ATTRIBUTION, snapshotTiles } from "@/lib/mapSnapshot";

interface MapSnapshotProps {
  latitude: number;
  longitude: number;
  /** Largest box this will be shown in (CSS px): only tiles inside it are requested. */
  maxWidth?: number;
  maxHeight?: number;
  zoom?: number;
  className?: string;
  label?: string;
}

/** Static map centered on a marina, used as the cover image for listings without photos. */
function MapSnapshotImpl({ latitude, longitude, maxWidth = 640, maxHeight = 400, zoom = 14, className, label }: MapSnapshotProps) {
  const tiles = useMemo(() => snapshotTiles(latitude, longitude, maxWidth, maxHeight, zoom), [latitude, longitude, maxWidth, maxHeight, zoom]);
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
        {MAP_SNAPSHOT_ATTRIBUTION}
      </span>
    </div>
  );
}

const MapSnapshot = memo(MapSnapshotImpl);
export default MapSnapshot;
