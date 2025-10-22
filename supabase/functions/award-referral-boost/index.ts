import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  console.log("Starting award-referral-boost function");
  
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
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const body = await req.json().catch(() => ({}));
    const { inviter_id, invitee_id, action } = body;

    console.log("Processing referral action:", action, { inviter_id, invitee_id });

    if (action === "record_signup") {
      // Record that invitee signed up using inviter's referral code
      const { data: existing, error: existingError } = await supabase
        .from("referrals")
        .select("*")
        .eq("inviter_id", inviter_id)
        .eq("invitee_id", invitee_id)
        .maybeSingle();

      if (existing) {
        // Update status to signed_up
        const { error: updateError } = await supabase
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
        const { error: insertError } = await supabase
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
      await supabase
        .from("users")
        .update({ referred_by: inviter_id })
        .eq("id", invitee_id);

      return new Response(
        JSON.stringify({ success: true, message: "Referral signup recorded" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (action === "award_boost") {
      // Award boost when invitee completes first mining session
      console.log("Awarding referral boost");

      // Check if referral exists and is in signed_up status
      const { data: referral, error: referralError } = await supabase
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
      await supabase
        .from("referrals")
        .update({ status: "first_session_complete", updated_at: new Date().toISOString() })
        .eq("id", referral.id);

      // Check if inviter already has a referral boost from this invitee
      const { data: existingBoost } = await supabase
        .from("boosts")
        .select("*")
        .eq("user_id", inviter_id)
        .eq("type", "referral")
        .maybeSingle();

      // Award 5% referral boost to inviter
      const boostValue = 0.05;
      await supabase
        .from("boosts")
        .insert({
          user_id: inviter_id,
          type: "referral",
          value: boostValue,
        });

      // Award 2% welcome boost to invitee
      await supabase
        .from("boosts")
        .insert({
          user_id: invitee_id,
          type: "referral",
          value: 0.02,
        });

      // Recalculate mining rates
      const { data: inviterRate } = await supabase.rpc("calculate_mining_rate", {
        user_id_param: inviter_id,
      });

      const { data: inviteeRate } = await supabase.rpc("calculate_mining_rate", {
        user_id_param: invitee_id,
      });

      // Update users table with new rates
      if (inviterRate !== null) {
        await supabase
          .from("users")
          .update({ mining_rate: inviterRate })
          .eq("id", inviter_id);
      }

      if (inviteeRate !== null) {
        await supabase
          .from("users")
          .update({ mining_rate: inviteeRate })
          .eq("id", invitee_id);
      }

      console.log("Referral boost awarded successfully");

      return new Response(
        JSON.stringify({
          success: true,
          message: "+5% referral boost unlocked!",
          inviter_rate: inviterRate,
          invitee_rate: inviteeRate,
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
