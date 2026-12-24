/**
 * Schedule Mining Reminder Edge Function
 *
 * Called when a mining session ends to schedule a reminder push notification.
 * Uses tag-based targeting (filter on `uid` tag) so notifications are
 * server-triggered and delivered regardless of app foreground state.
 */

import { corsHeaders } from "../_shared/cors.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { oneSignalAuth } from "../_shared/onesignal.ts";

interface ReminderRequest {
  user_id: string;
  reminder_type: 'mining_end' | 'streak_risk' | 'daily_reminder';
  delay_minutes?: number;
  streak_days?: number;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // --- Authentication: require valid JWT and matching user_id ---
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    const token = authHeader.replace("Bearer ", "");
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!
    );
    // getUser works with the pinned supabase-js 2.49.1 (getClaims does not exist there)
    const { data: userData, error: userErr } = await supabase.auth.getUser(token);
    if (userErr || !userData?.user?.id) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    const authUserId = userData.user.id;

    const ONESIGNAL_APP_ID = Deno.env.get("ONESIGNAL_APP_ID");
    const ONESIGNAL_REST_API_KEY = Deno.env.get("ONESIGNAL_REST_API_KEY");

    if (!ONESIGNAL_APP_ID || !ONESIGNAL_REST_API_KEY) {
      console.log("[reminder] OneSignal not configured - skipping notification");
      return new Response(
        JSON.stringify({ success: true, skipped: true, reason: "OneSignal not configured" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const body: ReminderRequest = await req.json();
    const { user_id, reminder_type, delay_minutes = 0, streak_days = 0 } = body;

    if (!user_id) {
      return new Response(
        JSON.stringify({ success: false, error: "user_id required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Prevent cross-user targeting
    if (user_id !== authUserId) {
      return new Response(
        JSON.stringify({ error: "Forbidden" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let title: string;
    let message: string;

    switch (reminder_type) {
      case 'mining_end':
        title = "Your Daily earn session has ended";
        message = "Open ECO and start your next session to keep your streak.";
        break;
      case 'streak_risk':
        title = "🔥 Keep your streak";
        message = streak_days > 0
          ? `Your ${streak_days}-day streak ends today. Open ECO and start a session to keep it.`
          : "Start a Daily earn session to begin your streak.";
        break;
      case 'daily_reminder':
        title = "🌍 Time for Daily earn";
        message = "Open ECO and start today's session.";
        break;
      default:
        title = "ECOIN";
        message = "Check your Daily earn session";
    }

    let send_after: string | undefined;
    if (delay_minutes > 0) {
      const sendTime = new Date(Date.now() + delay_minutes * 60 * 1000);
      send_after = sendTime.toISOString();
    }

    const notification = {
      app_id: ONESIGNAL_APP_ID,
      contents: { en: message },
      headings: { en: title },
      url: "/home",
      data: {
        type: reminder_type,
        user_id,
        scheduled_at: new Date().toISOString()
      },
      small_icon: "ic_stat_onesignal_default",
      android_accent_color: "FF00B45A",
      android_channel_id: "mining-reminders",
      ios_badgeType: "Increase",
      ios_badgeCount: 1,
      filters: [
        { field: 'tag', key: 'uid', relation: '=', value: user_id },
      ],
      ...(send_after && { send_after }),
    };

    console.log("[reminder] Scheduling notification:", {
      user_id,
      type: reminder_type,
      send_after: send_after || 'immediate',
      title
    });

    const response = await fetch("https://onesignal.com/api/v1/notifications", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": oneSignalAuth(ONESIGNAL_REST_API_KEY),
      },
      body: JSON.stringify(notification),
    });

    const result = await response.json();

    if (!response.ok) {
      console.error("[reminder] OneSignal error:", result);
      return new Response(
        JSON.stringify({
          success: true,
          notification_sent: false,
          error: result.errors?.[0] || "OneSignal error"
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("[reminder] Notification scheduled:", {
      id: result.id,
      recipients: result.recipients
    });

    return new Response(
      JSON.stringify({
        success: true,
        notification_id: result.id,
        recipients: result.recipients,
        scheduled_for: send_after || 'immediate'
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("[reminder] Error:", error);
    return new Response(
      JSON.stringify({ success: false, error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
