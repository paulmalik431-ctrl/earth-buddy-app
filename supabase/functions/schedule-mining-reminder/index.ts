/**
 * Schedule Mining Reminder Edge Function
 * 
 * Called when a mining session ends to schedule a reminder push notification
 * This ensures notifications are SERVER-TRIGGERED, not client-triggered
 * 
 * The notification will be delivered even if the app is:
 * - Closed
 * - Backgrounded
 * - Phone screen is locked
 */

import { corsHeaders } from "../_shared/cors.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

interface ReminderRequest {
  user_id: string;
  reminder_type: 'mining_end' | 'streak_risk' | 'daily_reminder';
  delay_minutes?: number;  // How long to wait before sending (default: immediate)
  streak_days?: number;    // Current streak (for streak_risk type)
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const ONESIGNAL_APP_ID = Deno.env.get("ONESIGNAL_APP_ID");
    const ONESIGNAL_REST_API_KEY = Deno.env.get("ONESIGNAL_REST_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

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

    // Look up player ID from user_push_tokens
    const supabaseAdmin = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);
    const { data: tokenRow } = await supabaseAdmin
      .from('user_push_tokens')
      .select('token')
      .eq('user_id', user_id)
      .order('last_seen_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    const playerId = tokenRow?.token;
    if (!playerId) {
      console.log('[reminder] No player ID found for user:', user_id);
      return new Response(
        JSON.stringify({ success: false, reason: 'no_player_id' }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get notification content based on type
    let title: string;
    let message: string;
    
    switch (reminder_type) {
      case 'mining_end':
        title = "⛏️ Ready to mine again!";
        message = "Your mining session has ended. Start a new session to keep earning ECOIN!";
        break;
      case 'streak_risk':
        title = "🔥 Don't lose your streak!";
        message = streak_days > 0 
          ? `Your ${streak_days}-day streak is at risk! Start mining now to keep it going.`
          : "Start mining to build your streak!";
        break;
      case 'daily_reminder':
        title = "🌍 Time to mine ECOIN";
        message = "Open the app and start your daily mining session.";
        break;
      default:
        title = "ECOIN";
        message = "Check your mining status";
    }

    // Calculate send_after time
    let send_after: string | undefined;
    if (delay_minutes > 0) {
      const sendTime = new Date(Date.now() + delay_minutes * 60 * 1000);
      send_after = sendTime.toISOString();
    }

    // Build OneSignal payload
    const notification = {
      app_id: ONESIGNAL_APP_ID,
      include_player_ids: [playerId],
      contents: { en: message },
      headings: { en: title },
      url: "/home",
      data: { 
        type: reminder_type,
        user_id,
        scheduled_at: new Date().toISOString()
      },
      // Android settings
      small_icon: "ic_stat_onesignal_default",
      android_accent_color: "FF00B45A",
      android_channel_id: "mining-reminders",
      // iOS settings
      ios_badgeType: "Increase",
      ios_badgeCount: 1,
      // Scheduling
      ...(send_after && { send_after }),
    };

    console.log("[reminder] Scheduling notification:", {
      user_id,
      type: reminder_type,
      send_after: send_after || 'immediate',
      title
    });

    // Send to OneSignal
    const response = await fetch("https://onesignal.com/api/v1/notifications", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Basic ${ONESIGNAL_REST_API_KEY}`,
      },
      body: JSON.stringify(notification),
    });

    const result = await response.json();

    if (!response.ok) {
      console.error("[reminder] OneSignal error:", result);
      // Don't fail the whole request - notification is optional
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
      JSON.stringify({ 
        success: false, 
        error: error instanceof Error ? error.message : "Unknown error" 
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
