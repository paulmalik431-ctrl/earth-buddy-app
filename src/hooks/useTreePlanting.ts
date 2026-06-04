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

const sha256Hex = async (file: File | Blob): Promise<string> => {
  await new Promise((r) => setTimeout(r, 0));
  const buf = await file.arrayBuffer();
  const hash = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
};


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

  const submitPlanting = useCallback(
    async (lat: number, lng: number, file: File): Promise<{ ecoin_awarded: number; planting_id: string }> => {
      setSubmitting(true);
      setError(null);
      try {
        const { data: sess } = await supabase.auth.getSession();
        const uid = sess?.session?.user?.id;
        if (!uid) throw new Error("Not authenticated");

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

        // Viral loop: auto-post to EcoHub (non-critical)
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

        await refresh();
        return data as { ecoin_awarded: number; planting_id: string };

      } catch (e: any) {
        const msg = e?.message ?? "Failed to submit planting";
        setError(msg);
        throw new Error(msg);
      } finally {
        setSubmitting(false);
      }
    },
    [refresh]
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
    refresh,
    captureLocation,
    submitPlanting,
    submitFollowup,
  };
};
