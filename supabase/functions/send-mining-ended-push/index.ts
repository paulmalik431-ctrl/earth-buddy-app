/**
 * Send Mining Ended Push Notification
 * 
 * Called when a mining session ends to send an immediate push notification.
 * Supports different notification types for the 2x12h session system:
 * - session_1_ended: Prompts user to continue to Session 2
 * - daily_complete: Session 2 ended, daily cycle complete
 * - session_2_reminder: 2 hours after Session 1, user hasn't started Session 2
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RequestBody {
  type?: 'session_1_ended' | 'daily_complete' | 'session_2_reminder';
  title?: string;
  body?: string;
}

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

    // Get user from auth header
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

    // Parse request body for notification type
    let payload: RequestBody = {};
    try {
      payload = await req.json();
    } catch (e) {
      // Default to generic mining ended
    }

    // Determine notification content based on type
    let title = payload.title || '⛏️ Mining session ended';
    let body = payload.body || 'Your 12-hour mining session has finished. Check your earnings!';
    let eventType = 'mining_ended_push';
    
    switch (payload.type) {
      case 'session_1_ended':
        title = '⏸️ Mining paused';
        body = 'Tap Continue Mining to start Session 2 and keep earning ECOIN';
        eventType = 'session_1_ended_push';
        break;
      case 'daily_complete':
        title = '🎉 Daily mining complete';
        body = 'Come back tomorrow to start Session 1 again';
        eventType = 'daily_complete_push';
        break;
      case 'session_2_reminder':
        title = '⚠️ Session 2 waiting';
        body = "You haven't started Session 2 yet. Tap to continue earning ECOIN";
        eventType = 'session_2_reminder_push';
        break;
    }

    // Check if push is enabled for user
    const { data: status } = await supabase
      .from('user_mining_status')
      .select('push_enabled')
      .eq('user_id', userId)
      .maybeSingle();

    if (!status?.push_enabled) {
      return new Response(
        JSON.stringify({ success: false, reason: 'push_disabled' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get latest push token
    const { data: tokens } = await supabase
      .from('user_push_tokens')
      .select('token')
      .eq('user_id', userId)
      .order('last_seen_at', { ascending: false })
      .limit(1);

    const pushToken = tokens?.[0]?.token;
    if (!pushToken) {
      return new Response(
        JSON.stringify({ success: false, reason: 'no_push_token' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`[Push] Sending ${payload.type || 'mining_ended'} to user:`, userId);

    // Send push notification
    const response = await fetch('https://onesignal.com/api/v1/notifications', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${ONESIGNAL_REST_API_KEY}`,
      },
      body: JSON.stringify({
        app_id: ONESIGNAL_APP_ID,
        include_player_ids: [pushToken],
        headings: { en: title },
        contents: { en: body },
        data: {
          type: payload.type || 'mining_ended',
          deepLink: 'ecoapp://home',
        },
        url: 'https://earth-buddy-app.lovable.app/home',
      }),
    });

    const result = await response.json();
    console.log('[Push] OneSignal response:', result);

    // Log event
    await supabase
      .from('notification_events')
      .insert({
        user_id: userId,
        event_type: eventType,
        channel: 'push',
        meta: { onesignal_id: result.id, type: payload.type },
      });

    return new Response(
      JSON.stringify({ success: response.ok, notification_id: result.id, type: payload.type }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('[Push] Error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
