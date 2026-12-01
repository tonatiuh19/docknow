import React, { useEffect, useRef, useState } from "react";
import type { Reservation } from "@/store/slices/reservationsSlice";
import {
  readCartoApiKeyFromEnv,
  resolveBasemapTileConfig,
} from "@/lib/basemapTiles";
import "leaflet/dist/leaflet.css";
import { useGuestLocale } from "@/i18n/useGuestLocale";

interface ReservationsTripMapProps {
  reservations: Reservation[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  className?: string;
}

const hasCoords = (r: Reservation) =>
  Number.isFinite(r.marina.latitude) &&
  Number.isFinite(r.marina.longitude) &&
  !(r.marina.latitude === 0 && r.marina.longitude === 0);

const ReservationsTripMap: React.FC<ReservationsTripMapProps> = ({
  reservations,
  selectedId,
  onSelect,
  className,
}) => {
  const { t } = useGuestLocale();
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<Map<number, any>>(new Map());
  const LRef = useRef<any>(null);
  const onSelectRef = useRef(onSelect);
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    let mounted = true;

    const init = async () => {
      if (!mapRef.current || mapInstanceRef.current) return;
      const L = await import("leaflet");
      if (!mounted || !mapRef.current) return;
      LRef.current = L;

      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl:
          "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.3.1/images/marker-icon-2x.png",
        iconUrl:
          "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.3.1/images/marker-icon.png",
        shadowUrl:
          "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.3.1/images/marker-shadow.png",
      });

      const map = L.map(mapRef.current, {
        zoomControl: false,
        attributionControl: false,
      }).setView([22.89, -109.91], 5);

      L.control.zoom({ position: "bottomright" }).addTo(map);

      // Same pattern as athlete-hub: OSM by default; CARTO only with VITE_CARTO_API_KEY
      // (anonymous CARTO tiles show "API KEY REQUIRED" watermark).
      const tiles = resolveBasemapTileConfig({
        isDark: false,
        cartoApiKey: readCartoApiKeyFromEnv(),
      });
      L.tileLayer(tiles.url, {
        maxZoom: tiles.maxZoom,
        subdomains: tiles.subdomains,
        attribution: tiles.attribution,
      }).addTo(map);

      mapInstanceRef.current = map;
      setMapReady(true);
      setTimeout(() => map.invalidateSize(), 80);
    };

    void init();

    return () => {
      mounted = false;
      setMapReady(false);
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
      markersRef.current.clear();
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const L = LRef.current;
    if (!mapReady || !map || !L) return;

    markersRef.current.forEach((marker) => map.removeLayer(marker));
    markersRef.current.clear();

    const withCoords = reservations.filter(hasCoords);
    const bounds: [number, number][] = [];

    withCoords.forEach((reservation) => {
      const selected = reservation.id === selectedId;
      const size = selected ? 36 : 28;
      const icon = L.divIcon({
        className: "",
        html: `<div style="
          width:${size}px;height:${size}px;
          border-radius:9999px;
          background:${selected ? "#0284c7" : "#0f172a"};
          border:3px solid #fff;
          box-shadow:0 4px 14px rgba(2,132,199,${selected ? 0.55 : 0.28});
          display:flex;align-items:center;justify-content:center;
          transform:translate(-50%,-50%);
        "><svg width="${selected ? 16 : 13}" height="${selected ? 16 : 13}" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="3"/><line x1="12" y1="8" x2="12" y2="22"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/></svg></div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const marker = L.marker(
        [reservation.marina.latitude, reservation.marina.longitude],
        { icon, zIndexOffset: selected ? 1000 : 0 },
      ).addTo(map);

      marker.on("click", () => onSelectRef.current(reservation.id));
      markersRef.current.set(reservation.id, marker);
      bounds.push([reservation.marina.latitude, reservation.marina.longitude]);
    });

    if (selectedId) {
      const selected = withCoords.find((r) => r.id === selectedId);
      if (selected) {
        map.flyTo(
          [selected.marina.latitude, selected.marina.longitude],
          Math.max(map.getZoom(), 10),
          { duration: 0.65 },
        );
      }
    } else if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 8 });
    } else if (bounds.length === 1) {
      map.setView(bounds[0], 11);
    }

    setTimeout(() => map.invalidateSize(), 60);
  }, [reservations, selectedId, mapReady]);

  const withCoords = reservations.filter(hasCoords).length;

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-navy-100 bg-navy-100 ${className || ""}`}
    >
      <div ref={mapRef} className="h-full w-full min-h-[220px]" />
      {withCoords === 0 && (
        <div className="absolute inset-0 flex items-center justify-center bg-navy-900/40 text-sm font-medium text-white backdrop-blur-[2px]">
          {t("site.shell.tripMap.unavailable")}
        </div>
      )}
      <div className="pointer-events-none absolute left-3 top-3 rounded-lg bg-white/90 px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-navy-700 shadow-sm backdrop-blur">
        {t("site.shell.tripMap.locations", { count: withCoords })}
      </div>
    </div>
  );
};

export default ReservationsTripMap;
