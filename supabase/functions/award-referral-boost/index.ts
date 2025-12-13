import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Input validation helpers
const isValidUUID = (uuid: string) => 
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(uuid);

const isValidAction = (action: string) =>
  ['record_signup', 'award_boost'].includes(action);

Deno.serve(async (req) => {
  console.log("Starting award-referral-boost function");
  
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // SECURITY: Authenticate user from JWT token
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized - Missing Authorization header" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Create authenticated client
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      console.error("Authentication failed:", authError);
      return new Response(JSON.stringify({ error: "Unauthorized - Invalid token" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const authenticatedUserId = user.id;
    console.log("Authenticated user:", authenticatedUserId);

    // Parse and validate request body
    const body = await req.json().catch(() => ({}));
    const { inviter_id, invitee_id, action } = body;

    // SECURITY: Validate inputs
    if (!isValidAction(action)) {
      return new Response(JSON.stringify({ error: "Invalid action parameter" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!isValidUUID(inviter_id) || !isValidUUID(invitee_id)) {
      return new Response(JSON.stringify({ error: "Invalid UUID format for inviter_id or invitee_id" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Use admin client for database operations
    const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    console.log("Processing referral action:", action, { inviter_id, invitee_id });

    if (action === "record_signup") {
      // SECURITY: Only the invitee can record their own signup
      if (invitee_id !== authenticatedUserId) {
        return new Response(JSON.stringify({ error: "Forbidden - You can only record your own signup" }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Record that invitee signed up using inviter's referral code
      const { data: existing, error: existingError } = await supabaseAdmin
        .from("referrals")
        .select("*")
        .eq("inviter_id", inviter_id)
        .eq("invitee_id", invitee_id)
        .maybeSingle();

      if (existing) {
        // Update status to signed_up
        const { error: updateError } = await supabaseAdmin
          .from("referrals")
          .update({ status: "signed_up", updated_at: new Date().toISOString() })
          .eq("id", existing.id);

        if (updateError) {
          console.error("Error updating referral:", updateError);
          return new Response(JSON.stringify({ error: updateError.message }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
      } else {
        // Create new referral record
        const { error: insertError } = await supabaseAdmin
          .from("referrals")
          .insert({
            inviter_id,
            invitee_id,
            status: "signed_up",
          });

        if (insertError) {
          console.error("Error inserting referral:", insertError);
          return new Response(JSON.stringify({ error: insertError.message }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
      }

      // Update invitee's referred_by field
      await supabaseAdmin
        .from("users")
        .update({ referred_by: inviter_id })
        .eq("id", invitee_id);

      return new Response(
        JSON.stringify({ success: true, message: "Referral signup recorded" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (action === "award_boost") {
      // SECURITY: Only the invitee can trigger awarding boost to their inviter
      if (invitee_id !== authenticatedUserId) {
        return new Response(JSON.stringify({ error: "Forbidden - You can only trigger boosts for your own account" }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Award boost when invitee completes first mining session
      console.log("Awarding referral boost");

      // Check if referral exists and is in signed_up status
      const { data: referral, error: referralError } = await supabaseAdmin
        .from("referrals")
        .select("*")
        .eq("inviter_id", inviter_id)
        .eq("invitee_id", invitee_id)
        .eq("status", "signed_up")
        .maybeSingle();

      if (referralError || !referral) {
        console.error("Referral not found or already completed:", referralError);
        return new Response(
          JSON.stringify({ error: "Referral not found or already completed" }),
          { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Update referral status
      await supabaseAdmin
        .from("referrals")
        .update({ status: "first_session_complete", updated_at: new Date().toISOString() })
        .eq("id", referral.id);

      const now = new Date();
      const boostDurationMs = 30 * 60 * 1000; // 30 minutes boost time

      // Check if inviter has an existing ad_reward boost to extend
      const { data: inviterBoost } = await supabaseAdmin
        .from("boosts")
        .select("*")
        .eq("user_id", inviter_id)
        .eq("type", "ad_reward")
        .gt("expires_at", now.toISOString())
        .order("expires_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (inviterBoost) {
        // Extend existing boost
        const currentExpiry = new Date(inviterBoost.expires_at);
        const newExpiry = new Date(currentExpiry.getTime() + boostDurationMs);
        await supabaseAdmin
          .from("boosts")
          .update({ expires_at: newExpiry.toISOString() })
          .eq("id", inviterBoost.id);
      } else {
        // Create new boost for inviter
        await supabaseAdmin
          .from("boosts")
          .insert({
            user_id: inviter_id,
            type: "ad_reward",
            value: 1.5,
            expires_at: new Date(now.getTime() + boostDurationMs).toISOString(),
          });
      }

      // Check if invitee has an existing ad_reward boost to extend
      const { data: inviteeBoost } = await supabaseAdmin
        .from("boosts")
        .select("*")
        .eq("user_id", invitee_id)
        .eq("type", "ad_reward")
        .gt("expires_at", now.toISOString())
        .order("expires_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (inviteeBoost) {
        // Extend existing boost
        const currentExpiry = new Date(inviteeBoost.expires_at);
        const newExpiry = new Date(currentExpiry.getTime() + boostDurationMs);
        await supabaseAdmin
          .from("boosts")
          .update({ expires_at: newExpiry.toISOString() })
          .eq("id", inviteeBoost.id);
      } else {
        // Create new boost for invitee
        await supabaseAdmin
          .from("boosts")
          .insert({
            user_id: invitee_id,
            type: "ad_reward",
            value: 1.5,
            expires_at: new Date(now.getTime() + boostDurationMs).toISOString(),
          });
      }

      // Also award permanent referral rate boost
      await supabaseAdmin
        .from("boosts")
        .insert({
          user_id: inviter_id,
          type: "referral",
          value: 0.05,
        });

      await supabaseAdmin
        .from("boosts")
        .insert({
          user_id: invitee_id,
          type: "referral",
          value: 0.02,
        });

      // Get invitee name for notification
      const { data: inviteeProfile } = await supabaseAdmin
        .from("profiles")
        .select("first_name, full_name")
        .eq("id", invitee_id)
        .maybeSingle();

      const inviteeName = inviteeProfile?.first_name || inviteeProfile?.full_name || "Someone";

      // Update referral to completed status
      await supabaseAdmin
        .from("referrals")
        .update({ status: "completed", updated_at: new Date().toISOString() })
        .eq("id", referral.id);

      console.log("Referral boost awarded successfully - 30 min boost time + permanent rate boost");

      return new Response(
        JSON.stringify({
          success: true,
          message: "Referral bonus awarded! +30 min boost time for both users!",
          boost_minutes: 30,
          inviter_id,
          invitee_name: inviteeName,
          notify_inviter: true,
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ error: "Invalid action" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("Error in award-referral-boost:", e);
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
