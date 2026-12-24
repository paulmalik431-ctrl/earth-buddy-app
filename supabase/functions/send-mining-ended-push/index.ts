/**
 * Send Mining Push Notification
 *
 * Sends push notifications for mining session events using
 * tag-based targeting (filters on the `uid` tag).
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { oneSignalAuth } from "../_shared/onesignal.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const NOTIFICATIONS: Record<string, { title: string; body: string }> = {
  session_1_ended: {
    title: 'Earning paused',
    body: 'Session 1 is complete. Open ECO to collect your ECOIN and start Session 2.',
  },
  daily_complete: {
    title: 'Daily earn complete',
    body: "You finished today's sessions. Come back tomorrow to start Session 1 again.",
  },
  session_2_reminder: {
    title: 'Keep your streak alive',
    body: 'Session 2 is waiting. Tap to start it.',
  },
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const ONESIGNAL_APP_ID = Deno.env.get('ONESIGNAL_APP_ID');
    const ONESIGNAL_REST_API_KEY = Deno.env.get('ONESIGNAL_REST_API_KEY');

    if (!ONESIGNAL_APP_ID || !ONESIGNAL_REST_API_KEY) {
      return new Response(
        JSON.stringify({ error: 'Missing OneSignal credentials' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const token = authHeader.replace('Bearer ', '');
    const { data: claimsData, error: claimsError } = await supabase.auth.getUser(token);

    if (claimsError || !claimsData?.user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const uid = claimsData.user.id;

    let payload: { type?: string } = {};
    try { payload = await req.json(); } catch {}

    const notificationType = payload.type || 'session_1_ended';
    const notification = NOTIFICATIONS[notificationType] || NOTIFICATIONS.session_1_ended;

    // Check push preference
    const { data: status } = await supabase
      .from('user_mining_status')
      .select('push_enabled')
      .eq('user_id', uid)
      .maybeSingle();

    if (status && !status.push_enabled) {
      return new Response(
        JSON.stringify({ success: false, reason: 'push_disabled' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`[Push] Sending ${notificationType} to user:`, uid.slice(0, 8));

    const onesignalPayload = {
      app_id: ONESIGNAL_APP_ID,
      headings: { en: notification.title },
      contents: { en: notification.body },
      data: { type: notificationType, deepLink: 'eco://mining' },
      url: 'https://eco-app.lovable.app/home',
      filters: [
        { field: 'tag', key: 'uid', relation: '=', value: uid },
      ],
    };

    const response = await fetch('https://onesignal.com/api/v1/notifications', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': oneSignalAuth(ONESIGNAL_REST_API_KEY),
      },
      body: JSON.stringify(onesignalPayload),
    });

    const result = await response.json();
    console.log('[Push] OneSignal response:', { id: result.id, recipients: result.recipients });

    await supabase.from('notification_events').insert({
      user_id: uid,
      event_type: `${notificationType}_push`,
      channel: 'push',
      meta: { onesignal_id: result.id, type: notificationType, recipients: result.recipients },
    });

    return new Response(
      JSON.stringify({ success: response.ok, notification_id: result.id, type: notificationType, recipients: result.recipients }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('[Push] Error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
