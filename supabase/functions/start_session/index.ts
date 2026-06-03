import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts'

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const StartSessionSchema = z.object({
  device_key: z.string().min(1).max(255),
  fingerprint: z.string().max(1000).optional(),
  root_flag: z.boolean().optional(),
  emulator_flag: z.boolean().optional(),
  session_number: z.union([z.literal(1), z.literal(2)]).optional().default(1),
})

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
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Auth-only client to identify the caller
    const supabaseAuth = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    // Admin client for all server-authoritative operations (bypasses RLS)
    const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const { data: { user }, error: userError } = await supabaseAuth.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Not authenticated" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const uid = user.id;

    // Per-user advisory lock
    const { data: lockAcquired, error: lockErr } = await supabaseAdmin
      .rpc('try_lock_user_session', { p_user_id: uid });
    if (lockErr || !lockAcquired) {
      return new Response(
        JSON.stringify({ error: 'Session start already in progress. Please wait.' }),
        { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let validatedInput;
    try {
      const body = await req.json().catch(() => ({}));
      validatedInput = StartSessionSchema.parse(body);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return new Response(
          JSON.stringify({ error: 'Invalid request parameters', details: error.errors }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      return new Response(JSON.stringify({ error: "Invalid request body" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { device_key, fingerprint, root_flag = false, emulator_flag = false, session_number = 1 } = validatedInput;

    // Device upsert — scoped per user (device_key is unique per install on the client)
    const { data: upsertedDevice, error: deviceErr } = await supabaseAdmin
      .from("devices")
      .upsert(
        {
          user_id: uid,
          device_key,
          fingerprint,
          root_flag,
          emulator_flag,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "device_key", ignoreDuplicates: false }
      )
      .select("id")
      .single();

    if (deviceErr || !upsertedDevice) {
      console.error('[start_session] Device register error:', deviceErr);
      return new Response(
        JSON.stringify({ error: "Failed to register device" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    const deviceId = upsertedDevice.id;

    // FIX: use admin client for config — RLS policy on mining_configs calls
    // has_role() which the authenticated role cannot EXECUTE, returning 42501.
    const { data: cfg, error: cfgErr } = await supabaseAdmin
      .from("mining_configs")
      .select("base_rate_per_hour, session_length_hours, streak_step_pct, streak_cap_pct, seasonal_multiplier, emission_year")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (cfgErr || !cfg) {
      console.error('[start_session] Config error:', cfgErr);
      return new Response(JSON.stringify({
        error: "Earning configuration is unavailable",
      }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Dynamic emission schedule
    const E1 = 200_600_000_000; // Year 1 annual pool
    const HALVING = 0.70;
    const emissionYear = (cfg as any).emission_year || 1;

    // Annual pool for current year
    const annualPool = E1 * Math.pow(HALVING, emissionYear - 1);

    // Daily pool
    const dailyPool = annualPool / 365;

    // Get today's active user count
    const { count: activeUsers } = await supabaseAdmin
      .from('mining_sessions')
      .select('user_id', { count: 'exact', head: true })
      .eq('status', 'active');

    // Per-user hourly rate
    const effectiveUsers = Math.max(activeUsers || 1, 1000);
    const dailyRatePerUser = dailyPool / effectiveUsers;
    const base = dailyRatePerUser / 24; // per hour

    const token = crypto.randomUUID() + "_" + crypto.getRandomValues(new Uint32Array(1))[0].toString(16);
    const tokenHash = await sha256Hex(token);

    const now = new Date();
    const endsAt = new Date(now.getTime() + cfg.session_length_hours * 60 * 60 * 1000);
    const today = now.toISOString().split('T')[0];

    // Existing active session?
    const { data: existingSession } = await supabaseAdmin
      .from("mining_sessions")
      .select("id, started_at, ends_at, streak_day, boost_multiplier, status, mining_session_number, earned_points")
      .eq("user_id", uid)
      .eq("status", "active")
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existingSession) {
      const sessionEndsAt = new Date(existingSession.ends_at).getTime();
      if (sessionEndsAt > now.getTime()) {
        // Resume — issue fresh token
        const freshToken = crypto.randomUUID() + "_" +
          crypto.getRandomValues(new Uint32Array(1))[0].toString(16);
        const freshHash = await sha256Hex(freshToken);

        const { error: updateHashErr } = await supabaseAdmin
          .from("mining_sessions")
          .update({ session_token_hash: freshHash })
          .eq("id", existingSession.id);

        if (updateHashErr) {
          console.error('[start_session] Resume error:', updateHashErr);
          return new Response(
            JSON.stringify({ error: "Failed to resume session" }),
            { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Keep user_mining_status fresh on resume
        await supabaseAdmin.from('user_mining_status').upsert({
          user_id: uid,
          mining_session_number: existingSession.mining_session_number || 1,
          mining_session_started_at: existingSession.started_at,
          mining_session_ends_at: existingSession.ends_at,
          mining_day_anchor_date: today,
          is_mining: true,
          last_activity_at: now.toISOString(),
        }, { onConflict: 'user_id' });

        const streakMult = 1 + Math.min(
          existingSession.streak_day * Number(cfg.streak_step_pct),
          Number(cfg.streak_cap_pct)
        );
        const effectiveMultiplier = streakMult * Number(cfg.seasonal_multiplier);
        const effectiveRatePerHour = Number(cfg.base_rate_per_hour) * effectiveMultiplier;

        return new Response(
          JSON.stringify({
            session_token: freshToken,
            session: existingSession,
            base_rate_per_hour: Number(cfg.base_rate_per_hour),
            effective_multiplier: effectiveMultiplier,
            effective_rate_per_hour: effectiveRatePerHour,
            session_length_hours: Number(cfg.session_length_hours),
            resumed: true,
          }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      } else {
        await supabaseAdmin
          .from("mining_sessions")
          .update({ status: "expired", finished_at: now.toISOString() })
          .eq("id", existingSession.id);
      }
    }

    // First session?
    const { count: sessionCount } = await supabaseAdmin
      .from("mining_sessions")
      .select("id", { count: 'exact', head: true })
      .eq("user_id", uid);
    const isFirstSession = (sessionCount || 0) === 0;

    // Look up current streak day so multiplier is correct from day 1 of session.
    // Use the auth-scoped client so auth.uid() resolves to the caller.
    let currentStreakDay = 1;
    try {
      const { data: streakData } = await supabaseAuth.rpc(
        'streak_status_simple' as any,
        { p_timezone: 'UTC' }
      );
      const sd = (streakData as any)?.current_streak_days;
      if (typeof sd === 'number' && sd > 0) currentStreakDay = sd;
    } catch (e) {
      console.warn('[start_session] streak lookup failed:', e);
    }

    // Create new session
    const { data: session, error: sessErr } = await supabaseAdmin
      .from("mining_sessions")
      .insert({
        user_id: uid,
        device_id: deviceId,
        session_token_hash: tokenHash,
        started_at: now.toISOString(),
        ends_at: endsAt.toISOString(),
        streak_day: currentStreakDay,
        boost_multiplier: 1,
        status: 'active',
        mining_session_number: session_number,
      })
      .select("id, started_at, ends_at, streak_day, boost_multiplier, status, mining_session_number, earned_points")
      .single();

    if (sessErr || !session) {
      console.error('[start_session] Create session error:', sessErr);
      return new Response(JSON.stringify({ error: 'Failed to create session' }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Server-authoritative user_mining_status update
    await supabaseAdmin.from('user_mining_status').upsert({
      user_id: uid,
      mining_session_number: session_number,
      mining_session_started_at: session.started_at,
      mining_session_ends_at: session.ends_at,
      mining_day_anchor_date: today,
      is_mining: true,
      last_activity_at: now.toISOString(),
    }, { onConflict: 'user_id' });

    const streakMult = 1 + Math.min(currentStreakDay * Number(cfg.streak_step_pct), Number(cfg.streak_cap_pct));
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
        is_first_session: isFirstSession,
      }),
      { status: 201, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("start_session error:", e);
    console.error('[start_session] Fatal:', e);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
