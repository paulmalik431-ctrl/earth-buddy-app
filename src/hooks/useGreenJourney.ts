import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type JourneyClassification =
  | "in_progress"
  | "public_transport"
  | "walking"
  | "private_vehicle"
  | "unverified";

export interface RoutePoint {
  lat: number;
  lon: number;
  t: number; // epoch ms
  speed: number; // km/h instantaneous
}

export interface JourneyResult {
  journey_id: string;
  classification: JourneyClassification;
  distance_meters: number;
  avg_speed_kmh: number;
  ecoin_awarded: number;
  multiplier: number;
  just_awarded: boolean;
  route: RoutePoint[];
  duration_seconds: number;
}

const MAX_DURATION_MS = 2 * 60 * 60 * 1000; // 2h auto-stop
const SAMPLE_INTERVAL_MS = 30_000;
const MIN_ACCURACY_M = 80;
const TRANSIT_SPEED_MIN = 15;
const TRANSIT_SPEED_MAX = 60;

const haversineMeters = (a: RoutePoint, b: RoutePoint) => {
  const R = 6371000;
  const toRad = (n: number) => (n * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

interface UseGreenJourneyResult {
  isTracking: boolean;
  startedAt: number | null;
  elapsedMs: number;
  distanceMeters: number;
  currentSpeedKmh: number;
  route: RoutePoint[];
  permissionState: "idle" | "granted" | "denied" | "unsupported";
  lastResult: JourneyResult | null;
  error: string | null;
  start: () => Promise<void>;
  stop: () => Promise<JourneyResult | null>;
  clearResult: () => void;
}

export const useGreenJourney = (): UseGreenJourneyResult => {
  const [isTracking, setIsTracking] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [distanceMeters, setDistanceMeters] = useState(0);
  const [currentSpeedKmh, setCurrentSpeedKmh] = useState(0);
  const [route, setRoute] = useState<RoutePoint[]>([]);
  const [permissionState, setPermissionState] = useState<UseGreenJourneyResult["permissionState"]>("idle");
  const [lastResult, setLastResult] = useState<JourneyResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const watchIdRef = useRef<number | null>(null);
  const lastSampleAtRef = useRef(0);
  const routeRef = useRef<RoutePoint[]>([]);
  const distanceRef = useRef(0);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const autoStopRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cleanup = useCallback(() => {
    if (watchIdRef.current != null && "geolocation" in navigator) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (tickRef.current) {
      clearInterval(tickRef.current);
      tickRef.current = null;
    }
    if (autoStopRef.current) {
      clearTimeout(autoStopRef.current);
      autoStopRef.current = null;
    }
  }, []);

  useEffect(() => () => cleanup(), [cleanup]);

  const handlePosition = useCallback((pos: GeolocationPosition) => {
    const { latitude, longitude, accuracy, speed } = pos.coords;
    if (accuracy > MIN_ACCURACY_M) return;
    const now = Date.now();
    if (now - lastSampleAtRef.current < SAMPLE_INTERVAL_MS - 1000) return;
    lastSampleAtRef.current = now;

    const speedKmh = speed != null && speed >= 0 ? speed * 3.6 : 0;
    const point: RoutePoint = { lat: latitude, lon: longitude, t: now, speed: speedKmh };

    const prev = routeRef.current[routeRef.current.length - 1];
    if (prev) {
      const d = haversineMeters(prev, point);
      // Filter GPS jitter
      if (d < 5000) {
        distanceRef.current += d;
        setDistanceMeters(distanceRef.current);
        // Compute speed from distance/time when GPS speed missing
        if (speedKmh === 0) {
          const dtH = (now - prev.t) / 3_600_000;
          if (dtH > 0) point.speed = d / 1000 / dtH;
        }
      }
    }
    routeRef.current = [...routeRef.current, point];
    setRoute(routeRef.current);
    setCurrentSpeedKmh(point.speed);
  }, []);

  const computeStats = useCallback(() => {
    const pts = routeRef.current;
    if (pts.length < 2) {
      return { avg: 0, max: 0, sustainedTransit: 0, duration: 0 };
    }
    const duration = (pts[pts.length - 1].t - pts[0].t) / 1000;
    const avg = duration > 0 ? (distanceRef.current / 1000) / (duration / 3600) : 0;
    let max = 0;
    let sustainedTransit = 0;
    let runStart: number | null = null;
    for (const p of pts) {
      if (p.speed > max) max = p.speed;
      if (p.speed >= TRANSIT_SPEED_MIN && p.speed <= TRANSIT_SPEED_MAX) {
        if (runStart == null) runStart = p.t;
        sustainedTransit = Math.max(sustainedTransit, (p.t - runStart) / 1000);
      } else {
        runStart = null;
      }
    }
    return { avg, max, sustainedTransit, duration };
  }, []);

  const stop = useCallback(async (): Promise<JourneyResult | null> => {
    if (!isTracking) return null;
    cleanup();
    setIsTracking(false);

    const stats = computeStats();
    const pts = routeRef.current;

    try {
      const { data, error: rpcErr } = await supabase.rpc("record_green_journey" as any, {
        p_journey_id: null,
        p_distance_meters: Math.floor(distanceRef.current),
        p_duration_seconds: Math.floor(stats.duration),
        p_avg_speed_kmh: Number(stats.avg.toFixed(2)),
        p_max_speed_kmh: Number(stats.max.toFixed(2)),
        p_sustained_transit_seconds: Math.floor(stats.sustainedTransit),
        p_route_points: pts.map((p) => ({ lat: p.lat, lon: p.lon, t: p.t, s: Number(p.speed.toFixed(1)) })) as any,
        p_timezone: "Africa/Nairobi",
      });
      if (rpcErr) {
        setError(rpcErr.message);
        return null;
      }
      const result: JourneyResult = {
        ...(data as any),
        route: pts,
        duration_seconds: Math.floor(stats.duration),
      };
      setLastResult(result);
      return result;
    } catch (e: any) {
      setError(e?.message || "Failed to save journey");
      return null;
    }
  }, [isTracking, cleanup, computeStats]);

  const start = useCallback(async () => {
    setError(null);
    setLastResult(null);
    if (!("geolocation" in navigator)) {
      setPermissionState("unsupported");
      setError("Geolocation not supported on this device");
      return;
    }
    routeRef.current = [];
    distanceRef.current = 0;
    lastSampleAtRef.current = 0;
    setRoute([]);
    setDistanceMeters(0);
    setCurrentSpeedKmh(0);
    const now = Date.now();
    setStartedAt(now);
    setElapsedMs(0);
    setIsTracking(true);

    try {
      watchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          setPermissionState("granted");
          handlePosition(pos);
        },
        (err) => {
          setPermissionState(err.code === err.PERMISSION_DENIED ? "denied" : "granted");
          setError(err.message);
        },
        { enableHighAccuracy: true, maximumAge: 5_000, timeout: 30_000 }
      );
    } catch (e: any) {
      setError(e?.message || "Failed to start tracking");
      setIsTracking(false);
      return;
    }

    tickRef.current = setInterval(() => {
      setElapsedMs(Date.now() - now);
    }, 1000);

    autoStopRef.current = setTimeout(() => {
      stop();
    }, MAX_DURATION_MS);
  }, [handlePosition, stop]);

  return {
    isTracking,
    startedAt,
    elapsedMs,
    distanceMeters,
    currentSpeedKmh,
    route,
    permissionState,
    lastResult,
    error,
    start,
    stop,
    clearResult: () => setLastResult(null),
  };
};
