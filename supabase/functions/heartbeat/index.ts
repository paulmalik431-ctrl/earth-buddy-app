import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts'

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Input validation schema
const SessionTokenSchema = z.object({
  session_token: z.string().min(10).max(500)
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

    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });

    // Validate input
    let validatedInput
    try {
      const body = await req.json().catch(() => ({}));
      validatedInput = SessionTokenSchema.parse(body)
    } catch (error) {
      if (error instanceof z.ZodError) {
        return new Response(
          JSON.stringify({ 
            error: 'Invalid request parameters',
            details: error.errors 
          }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        )
      }
      return new Response(JSON.stringify({ error: "Invalid request body" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    
    const { session_token: token } = validatedInput

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return new Response(JSON.stringify({ error: "Not authenticated" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const uid = user.id;

    const tokenHash = await sha256Hex(token);

    // Try token hash first (normal flow)
    let { data: session, error: sessErr } = await supabase
      .from("mining_sessions")
      .select("id, user_id, status, started_at, ends_at, last_heartbeat, boost_multiplier, streak_day, earned_points")
      .eq("session_token_hash", tokenHash)
      .eq("user_id", uid)
      .maybeSingle();

    // Fallback: token might actually be a session UUID (resume after reinstall)
    if (!session && token.match(/^[0-9a-f-]{36}$/i)) {
      const { data: sessionById } = await supabase
        .from("mining_sessions")
        .select("id, user_id, status, started_at, ends_at, last_heartbeat, boost_multiplier, streak_day, earned_points")
        .eq("id", token)
        .eq("user_id", uid)
        .maybeSingle();
      session = sessionById;
    }

    if (!session) {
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

    // Load config - base_rate_per_hour should be 0.004166666666666667 (0.1 ECO / 24 hours)
    // This ensures 10 consecutive days = 1.0 ECO from base mining
    const { data: cfg } = await supabase
      .from("mining_configs")
      .select("base_rate_per_hour, streak_step_pct, streak_cap_pct, seasonal_multiplier")
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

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
    const base = Number(cfg?.base_rate_per_hour ?? 10);
    const streakMult = 1 + Math.min(
      (session.streak_day || 1) * Number(cfg?.streak_step_pct ?? 0.05),
      Number(cfg?.streak_cap_pct ?? 0.5)
    );
    const totalMult = streakMult * Number(cfg?.seasonal_multiplier ?? 1) * Number(session.boost_multiplier || 1);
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
      console.error('[heartbeat] Update error:', updErr);
      return new Response(JSON.stringify({ error: "Failed to update session" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Atomically update balance using RPC to prevent race conditions
    const { error: balanceError } = await supabase.rpc('increment_balance', {
      p_user_id: uid,
      p_amount: pointsToAdd
    });

    if (balanceError) {
      console.error('Balance update error:', balanceError);
    }

    // Get updated balance for response
    const { data: bal } = await supabase
      .from("eco_balances")
      .select("balance_points")
      .eq("user_id", uid)
      .single();
    const newBalance = Number(bal?.balance_points || 0);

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
    console.error('[heartbeat] Fatal:', e);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
