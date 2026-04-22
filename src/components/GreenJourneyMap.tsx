import { memo, useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { RoutePoint } from "@/hooks/useGreenJourney";

interface GreenJourneyMapProps {
  route: RoutePoint[];
  className?: string;
}

export const GreenJourneyMap = memo(({ route, className }: GreenJourneyMapProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      zoomControl: false,
      attributionControl: false,
    }).setView([0, 0], 2);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
    }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer || route.length === 0) return;
    layer.clearLayers();

    const latlngs = route.map((p) => [p.lat, p.lon] as [number, number]);
    const polyline = L.polyline(latlngs, {
      color: "hsl(var(--primary))",
      weight: 4,
      opacity: 0.9,
    }).addTo(layer);

    L.circleMarker(latlngs[0], {
      radius: 6,
      color: "hsl(var(--primary))",
      fillColor: "hsl(var(--primary))",
      fillOpacity: 1,
    }).addTo(layer);
    L.circleMarker(latlngs[latlngs.length - 1], {
      radius: 6,
      color: "hsl(var(--foreground))",
      fillColor: "hsl(var(--background))",
      fillOpacity: 1,
      weight: 2,
    }).addTo(layer);

    map.fitBounds(polyline.getBounds(), { padding: [24, 24] });
    setTimeout(() => map.invalidateSize(), 100);
  }, [route]);

  return <div ref={containerRef} className={className} style={{ minHeight: 220 }} />;
});
GreenJourneyMap.displayName = "GreenJourneyMap";
