import { useEffect, useRef, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuthSession } from "./useAuthSession";

const STEP_GOAL = 5_000;
const MIN_GPS_METERS = 500;
const STORAGE_KEY = "ecoapp.stepcounter.v1";

// Motion thresholds (peak detection on accelerometer magnitude)
const PEAK_THRESHOLD = 11.5; // m/s^2 — slightly above gravity (9.8)
const MIN_STEP_INTERVAL_MS = 280; // ~210 spm cap (prevents shake spam)
const MAX_STEP_INTERVAL_MS = 2000;

interface PersistedState {
  date: string; // YYYY-MM-DD
  steps: number;
  gpsMeters: number;
  awarded: boolean;
}

const todayKey = () => {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Nairobi';
  const d = new Date(new Date().toLocaleString('en-US', { timeZone: tz }));
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0')
  ].join('-');
};

const loadPersisted = (): PersistedState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (parsed.date === todayKey()) return parsed;
    }
  } catch {}
  return { date: todayKey(), steps: 0, gpsMeters: 0, awarded: false };
};

const savePersisted = (s: PersistedState) => {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch {}
};

const haversineMeters = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371000;
  const toRad = (n: number) => (n * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
};

interface UseStepCounterResult {
  steps: number;
  goal: number;
  gpsMeters: number;
  minGpsMeters: number;
  awarded: boolean;
  justAwarded: boolean;
  permissionState: "idle" | "requesting" | "granted" | "denied" | "unsupported";
  requestPermission: () => Promise<void>;
  acknowledgeAward: () => void;
}

export const useStepCounter = (): UseStepCounterResult => {
  const { userId } = useAuthSession();
  const [state, setState] = useState<PersistedState>(() => loadPersisted());
  const [justAwarded, setJustAwarded] = useState(false);
  const [permissionState, setPermissionState] = useState<UseStepCounterResult["permissionState"]>("idle");

  const lastStepAtRef = useRef(0);
  const lastMagRef = useRef(0);
  const risingRef = useRef(false);
  const lastSyncedStepsRef = useRef(0);
  const lastPosRef = useRef<{ lat: number; lon: number } | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const motionAttachedRef = useRef(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  const persist = useCallback((next: PersistedState) => {
    setState(next);
    savePersisted(next);
  }, []);

  // Sync to server (debounced) + handle award
  const syncToServer = useCallback(async (steps: number, meters: number) => {
    if (!userId) return;
    try {
      const { data, error } = await supabase.rpc("record_step_progress" as any, {
        p_steps: Math.floor(steps),
        p_gps_displacement_meters: Math.floor(meters),
        p_timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Africa/Nairobi",
      });
      if (error) return;
      const result = data as any;
      if (result?.just_awarded) {
        setJustAwarded(true);
        const next = { ...stateRef.current, awarded: true };
        persist(next);
      } else if (result?.verified) {
        const next = { ...stateRef.current, awarded: true };
        persist(next);
      }
    } catch {}
  }, [userId, persist]);

  // Motion handler — peak detection on |a|
  const handleMotion = useCallback((event: DeviceMotionEvent) => {
    const acc = event.accelerationIncludingGravity || event.acceleration;
    if (!acc || acc.x == null || acc.y == null || acc.z == null) return;
    const mag = Math.sqrt(acc.x * acc.x + acc.y * acc.y + acc.z * acc.z);
    const now = Date.now();

    if (mag > PEAK_THRESHOLD && lastMagRef.current <= PEAK_THRESHOLD) {
      risingRef.current = true;
    }
    if (risingRef.current && mag < lastMagRef.current) {
      // peak detected on previous sample
      risingRef.current = false;
      const since = now - lastStepAtRef.current;
      if (since >= MIN_STEP_INTERVAL_MS && since <= MAX_STEP_INTERVAL_MS * 30) {
        lastStepAtRef.current = now;
        const next: PersistedState = {
          ...stateRef.current,
          date: todayKey(),
          steps: stateRef.current.steps + 1,
        };
        // Reset on day rollover
        if (next.date !== stateRef.current.date) {
          next.steps = 1;
          next.gpsMeters = 0;
          next.awarded = false;
        }
        persist(next);
      } else if (lastStepAtRef.current === 0) {
        lastStepAtRef.current = now;
      }
    }
    lastMagRef.current = mag;
  }, [persist]);

  const handlePosition = useCallback((pos: GeolocationPosition) => {
    const { latitude, longitude, accuracy } = pos.coords;
    if (accuracy > 60) return; // ignore noisy fixes
    const prev = lastPosRef.current;
    if (prev) {
      const d = haversineMeters(prev.lat, prev.lon, latitude, longitude);
      // Reasonable walking step: 2m–80m between updates
      if (d >= 2 && d <= 80) {
        const next: PersistedState = {
          ...stateRef.current,
          date: todayKey(),
          gpsMeters: stateRef.current.gpsMeters + d,
        };
        if (next.date !== stateRef.current.date) {
          next.steps = 0;
          next.gpsMeters = d;
          next.awarded = false;
        }
        persist(next);
      }
    }
    lastPosRef.current = { lat: latitude, lon: longitude };
  }, [persist]);

  const attachListeners = useCallback(() => {
    if (motionAttachedRef.current) return;
    window.addEventListener("devicemotion", handleMotion);
    motionAttachedRef.current = true;

    if ("geolocation" in navigator && watchIdRef.current == null) {
      try {
        watchIdRef.current = navigator.geolocation.watchPosition(
          handlePosition,
          () => {},
          { enableHighAccuracy: true, maximumAge: 10_000, timeout: 20_000 }
        );
      } catch {}
    }
  }, [handleMotion, handlePosition]);

  const requestPermission = useCallback(async () => {
    setPermissionState("requesting");
    const DM = (window as any).DeviceMotionEvent;
    if (!DM) {
      setPermissionState("unsupported");
      return;
    }
    try {
      if (typeof DM.requestPermission === "function") {
        const res = await DM.requestPermission();
        if (res !== "granted") {
          setPermissionState("denied");
          return;
        }
      }
      attachListeners();
      setPermissionState("granted");
    } catch {
      setPermissionState("denied");
    }
  }, [attachListeners]);

  // Auto-attach on Android / non-iOS where no permission prompt is required
  useEffect(() => {
    const DM = (window as any).DeviceMotionEvent;
    if (!DM) {
      setPermissionState("unsupported");
      return;
    }
    if (typeof DM.requestPermission !== "function") {
      attachListeners();
      setPermissionState("granted");
    }
    return () => {
      if (motionAttachedRef.current) {
        window.removeEventListener("devicemotion", handleMotion);
        motionAttachedRef.current = false;
      }
      if (watchIdRef.current != null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [attachListeners, handleMotion]);

  // Day rollover watcher (in case page stays open past midnight)
  useEffect(() => {
    const id = setInterval(() => {
      const today = todayKey();
      if (stateRef.current.date !== today) {
        persist({ date: today, steps: 0, gpsMeters: 0, awarded: false });
        lastSyncedStepsRef.current = 0;
      }
    }, 60_000);
    return () => clearInterval(id);
  }, [persist]);

  // Periodically sync to server (every ~25 steps or every 30s)
  useEffect(() => {
    if (!userId) return;
    const id = setInterval(() => {
      const s = stateRef.current;
      if (s.steps === 0) return;
      if (s.awarded && s.steps - lastSyncedStepsRef.current < 100) return;
      if (s.steps - lastSyncedStepsRef.current >= 25 || (s.steps >= STEP_GOAL && !s.awarded)) {
        lastSyncedStepsRef.current = s.steps;
        syncToServer(s.steps, s.gpsMeters);
      }
    }, 30_000);
    return () => clearInterval(id);
  }, [userId, syncToServer]);

  // Trigger sync immediately when crossing the goal threshold
  useEffect(() => {
    if (state.steps >= STEP_GOAL && !state.awarded) {
      syncToServer(state.steps, state.gpsMeters);
    }
  }, [state.steps, state.gpsMeters, state.awarded, syncToServer]);

  return {
    steps: state.steps,
    goal: STEP_GOAL,
    gpsMeters: state.gpsMeters,
    minGpsMeters: MIN_GPS_METERS,
    awarded: state.awarded,
    justAwarded,
    permissionState,
    requestPermission,
    acknowledgeAward: () => setJustAwarded(false),
  };
};
