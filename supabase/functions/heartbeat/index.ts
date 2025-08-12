import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

type Cfg = {
  base_rate_per_hour: number;
  streak_step_pct: number;
  streak_cap_pct: number;
  seasonal_multiplier: number;
};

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

    const body = await req.json().catch(() => ({}));
    const token: string | undefined = body.session_token;
    if (!token) {
      return new Response(JSON.stringify({ error: "session_token is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return new Response(JSON.stringify({ error: "Not authenticated" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const uid = user.id;

    // Load session
    const { data: session, error: sessErr } = await supabase
      .from("mining_sessions")
      .select("id, user_id, status, started_at, ends_at, last_heartbeat, boost_multiplier, streak_day, earned_points")
      .eq("session_token", token)
      .eq("user_id", uid)
      .maybeSingle();
    if (sessErr || !session) {
      return new Response(JSON.stringify({ error: "Session not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (session.status !== "active") {
      return new Response(JSON.stringify({ status: session.status, earned_points: session.earned_points }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Load config
    const { data: cfg } = await supabase
      .from("mining_configs")
      .select("base_rate_per_hour, streak_step_pct, streak_cap_pct, seasonal_multiplier")
      .order("created_at", { ascending: false })
      .limit(1)
      .single();
    const config = (cfg || {}) as Partial<Cfg>;

    const now = new Date();
    const lastHb = new Date(session.last_heartbeat as unknown as string);
    const endAt = new Date(session.ends_at as unknown as string);

    const from = lastHb.getTime();
    const to = Math.min(now.getTime(), endAt.getTime());
    if (to <= from) {
      return new Response(JSON.stringify({ no_change: true, earned_points: session.earned_points }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const elapsedHours = (to - from) / 36e5;
    const base = Number(config.base_rate_per_hour || 10);
    const streakMult = 1 + Math.min(
      (session.streak_day || 1) * Number(config.streak_step_pct || 0.05),
      Number(config.streak_cap_pct || 0.5)
    );
    const totalMult = streakMult * Number(config.seasonal_multiplier || 1) * Number(session.boost_multiplier || 1);
    const pointsToAdd = elapsedHours * base * totalMult;

    const newEarned = Number(session.earned_points) + pointsToAdd;

    // Update session
    const updates: any = { last_heartbeat: new Date(to).toISOString(), earned_points: newEarned };
    if (to >= endAt.getTime()) {
      updates.status = "ended";
      updates.finished_at = new Date(to).toISOString();
    }

    const { error: updErr } = await supabase
      .from("mining_sessions")
      .update(updates)
      .eq("id", session.id);
    if (updErr) {
      return new Response(JSON.stringify({ error: updErr.message }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Ensure balance exists then update (simple read-modify-write)
    await supabase.from("eco_balances").upsert({ user_id: uid }, { onConflict: "user_id", ignoreDuplicates: true });
    const { data: bal } = await supabase
      .from("eco_balances")
      .select("balance_points, lifetime_points")
      .eq("user_id", uid)
      .single();
    const newBalance = Number(bal?.balance_points || 0) + pointsToAdd;
    const newLifetime = Number(bal?.lifetime_points || 0) + pointsToAdd;

    await supabase
      .from("eco_balances")
      .update({ balance_points: newBalance, lifetime_points: newLifetime })
      .eq("user_id", uid);

    await supabase
      .from("eco_ledger")
      .insert({ user_id: uid, session_id: session.id, type: "earn", amount: pointsToAdd, meta: { reason: "heartbeat" } });

    return new Response(
      JSON.stringify({
        added_points: pointsToAdd,
        earned_points_session: newEarned,
        balance_points: newBalance,
        status: updates.status || "active",
        next_heartbeat_after_ms: 30000,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
