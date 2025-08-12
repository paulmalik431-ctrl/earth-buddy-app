import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

async function sha256Hex(input: string) {
  const buf = new TextEncoder().encode(input);
  const hash = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing Authorization header" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Not authenticated" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const uid = user.id;

    const body = await req.json().catch(() => ({}));
    const device_key: string | undefined = body.device_key;
    const fingerprint: string | undefined = body.fingerprint;
    const root_flag: boolean = Boolean(body.root_flag);
    const emulator_flag: boolean = Boolean(body.emulator_flag);

    if (!device_key) {
      return new Response(JSON.stringify({ error: "device_key is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Ensure device exists for this user (and not bound to another user)
    const { data: existingDevice } = await supabase
      .from("devices")
      .select("id, user_id")
      .eq("device_key", device_key)
      .maybeSingle();

    if (existingDevice && existingDevice.user_id !== uid) {
      return new Response(
        JSON.stringify({ error: "Device already linked to another account" }),
        { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let deviceId = existingDevice?.id as string | undefined;
    if (!deviceId) {
      const { data: newDevice, error: devErr } = await supabase
        .from("devices")
        .insert({ user_id: uid, device_key, fingerprint, root_flag, emulator_flag })
        .select("id")
        .single();
      if (devErr) {
        return new Response(JSON.stringify({ error: devErr.message }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      deviceId = newDevice.id;
    } else {
      // Update fingerprint/flags if provided
      await supabase
        .from("devices")
        .update({ fingerprint, root_flag, emulator_flag })
        .eq("id", deviceId);
    }

    // Prevent starting if an active session exists
    const { data: activeSession } = await supabase
      .from("mining_sessions")
      .select("id, started_at, ends_at, streak_day")
      .eq("user_id", uid)
      .eq("status", "active")
      .maybeSingle();

    if (activeSession) {
      return new Response(
        JSON.stringify({
          error: "Active session exists",
          session: activeSession,
        }),
        { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get config
    const { data: cfg, error: cfgErr } = await supabase
      .from("mining_configs")
      .select("base_rate_per_hour, session_length_hours, streak_step_pct, streak_cap_pct, seasonal_multiplier")
      .order("created_at", { ascending: false })
      .limit(1)
      .single();
    if (cfgErr || !cfg) {
      return new Response(JSON.stringify({ error: "Config not found" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Determine streak (simple rule: last ended within 24h)
    const { data: lastEnded } = await supabase
      .from("mining_sessions")
      .select("finished_at, streak_day")
      .eq("user_id", uid)
      .eq("status", "ended")
      .order("finished_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    let streak_day = 1;
    if (lastEnded?.finished_at) {
      const finishedAt = new Date(lastEnded.finished_at);
      const hoursSince = (Date.now() - finishedAt.getTime()) / 36e5;
      if (hoursSince <= 24) streak_day = (lastEnded.streak_day || 1) + 1;
    }

    // Prepare session token and hash
    const token = crypto.randomUUID() + "_" + crypto.getRandomValues(new Uint32Array(1))[0].toString(16);
    const tokenHash = await sha256Hex(token);

    // Insert session (ends_at set by trigger), store only hash
    const { data: session, error: sessErr } = await supabase
      .from("mining_sessions")
      .insert({
        user_id: uid,
        device_id: deviceId,
        session_token_hash: tokenHash,
        streak_day,
        boost_multiplier: 1,
      })
      .select("id, started_at, ends_at, streak_day, boost_multiplier")
      .single();
    if (sessErr) {
      return new Response(JSON.stringify({ error: sessErr.message }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Ensure balance row exists
    await supabase.from("eco_balances").upsert({ user_id: uid }, { onConflict: "user_id", ignoreDuplicates: true });

    const streakMult = 1 + Math.min(streak_day * Number(cfg.streak_step_pct), Number(cfg.streak_cap_pct));
    const effectiveMultiplier = streakMult * Number(cfg.seasonal_multiplier);
    const effectiveRatePerHour = Number(cfg.base_rate_per_hour) * effectiveMultiplier;

    return new Response(
      JSON.stringify({
        session_token: token,
        session: session,
        base_rate_per_hour: Number(cfg.base_rate_per_hour),
        effective_multiplier: effectiveMultiplier,
        effective_rate_per_hour: effectiveRatePerHour,
        session_length_hours: Number(cfg.session_length_hours),
      }),
      { status: 201, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
