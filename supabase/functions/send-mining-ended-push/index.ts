/**
 * Send Mining Push Notification
 * 
 * Sends push notifications for mining session events.
 * Uses external_user_id first, falls back to player_id from user_push_tokens.
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const NOTIFICATIONS: Record<string, { title: string; body: string }> = {
  session_1_ended: {
    title: 'Mining paused',
    body: 'Session 1 is complete. Tap Continue Mining to start Session 2 and keep earning ECOIN.',
  },
  daily_complete: {
    title: 'Daily mining complete',
    body: "You finished today's mining. Come back tomorrow to start Session 1 again.",
  },
  session_2_reminder: {
    title: 'Keep your streak alive',
    body: 'You still have Session 2 waiting. Tap to continue mining and earn more ECOIN.',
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

    const userId = claimsData.user.id;

    let payload: { type?: string } = {};
    try { payload = await req.json(); } catch {}

    const notificationType = payload.type || 'session_1_ended';
    const notification = NOTIFICATIONS[notificationType] || NOTIFICATIONS.session_1_ended;

    // Check push preference
    const { data: status } = await supabase
      .from('user_mining_status')
      .select('push_enabled')
      .eq('user_id', userId)
      .maybeSingle();

    if (status && !status.push_enabled) {
      return new Response(
        JSON.stringify({ success: false, reason: 'push_disabled' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get player ID from DB
    const { data: tokens } = await supabase
      .from('user_push_tokens')
      .select('token')
      .eq('user_id', userId)
      .order('last_seen_at', { ascending: false })
      .limit(1);

    const pushToken = tokens?.[0]?.token;

    console.log(`[Push] Sending ${notificationType} to user:`, userId.slice(0, 8), '| player:', pushToken?.slice(0, 8) || 'none');

    // Build OneSignal payload — try external user ID first, fall back to player ID
    const onesignalPayload: Record<string, unknown> = {
      app_id: ONESIGNAL_APP_ID,
      headings: { en: notification.title },
      contents: { en: notification.body },
      data: { type: notificationType, deepLink: 'eco://mining' },
      url: 'https://earth-buddy-app.lovable.app/home',
    };

    // Use player ID if available (more reliable), otherwise external user ID
    if (pushToken) {
      onesignalPayload.include_player_ids = [pushToken];
    } else {
      onesignalPayload.include_external_user_ids = [userId];
    }

    const response = await fetch('https://onesignal.com/api/v1/notifications', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${ONESIGNAL_REST_API_KEY}`,
      },
      body: JSON.stringify(onesignalPayload),
    });

    const result = await response.json();

    // If first attempt got 0 recipients and we used player ID, try external user ID
    if (pushToken && response.ok && result.recipients === 0) {
      console.log('[Push] Player ID yielded 0 recipients, trying external user ID');
      const fallbackPayload = { ...onesignalPayload };
      delete fallbackPayload.include_player_ids;
      fallbackPayload.include_external_user_ids = [userId];

      const retryResponse = await fetch('https://onesignal.com/api/v1/notifications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Basic ${ONESIGNAL_REST_API_KEY}`,
        },
        body: JSON.stringify(fallbackPayload),
      });
      const retryResult = await retryResponse.json();
      console.log('[Push] Fallback result:', { id: retryResult.id, recipients: retryResult.recipients });

      await supabase.from('notification_events').insert({
        user_id: userId,
        event_type: `${notificationType}_push`,
        channel: 'push',
        meta: { onesignal_id: retryResult.id, type: notificationType, fallback: true },
      });

      return new Response(
        JSON.stringify({ success: retryResponse.ok, notification_id: retryResult.id, type: notificationType, fallback: true }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('[Push] OneSignal response:', { id: result.id, recipients: result.recipients });

    await supabase.from('notification_events').insert({
      user_id: userId,
      event_type: `${notificationType}_push`,
      channel: 'push',
      meta: { onesignal_id: result.id, type: notificationType },
    });

    return new Response(
      JSON.stringify({ success: response.ok, notification_id: result.id, type: notificationType }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('[Push] Error:', error);
    return new Response(
      JSON.stringify({ error: (error as Error).message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
