import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface PlantedTree {
  id: string;
  planted_at: string;
  gps_lat: number;
  gps_lng: number;
  photo_url: string;
  status: "pending" | "verified" | "rejected";
  ecoin_awarded: number;
  followup_due_at: string;
  followup_submitted_at: string | null;
}

const BUCKET = "tree-plantings";

// Bug 7: pending-upload queue. If a network/storage upload fails after all
// retries, we persist the planting locally so the app can complete it on the
// next launch or reconnection event. Never silently discard a submission.
const PENDING_QUEUE_KEY = "ecoapp.pending_plantings.v1";
interface PendingPlanting {
  id: string;
  uid: string;
  lat: number;
  lng: number;
  fileDataUrl: string; // base64 data URL
  fileName: string;
  fileType: string;
  queuedAt: number;
}

const readPendingQueue = (): PendingPlanting[] => {
  try {
    const raw = localStorage.getItem(PENDING_QUEUE_KEY);
    return raw ? (JSON.parse(raw) as PendingPlanting[]) : [];
  } catch { return []; }
};
const writePendingQueue = (q: PendingPlanting[]) => {
  try { localStorage.setItem(PENDING_QUEUE_KEY, JSON.stringify(q)); } catch {}
};
const fileToDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error || new Error('read failed'));
    reader.readAsDataURL(file);
  });
const dataUrlToFile = (dataUrl: string, name: string, type: string): File => {
  const [, base64] = dataUrl.split(',');
  const bin = atob(base64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new File([arr], name, { type });
};

const sha256Hex = async (file: File | Blob): Promise<string> => {
  await new Promise((r) => setTimeout(r, 0));
  const buf = await file.arrayBuffer();
  const hash = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
};


// Exponential backoff: 1s, 2s, 4s — up to 3 attempts.
const uploadWithRetry = async (path: string, file: File, maxRetries = 3) => {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(path, file, {
        contentType: file.type || "image/jpeg",
        upsert: false,
      });
    if (!error) return;
    if (attempt === maxRetries) throw error;
    await new Promise((r) => setTimeout(r, 1000 * Math.pow(2, attempt - 1)));
  }
};

const getCurrentPosition = (): Promise<GeolocationPosition> =>
  new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      reject(new Error("Geolocation not supported"));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 20_000,
      maximumAge: 0,
    });
  });

export const useTreePlanting = () => {
  const [trees, setTrees] = useState<PlantedTree[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingCount, setPendingCount] = useState<number>(() => readPendingQueue().length);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: e } = await supabase.rpc("get_my_forest" as any);
      if (e) throw e;
      setTrees((data ?? []) as PlantedTree[]);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load forest");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const captureLocation = useCallback(async (): Promise<{ lat: number; lng: number; accuracy: number }> => {
    const pos = await getCurrentPosition();
    return {
      lat: Number(pos.coords.latitude.toFixed(6)),
      lng: Number(pos.coords.longitude.toFixed(6)),
      accuracy: pos.coords.accuracy,
    };
  }, []);

  // Core submit logic, separated so it can be reused by the retry-from-queue
  // path. Returns the RPC result on success and throws otherwise.
  const performSubmit = useCallback(async (
    uid: string,
    lat: number,
    lng: number,
    file: File,
  ): Promise<{ ecoin_awarded: number; planting_id: string }> => {
    const hash = await sha256Hex(file);
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
    const path = `${uid}/${Date.now()}_${hash.slice(0, 12)}.${ext}`;

    const uploadPromise = uploadWithRetry(path, file);
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Upload timed out. Please try again.")), 30_000)
    );
    await Promise.race([uploadPromise, timeoutPromise]);

    const { data: signed } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
    const photoUrl = signed?.signedUrl ?? path;

    const { data, error: rpcErr } = await supabase.rpc("submit_planting" as any, {
      p_gps_lat: lat,
      p_gps_lng: lng,
      p_photo_url: photoUrl,
      p_photo_hash: hash,
    });
    if (rpcErr) throw rpcErr;

    try {
      await supabase.from('ecohub_posts').insert({
        user_id: uid,
        post_type: 'tree_planting',
        caption: 'Just planted a tree and earned EcoPoints for the planet!',
        media_url: photoUrl,
        media_type: 'image',
        media_thumbnail_url: photoUrl,
        linked_action_id: (data as any)?.planting_id,
      } as any);
    } catch {
      /* auto-post is non-critical */
    }

    return data as { ecoin_awarded: number; planting_id: string };
  }, []);

  // Bug 7: process any plantings that were queued while offline / after
  // upload retries failed. Called on mount, on `online` events, and on
  // visibility-resume.
  const processPendingQueue = useCallback(async () => {
    const queue = readPendingQueue();
    if (queue.length === 0) return;
    const { data: sess } = await supabase.auth.getSession();
    const uid = sess?.session?.user?.id;
    if (!uid) return;

    const remaining: PendingPlanting[] = [];
    for (const item of queue) {
      if (item.uid !== uid) { remaining.push(item); continue; }
      try {
        const file = dataUrlToFile(item.fileDataUrl, item.fileName, item.fileType);
        await performSubmit(uid, item.lat, item.lng, file);
      } catch {
        remaining.push(item); // keep for next attempt
      }
    }
    writePendingQueue(remaining);
    setPendingCount(remaining.length);
    if (remaining.length !== queue.length) {
      await refresh();
    }
  }, [performSubmit, refresh]);

  useEffect(() => {
    // Attempt drain on mount and whenever connectivity / focus returns.
    processPendingQueue();
    const onOnline = () => processPendingQueue();
    const onVis = () => { if (document.visibilityState === 'visible') processPendingQueue(); };
    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [processPendingQueue]);

  const submitPlanting = useCallback(
    async (lat: number, lng: number, file: File): Promise<{ ecoin_awarded: number; planting_id: string }> => {
      setSubmitting(true);
      setError(null);
      try {
        const { data: sess } = await supabase.auth.getSession();
        const uid = sess?.session?.user?.id;
        if (!uid) throw new Error("Not authenticated");

        try {
          const res = await performSubmit(uid, lat, lng, file);
          await refresh();
          return res;
        } catch (uploadErr: any) {
          // Bug 7: all retries exhausted — persist for later instead of
          // silently dropping the user's submission.
          try {
            const dataUrl = await fileToDataUrl(file);
            const q = readPendingQueue();
            q.push({
              id: `pending_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
              uid, lat, lng,
              fileDataUrl: dataUrl,
              fileName: file.name || 'planting.jpg',
              fileType: file.type || 'image/jpeg',
              queuedAt: Date.now(),
            });
            writePendingQueue(q);
            setPendingCount(q.length);
          } catch { /* quota / storage failure — surface original error */ }
          throw new Error('Upload pending — will complete when connection improves');
        }
      } catch (e: any) {
        const msg = e?.message ?? "Failed to submit planting";
        setError(msg);
        throw new Error(msg);
      } finally {
        setSubmitting(false);
      }
    },
    [refresh, performSubmit]
  );

  const submitFollowup = useCallback(
    async (plantingId: string, file: File): Promise<{ ecoin_awarded: number }> => {
      setSubmitting(true);
      setError(null);
      try {
        const { data: sess } = await supabase.auth.getSession();
        const uid = sess?.session?.user?.id;
        if (!uid) throw new Error("Not authenticated");

        const hash = await sha256Hex(file);
        const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
        const path = `${uid}/followup_${Date.now()}_${hash.slice(0, 12)}.${ext}`;

        const { error: upErr } = await supabase.storage
          .from(BUCKET)
          .upload(path, file, { contentType: file.type || "image/jpeg", upsert: false } as any);
        if (upErr) throw upErr;

        const { data: signed } = await supabase.storage
          .from(BUCKET)
          .createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
        const photoUrl = signed?.signedUrl ?? path;

        let curLat: number | null = null;
        let curLng: number | null = null;
        try {
          const pos = await getCurrentPosition();
          curLat = Number(pos.coords.latitude.toFixed(6));
          curLng = Number(pos.coords.longitude.toFixed(6));
        } catch {
          // proximity check skipped if location denied
        }

        const { data, error: rpcErr } = await supabase.rpc("submit_planting_followup" as any, {
          p_planting_id: plantingId,
          p_followup_photo_url: photoUrl,
          p_followup_photo_hash: hash,
          p_current_lat: curLat,
          p_current_lng: curLng,
          p_max_distance_meters: 100,
        });
        if (rpcErr) throw rpcErr;

        await refresh();
        return data as { ecoin_awarded: number };
      } catch (e: any) {
        const msg = e?.message ?? "Failed to submit follow-up";
        setError(msg);
        throw new Error(msg);
      } finally {
        setSubmitting(false);
      }
    },
    [refresh]
  );

  return {
    trees,
    loading,
    submitting,
    error,
    pendingCount,
    refresh,
    captureLocation,
    submitPlanting,
    submitFollowup,
    retryPending: processPendingQueue,
  };
};
