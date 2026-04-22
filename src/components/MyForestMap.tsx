import { memo, useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { PlantedTree } from "@/hooks/useTreePlanting";

interface MyForestMapProps {
  trees: PlantedTree[];
  className?: string;
  onSelect?: (tree: PlantedTree) => void;
}

export const MyForestMap = memo(({ trees, className, onSelect }: MyForestMapProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      zoomControl: false,
      attributionControl: false,
    }).setView([0, 0], 2);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19 }).addTo(map);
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
    if (!map || !layer) return;
    layer.clearLayers();
    if (trees.length === 0) {
      map.setView([0, 0], 2);
      return;
    }
    const latlngs: [number, number][] = [];
    trees.forEach((t) => {
      const ll: [number, number] = [Number(t.gps_lat), Number(t.gps_lng)];
      latlngs.push(ll);
      const verified = t.status === "verified";
      const marker = L.circleMarker(ll, {
        radius: 8,
        color: verified ? "hsl(var(--primary))" : "hsl(var(--foreground))",
        fillColor: verified ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
        fillOpacity: 0.85,
        weight: 2,
      }).addTo(layer);
      if (onSelect) marker.on("click", () => onSelect(t));
    });
    if (latlngs.length === 1) {
      map.setView(latlngs[0], 14);
    } else {
      map.fitBounds(L.latLngBounds(latlngs), { padding: [24, 24] });
    }
    setTimeout(() => map.invalidateSize(), 100);
  }, [trees, onSelect]);

  return <div ref={containerRef} className={className} style={{ minHeight: 220 }} />;
});
MyForestMap.displayName = "MyForestMap";
