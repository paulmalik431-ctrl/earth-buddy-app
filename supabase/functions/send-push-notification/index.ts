/**
 * Server-Side Push Notification Edge Function
 * 
 * Sends push notifications via OneSignal REST API.
 * Supports targeting by external_user_id, player_ids, or all subscribers.
 * Falls back to player IDs from user_push_tokens if external user ID targeting yields 0 recipients.
 */

import { corsHeaders } from "../_shared/cors.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { verifyAdmin } from "../_shared/adminCheck.ts";

interface NotificationRequest {
  user_id?: string;
  player_ids?: string[];
  include_all?: boolean;
  title: string;
  message: string;
  url?: string;
  data?: Record<string, unknown>;
  send_after?: string;
  delayed_option?: 'last-active' | 'timezone';
  delivery_time_of_day?: string;
  small_icon?: string;
  large_icon?: string;
  android_accent_color?: string;
  ios_badge_type?: 'None' | 'SetTo' | 'Increase';
  ios_badge_count?: number;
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
      console.error("[send-push] Missing OneSignal credentials");
      return new Response(
        JSON.stringify({ success: false, error: "OneSignal not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ── AUTH: Require a valid JWT for all callers ─────────────────────────────
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ success: false, error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      console.error("[send-push] Missing Supabase service credentials");
      return new Response(
        JSON.stringify({ success: false, error: "Server misconfigured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY");
    const authClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY ?? SUPABASE_SERVICE_ROLE_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userResult, error: userError } = await authClient.auth.getUser();
    const caller = userResult?.user;
    if (userError || !caller) {
      return new Response(
        JSON.stringify({ success: false, error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const body: NotificationRequest = await req.json();
    const { user_id, player_ids, include_all, title, message, url, data, send_after, delayed_option, delivery_time_of_day } = body;

    // ── AUTHZ: Restrict cross-user / broadcast targeting to admins ────────────
    const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const targetsOthers = (user_id && user_id !== caller.id) || (player_ids && player_ids.length > 0) || include_all;
    if (targetsOthers) {
      const isAdmin = await verifyAdmin(adminClient, caller.id);
      if (!isAdmin) {
        return new Response(
          JSON.stringify({ success: false, error: "Forbidden - admin required for cross-user or broadcast notifications" }),
          { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    // Build base notification payload
    const notification: Record<string, unknown> = {
      app_id: ONESIGNAL_APP_ID,
      contents: { en: message },
      headings: { en: title },
      small_icon: body.small_icon || "ic_stat_onesignal_default",
      large_icon: body.large_icon || "ic_onesignal_large_icon_default",
      android_accent_color: body.android_accent_color || "FF00B45A",
    };

    if (url) notification.url = url;
    if (data) notification.data = data;
    if (send_after) notification.send_after = send_after;
    if (delayed_option) notification.delayed_option = delayed_option;
    if (delivery_time_of_day) notification.delivery_time_of_day = delivery_time_of_day;
    if (body.ios_badge_type) {
      notification.ios_badgeType = body.ios_badge_type;
      notification.ios_badgeCount = body.ios_badge_count;
    }

    // Determine targeting
    let targetDescription = '';

    if (user_id) {
      // Primary: use external user ID
      notification.include_external_user_ids = [user_id];
      targetDescription = `external_user:${user_id.slice(0, 8)}`;
    } else if (player_ids && player_ids.length > 0) {
      notification.include_player_ids = player_ids;
      targetDescription = `players:${player_ids.length}`;
    } else if (include_all) {
      notification.included_segments = ["All"];
      targetDescription = 'all';
    } else {
      return new Response(
        JSON.stringify({ success: false, error: "Must specify user_id, player_ids, or include_all" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("[send-push] Sending:", { title, target: targetDescription, scheduled: send_after || 'immediate' });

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

    // If external user ID targeting yielded 0 recipients, try player ID fallback
    if (user_id && response.ok && (result.recipients === 0 || result.errors?.includes("All included players are not subscribed"))) {
      console.log("[send-push] External user ID yielded 0 recipients — trying player ID fallback");

      if (SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY) {
        const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
        const { data: tokens } = await supabase
          .from('user_push_tokens')
          .select('token')
          .eq('user_id', user_id)
          .order('last_seen_at', { ascending: false })
          .limit(1);

        const fallbackToken = tokens?.[0]?.token;
        if (fallbackToken) {
          console.log("[send-push] Retrying with player ID:", fallbackToken.slice(0, 8));
          
          const fallbackPayload = { ...notification };
          delete fallbackPayload.include_external_user_ids;
          fallbackPayload.include_player_ids = [fallbackToken];

          const retryResponse = await fetch("https://onesignal.com/api/v1/notifications", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Basic ${ONESIGNAL_REST_API_KEY}`,
            },
            body: JSON.stringify(fallbackPayload),
          });

          const retryResult = await retryResponse.json();
          console.log("[send-push] Fallback result:", { id: retryResult.id, recipients: retryResult.recipients });

          return new Response(
            JSON.stringify({
              success: retryResponse.ok,
              notification_id: retryResult.id,
              recipients: retryResult.recipients,
              fallback_used: true,
            }),
            { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
      }
    }

    if (!response.ok) {
      console.error("[send-push] OneSignal error:", result);
      return new Response(
        JSON.stringify({ success: false, error: result.errors?.[0] || "Failed to send notification", details: result }),
        { status: response.status, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("[send-push] Sent:", { id: result.id, recipients: result.recipients });

    return new Response(
      JSON.stringify({ success: true, notification_id: result.id, recipients: result.recipients }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("[send-push] Error:", error);
    return new Response(
      JSON.stringify({ success: false, error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
