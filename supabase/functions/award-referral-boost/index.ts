import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Referral reward amount in ECOIN
const REFERRAL_REWARD_ECOIN = 0.05;

// Input validation helpers
const isValidUUID = (uuid: string) => 
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(uuid);

const isValidAction = (action: string) =>
  ['record_signup', 'award_boost'].includes(action);

Deno.serve(async (req) => {
  console.log("Starting award-referral-boost function v2 - 0.05 ECOIN reward");
  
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
          return new Response(JSON.stringify({ error: "Failed to update referral" }), {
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
          return new Response(JSON.stringify({ error: "Failed to create referral" }), {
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

      // Determine inviter's tier-based reward amount
      const { data: boostSub } = await supabaseAdmin
        .from('boost_subscriptions')
        .select('tier, status, expires_at')
        .eq('user_id', inviter_id)
        .maybeSingle();

      const isActiveBoost = boostSub?.status === 'active' &&
        boostSub?.expires_at && new Date(boostSub.expires_at) > new Date();

      const tier = isActiveBoost ? (boostSub!.tier as string) : 'free';

      const REWARD_BY_TIER: Record<string, number> = {
        elite: 0.15,
        pro: 0.10,
        boost: 0.075,
        free: 0.05,
      };

      const rewardEcoin = REWARD_BY_TIER[tier] ?? 0.05;

      console.log(`Awarding referral reward: ${rewardEcoin} ECOIN (tier: ${tier})`);

      // Check if referral exists and is in signed_up status (idempotency check)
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

      // Update referral status to prevent double rewards (idempotency)
      const { error: updateStatusError } = await supabaseAdmin
        .from("referrals")
        .update({ status: "completed", updated_at: new Date().toISOString() })
        .eq("id", referral.id);

      if (updateStatusError) {
        console.error("Error updating referral status:", updateStatusError);
        return new Response(
          JSON.stringify({ error: "Failed to update referral status" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Credit the referrer with tier-based reward
      const { error: balanceError } = await supabaseAdmin.rpc('increment_balance', {
        p_user_id: inviter_id,
        p_amount: rewardEcoin
      });

      if (balanceError) {
        console.error("Error incrementing balance:", balanceError);
        // Try manual insert/update as fallback
        const { data: existingBalance } = await supabaseAdmin
          .from("eco_balances")
          .select("*")
          .eq("user_id", inviter_id)
          .maybeSingle();

        if (existingBalance) {
          await supabaseAdmin
            .from("eco_balances")
            .update({
              balance_points: existingBalance.balance_points + rewardEcoin,
              lifetime_points: existingBalance.lifetime_points + rewardEcoin,
              updated_at: new Date().toISOString()
            })
            .eq("user_id", inviter_id);
        } else {
          await supabaseAdmin
            .from("eco_balances")
            .insert({
              user_id: inviter_id,
              balance_points: rewardEcoin,
              lifetime_points: rewardEcoin
            });
        }
      }

      // Create transaction record for audit trail
      await supabaseAdmin
        .from("transactions")
        .insert({
          user_id: inviter_id,
          amount: rewardEcoin,
          type: "referral_reward",
          description: `Referral reward (${tier} tier): +${rewardEcoin} ECOIN for successful invite`
        });

      // Also record in eco_ledger for complete audit
      await supabaseAdmin
        .from("eco_ledger")
        .insert({
          user_id: inviter_id,
          type: "earn",
          amount: rewardEcoin,
          meta: {
            source: "referral",
            tier: tier,
            invitee_id: invitee_id,
            referral_id: referral.id
          }
        });

      // Get invitee name for notification
      const { data: inviteeProfile } = await supabaseAdmin
        .from("profiles")
        .select("first_name, full_name")
        .eq("id", invitee_id)
        .maybeSingle();

      const inviteeName = inviteeProfile?.first_name || inviteeProfile?.full_name || "Someone";

      console.log(`Referral reward awarded successfully: ${rewardEcoin} ECOIN (${tier} tier) to ${inviter_id}`);

      return new Response(
        JSON.stringify({
          success: true,
          message: `Referral bonus awarded! +${rewardEcoin} ECOIN`,
          reward_ecoin: rewardEcoin,
          tier,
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
    console.error('[award-referral-boost] Fatal:', e);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
