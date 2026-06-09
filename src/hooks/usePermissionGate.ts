/**
 * usePermissionGate — manages the "show explanation card before native prompt" flow.
 *
 * Honors a 24h cooldown when the user picks "Not now" so we never nag.
 * Persists per-permission decisions in localStorage.
 */
import { useCallback, useEffect, useState } from "react";

export type PermissionKind = "location" | "camera" | "notifications";

const STORAGE_PREFIX = "ecoapp.perm.v1.";
const SNOOZE_MS = 24 * 60 * 60 * 1000; // 24h
const GRANTED = "granted";

interface PersistedDecision {
  state: "snoozed" | "granted" | "denied";
  at: number;
}

const storageKey = (k: PermissionKind) => `${STORAGE_PREFIX}${k}`;

const readDecision = (k: PermissionKind): PersistedDecision | null => {
  try {
    const raw = localStorage.getItem(storageKey(k));
    return raw ? (JSON.parse(raw) as PersistedDecision) : null;
  } catch {
    return null;
  }
};

const writeDecision = (k: PermissionKind, d: PersistedDecision) => {
  try {
    localStorage.setItem(storageKey(k), JSON.stringify(d));
  } catch {}
};

/** True if the user snoozed and the 24h window has not elapsed. */
export const isSnoozed = (k: PermissionKind): boolean => {
  const d = readDecision(k);
  if (!d || d.state !== "snoozed") return false;
  return Date.now() - d.at < SNOOZE_MS;
};

/** Cached "granted" memory so we never re-show the explanation card. */
export const wasGranted = (k: PermissionKind): boolean => {
  return readDecision(k)?.state === GRANTED;
};

export const markGranted = (k: PermissionKind) =>
  writeDecision(k, { state: GRANTED, at: Date.now() });

export const markSnoozed = (k: PermissionKind) =>
  writeDecision(k, { state: "snoozed", at: Date.now() });

export const markDenied = (k: PermissionKind) =>
  writeDecision(k, { state: "denied", at: Date.now() });

/** Try the Permissions API to short-circuit if the OS has already granted. */
const queryNative = async (k: PermissionKind): Promise<PermissionState | null> => {
  try {
    if (!("permissions" in navigator)) return null;
    if (k === "location") {
      const r = await navigator.permissions.query({ name: "geolocation" as PermissionName });
      return r.state;
    }
    if (k === "camera") {
      const r = await navigator.permissions.query({ name: "camera" as PermissionName });
      return r.state;
    }
    if (k === "notifications") {
      const r = await navigator.permissions.query({ name: "notifications" as PermissionName });
      return r.state;
    }
  } catch {}
  return null;
};

interface UsePermissionGateResult {
  /** True when the explanation card should be visible. */
  isOpen: boolean;
  /** Open the explanation card unless granted-cache or snooze blocks it. */
  request: () => Promise<void>;
  /** Close the card without changing state (e.g. tap-outside). */
  dismiss: () => void;
  /** User chose "Not now" — snoozes 24h. */
  snooze: () => void;
  /** Triggers the actual native prompt; resolves with outcome. */
  allow: () => Promise<"granted" | "denied">;
  /** Last known outcome. */
  status: "idle" | "granted" | "denied" | "snoozed";
  /** Loading flag while native prompt is in-flight. */
  isAsking: boolean;
}

export const usePermissionGate = (
  kind: PermissionKind,
  /** Optional callback after the user GRANTS the permission. */
  onGranted?: () => void,
): UsePermissionGateResult => {
  const [isOpen, setIsOpen] = useState(false);
  const [isAsking, setIsAsking] = useState(false);
  const [status, setStatus] = useState<UsePermissionGateResult["status"]>("idle");

  // Hydrate cached state on mount + re-check whenever the app returns to
  // foreground (Bug 8 fix). If the user opened OS Settings and toggled the
  // permission on after initially denying, the native state will now be
  // "granted" — we promote that immediately so the UX is correct without
  // requiring an app restart. We never permanently cache "denied".
  useEffect(() => {
    const hydrate = async () => {
      const native = await queryNative(kind);
      if (native === 'granted') {
        markGranted(kind);
        setStatus('granted');
        return;
      }
      if (native === 'denied') {
        // Don't persist denial permanently — keep status reactive.
        setStatus((prev) => (prev === 'granted' ? 'granted' : 'denied'));
        return;
      }
      const d = readDecision(kind);
      if (d?.state === 'granted') setStatus('granted');
      else if (d?.state === 'snoozed' && Date.now() - d.at < SNOOZE_MS) setStatus('snoozed');
      else setStatus('idle');
    };
    hydrate();

    const onVisibility = () => {
      if (document.visibilityState === 'visible') hydrate();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onVisibility);
    };
  }, [kind]);

  const request = useCallback(async () => {
    const native = await queryNative(kind);
    if (native === "granted") {
      markGranted(kind);
      setStatus("granted");
      onGranted?.();
      return;
    }
    if (wasGranted(kind) && native === "denied") {
      markDenied(kind);
      setStatus("denied");
    }
    if (isSnoozed(kind)) {
      setStatus("snoozed");
      return;
    }
    setIsOpen(true);
  }, [kind, onGranted]);

  const dismiss = useCallback(() => setIsOpen(false), []);

  const snooze = useCallback(() => {
    markSnoozed(kind);
    setStatus("snoozed");
    setIsOpen(false);
  }, [kind]);

  const allow = useCallback(async (): Promise<"granted" | "denied"> => {
    setIsAsking(true);
    try {
      let outcome: "granted" | "denied" = "denied";

      if (kind === "location") {
        outcome = await new Promise<"granted" | "denied">((resolve) => {
          if (!("geolocation" in navigator)) return resolve("denied");
          navigator.geolocation.getCurrentPosition(
            () => resolve("granted"),
            () => resolve("denied"),
            { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 },
          );
        });
      } else if (kind === "camera") {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: "environment" },
            audio: false,
          });
          // Stop tracks immediately — we just needed the prompt.
          stream.getTracks().forEach((t) => t.stop());
          outcome = "granted";
        } catch {
          outcome = "denied";
        }
      } else if (kind === "notifications") {
        // Native wrapper takes care of native prompts; for web we use the browser API.
        try {
          if (typeof Notification === "undefined") {
            outcome = "denied";
          } else {
            const r = await Notification.requestPermission();
            outcome = r === "granted" ? "granted" : "denied";
          }
        } catch {
          outcome = "denied";
        }
        // Best-effort: trigger Median/OneSignal native registration if present
        try {
          const median = (window as any).median;
          if (median?.onesignal?.register) median.onesignal.register();
        } catch {}
      }

      if (outcome === "granted") {
        markGranted(kind);
        setStatus("granted");
        setIsOpen(false);
        onGranted?.();
      } else {
        markDenied(kind);
        setStatus("denied");
        // keep card open so user sees the "you can enable later" guidance
      }
      return outcome;
    } finally {
      setIsAsking(false);
    }
  }, [kind, onGranted]);

  return { isOpen, request, dismiss, snooze, allow, status, isAsking };
};

/**
 * Open the device/app settings page. Best-effort across web + Median wrapper.
 *
 * NOTE: Previously this fell back to `window.open("app-settings:", "_self")`
 * on web — Android Chrome interprets that unknown scheme as an intent and
 * shows a system "App not installed" toast, which made users think the
 * notification feature was broken. We now show clear in-app guidance
 * instead and only call native settings when the Median bridge is present.
 */
export const openDeviceSettings = async () => {
  try {
    const median = (window as any).median;
    if (median?.appsettings?.open) {
      median.appsettings.open();
      return;
    }
  } catch {}

  // Web / browser preview fallback — give the user a helpful message
  // instead of triggering Android's "App not installed" intent error.
  try {
    const { toast } = await import("sonner");
    const ua = typeof navigator !== "undefined" ? navigator.userAgent.toLowerCase() : "";
    const isIOS = /iphone|ipad|ipod/.test(ua);
    const message = isIOS
      ? "Open iOS Settings → Notifications → Eco App to enable notifications."
      : "Open your browser site settings to allow notifications for Eco App.";
    toast.message("Enable notifications", { description: message, duration: 6000 });
  } catch {}
};
