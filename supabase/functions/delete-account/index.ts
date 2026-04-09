import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Not authenticated" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Verify the user with anon client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const anonClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: userError } = await anonClient.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Invalid session" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userId = user.id;

    // Use service role to delete all user data
    const adminClient = createClient(supabaseUrl, supabaseServiceKey);

    // Delete in order (respecting potential FK constraints)
    const tables = [
      "notification_events",
      "user_push_tokens",
      "ad_support_history",
      "project_support_events",
      "daily_supports",
      "mining_checkins",
      "streak_events",
      "eco_ledger",
      "user_mining_boosts",
      "user_mining_status",
      "user_streaks",
      "user_streaks_simple",
      "user_badges",
      "user_earnings",
      "user_usd_balances",
      "eco_balances",
      "transactions",
      "manual_payments",
      "ecoin_purchases",
      "boost_subscriptions",
      "boosts",
      "leaderboard_current",
      "leaderboard_archive",
    ];

    for (const table of tables) {
      await adminClient.from(table).delete().eq("user_id", userId);
    }

    // Handle mining_sessions (needs device cleanup)
    await adminClient.from("mining_sessions").delete().eq("user_id", userId);
    await adminClient.from("devices").delete().eq("user_id", userId);

    // Handle referrals (both as inviter and invitee)
    await adminClient.from("referrals").delete().eq("inviter_id", userId);
    await adminClient.from("referrals").delete().eq("invitee_id", userId);

    // Delete user roles
    await adminClient.from("user_roles").delete().eq("user_id", userId);

    // Delete profile
    await adminClient.from("profiles").delete().eq("id", userId);

    // Finally delete the auth user
    const { error: deleteError } = await adminClient.auth.admin.deleteUser(userId);
    if (deleteError) {
      console.error("Failed to delete auth user:", deleteError);
      return new Response(JSON.stringify({ error: "Failed to delete account" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("delete-account error:", err);
    return new Response(JSON.stringify({ error: "Internal error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
