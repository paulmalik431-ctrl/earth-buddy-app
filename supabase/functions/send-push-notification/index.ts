/**
 * Server-Side Push Notification Edge Function
 * 
 * Sends push notifications via OneSignal REST API
 * This enables TRUE background notifications that arrive even when the app is closed
 * 
 * Required secrets:
 * - ONESIGNAL_APP_ID: Your OneSignal App ID
 * - ONESIGNAL_REST_API_KEY: Your OneSignal REST API Key
 */

import { corsHeaders } from "../_shared/cors.ts";

interface NotificationRequest {
  // Target options (at least one required)
  user_id?: string;           // External user ID (Supabase user ID)
  player_ids?: string[];      // OneSignal player IDs
  include_all?: boolean;      // Send to all subscribers
  
  // Content
  title: string;
  message: string;
  
  // Optional settings
  url?: string;               // Deep link URL when tapped
  data?: Record<string, unknown>;  // Custom data payload
  
  // Scheduling (optional)
  send_after?: string;        // ISO date string for scheduled delivery
  delayed_option?: 'last-active' | 'timezone';
  delivery_time_of_day?: string; // HH:MM format for timezone delivery
  
  // Notification appearance
  small_icon?: string;
  large_icon?: string;
  android_accent_color?: string;
  ios_badge_type?: 'None' | 'SetTo' | 'Increase';
  ios_badge_count?: number;
}

interface OneSignalNotification {
  app_id: string;
  contents: { en: string };
  headings: { en: string };
  include_external_user_ids?: string[];
  include_player_ids?: string[];
  included_segments?: string[];
  url?: string;
  data?: Record<string, unknown>;
  send_after?: string;
  delayed_option?: string;
  delivery_time_of_day?: string;
  small_icon?: string;
  large_icon?: string;
  android_accent_color?: string;
  ios_badgeType?: string;
  ios_badgeCount?: number;
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const ONESIGNAL_APP_ID = Deno.env.get("ONESIGNAL_APP_ID");
    const ONESIGNAL_REST_API_KEY = Deno.env.get("ONESIGNAL_REST_API_KEY");

    if (!ONESIGNAL_APP_ID || !ONESIGNAL_REST_API_KEY) {
      console.error("[send-push] Missing OneSignal credentials");
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: "OneSignal not configured" 
        }),
        { 
          status: 500, 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        }
      );
    }

    const body: NotificationRequest = await req.json();
    const { user_id, player_ids, include_all, title, message, url, data, send_after, delayed_option, delivery_time_of_day } = body;

    // Build OneSignal notification payload
    const notification: OneSignalNotification = {
      app_id: ONESIGNAL_APP_ID,
      contents: { en: message },
      headings: { en: title },
    };

    // Target selection
    if (user_id) {
      // Use external_user_id (set from web side with setExternalUserId)
      notification.include_external_user_ids = [user_id];
    } else if (player_ids && player_ids.length > 0) {
      notification.include_player_ids = player_ids;
    } else if (include_all) {
      notification.included_segments = ["All"];
    } else {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: "Must specify user_id, player_ids, or include_all" 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        }
      );
    }

    // Optional fields
    if (url) notification.url = url;
    if (data) notification.data = data;
    if (send_after) notification.send_after = send_after;
    if (delayed_option) notification.delayed_option = delayed_option;
    if (delivery_time_of_day) notification.delivery_time_of_day = delivery_time_of_day;

    // Appearance
    notification.small_icon = body.small_icon || "ic_stat_onesignal_default";
    notification.large_icon = body.large_icon || "ic_onesignal_large_icon_default";
    notification.android_accent_color = body.android_accent_color || "FF00B45A"; // Green accent
    
    if (body.ios_badge_type) {
      notification.ios_badgeType = body.ios_badge_type;
      notification.ios_badgeCount = body.ios_badge_count;
    }

    console.log("[send-push] Sending notification:", {
      title,
      message,
      target: user_id ? `user:${user_id}` : player_ids ? `players:${player_ids.length}` : 'all',
      scheduled: send_after || 'immediate'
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
      console.error("[send-push] OneSignal error:", result);
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: result.errors?.[0] || "Failed to send notification",
          details: result 
        }),
        { 
          status: response.status, 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        }
      );
    }

    console.log("[send-push] Notification sent successfully:", {
      id: result.id,
      recipients: result.recipients
    });

    return new Response(
      JSON.stringify({ 
        success: true, 
        notification_id: result.id,
        recipients: result.recipients 
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, "Content-Type": "application/json" } 
      }
    );

  } catch (error) {
    console.error("[send-push] Error:", error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error instanceof Error ? error.message : "Unknown error" 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, "Content-Type": "application/json" } 
      }
    );
  }
});
