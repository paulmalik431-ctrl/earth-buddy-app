import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts'

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Input validation schema
const StartSessionSchema = z.object({
  device_key: z.string().min(1).max(255),
  fingerprint: z.string().max(1000).optional(),
  root_flag: z.boolean().optional(),
  emulator_flag: z.boolean().optional()
})

async function sha256Hex(input: string) {
  const buf = new TextEncoder().encode(input);
  const hash = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  console.log("Starting start_session function");
  
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log("Processing start_session request");
    
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      console.log("Missing Authorization header");
      return new Response(JSON.stringify({ error: "Missing Authorization header" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
    console.log("Environment variables loaded");

    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();
    if (userError || !user) {
      console.log("Authentication failed:", userError);
      return new Response(JSON.stringify({ error: "Not authenticated" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const uid = user.id;
    console.log("User authenticated:", uid);

    // Validate input
    let validatedInput
    try {
      const body = await req.json().catch(() => ({}));
      console.log("Request body:", body);
      validatedInput = StartSessionSchema.parse(body)
    } catch (error) {
      if (error instanceof z.ZodError) {
        console.error('Validation error:', error.errors)
        return new Response(
          JSON.stringify({ 
            error: 'Invalid request parameters',
            details: error.errors 
          }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        )
      }
      console.error("Failed to parse request body:", error)
      return new Response(JSON.stringify({ error: "Invalid request body" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    
    const { device_key, fingerprint, root_flag = false, emulator_flag = false } = validatedInput

    console.log("Creating session for device:", device_key);
    
    // Create or get device record using upsert to handle unique constraint
    console.log("Upserting device record for device_key:", device_key);
    let deviceId: string;
    
    // Use upsert to handle the unique constraint on device_key
    const { data: upsertedDevice, error: deviceErr } = await supabase
      .from("devices")
      .upsert({
        user_id: uid,
        device_key: device_key,
        fingerprint: fingerprint,
        root_flag: root_flag,
        emulator_flag: emulator_flag,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'device_key',
        ignoreDuplicates: false
      })
      .select("id")
      .single();
    
    if (deviceErr || !upsertedDevice) {
      console.log("Failed to upsert device:", deviceErr);
      
      // Fallback: try to fetch existing device by device_key
      const { data: existingDevice } = await supabase
        .from("devices")
        .select("id, user_id")
        .eq("device_key", device_key)
        .maybeSingle();
      
      if (existingDevice) {
        // Device exists - check if it belongs to this user
        if (existingDevice.user_id !== uid) {
          console.log("Device belongs to another user, updating ownership");
          // Update device to current user
          const { data: updatedDevice, error: updateErr } = await supabase
            .from("devices")
            .update({
              user_id: uid,
              fingerprint: fingerprint,
              root_flag: root_flag,
              emulator_flag: emulator_flag,
              updated_at: new Date().toISOString()
            })
            .eq("device_key", device_key)
            .select("id")
            .single();
          
          if (updateErr || !updatedDevice) {
            console.log("Failed to update device ownership:", updateErr);
            return new Response(JSON.stringify({ error: "Failed to register device" }), {
              status: 500,
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
          }
          deviceId = updatedDevice.id;
        } else {
          deviceId = existingDevice.id;
        }
        console.log("Using existing device:", deviceId);
      } else {
        return new Response(JSON.stringify({ error: "Failed to create device: " + (deviceErr?.message || 'Unknown error') }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    } else {
      deviceId = upsertedDevice.id;
      console.log("Device upserted successfully:", deviceId);
    }
    
    // Get config
    console.log("Fetching mining config");
    const { data: cfg, error: cfgErr } = await supabase
      .from("mining_configs")
      .select("base_rate_per_hour, session_length_hours, streak_step_pct, streak_cap_pct, seasonal_multiplier")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
      
    console.log("Config result:", { cfg, cfgErr });
    
    if (cfgErr || !cfg) {
      console.log("No mining config found");
      return new Response(JSON.stringify({ error: "Mining configuration not found. Please contact support." }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Prepare session token and hash
    const token = crypto.randomUUID() + "_" + crypto.getRandomValues(new Uint32Array(1))[0].toString(16);
    const tokenHash = await sha256Hex(token);
    console.log("Generated token hash");

    const now = new Date();
    const endsAt = new Date(now.getTime() + cfg.session_length_hours * 60 * 60 * 1000);
    
    // Check for existing active session first
    console.log("Checking for existing active session");
    const { data: existingSession, error: existingErr } = await supabase
      .from("mining_sessions")
      .select("id, started_at, ends_at, streak_day, boost_multiplier, status")
      .eq("user_id", uid)
      .eq("status", "active")
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    
    if (existingSession) {
      const sessionEndsAt = new Date(existingSession.ends_at).getTime();
      const nowTime = now.getTime();
      
      // If session is still valid, return it with a new token
      if (sessionEndsAt > nowTime) {
        console.log("Returning existing active session:", existingSession.id);
        
        const streakMult = 1 + Math.min(existingSession.streak_day * Number(cfg.streak_step_pct), Number(cfg.streak_cap_pct));
        const effectiveMultiplier = streakMult * Number(cfg.seasonal_multiplier);
        const effectiveRatePerHour = Number(cfg.base_rate_per_hour) * effectiveMultiplier;
        
        return new Response(
          JSON.stringify({
            session_token: token,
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
        // Session expired, update status
        console.log("Expiring old session:", existingSession.id);
        await supabase
          .from("mining_sessions")
          .update({ status: "expired", finished_at: now.toISOString() })
          .eq("id", existingSession.id);
      }
    }
    
    // Check if this is user's first session (for referral bonus)
    const { count: sessionCount } = await supabase
      .from("mining_sessions")
      .select("id", { count: 'exact', head: true })
      .eq("user_id", uid);
    
    const isFirstSession = (sessionCount || 0) === 0;
    console.log("Is first session:", isFirstSession);

    // Create new mining session
    console.log("Creating new mining session");
    const { data: session, error: sessErr } = await supabase
      .from("mining_sessions")
      .insert({
        user_id: uid,
        device_id: deviceId,
        session_token_hash: tokenHash,
        started_at: now.toISOString(),
        ends_at: endsAt.toISOString(),
        streak_day: 1,
        boost_multiplier: 1,
        status: 'active'
      })
      .select("id, started_at, ends_at, streak_day, boost_multiplier")
      .single();
      
    console.log("Session creation result:", { session, sessErr });
    
    if (sessErr) {
      console.log("Session creation failed:", sessErr);
      return new Response(JSON.stringify({ error: sessErr.message }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const streakMult = 1 + Math.min(1 * Number(cfg.streak_step_pct), Number(cfg.streak_cap_pct));
    const effectiveMultiplier = streakMult * Number(cfg.seasonal_multiplier);
    const effectiveRatePerHour = Number(cfg.base_rate_per_hour) * effectiveMultiplier;

    console.log("Session created successfully:", session.id);
    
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
    console.log("Error in start_session:", e);
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
