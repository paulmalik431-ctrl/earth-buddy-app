/**
 * Send Mining Push Notification
 * 
 * Sends push notifications for mining session events:
 * - session_1_ended: Prompts user to continue to Session 2
 * - daily_complete: Session 2 ended, daily cycle complete
 * - session_2_reminder: 2 hours after Session 1, user hasn't started Session 2
 * 
 * Deep links to eco://mining for native app
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RequestBody {
  type?: 'session_1_ended' | 'daily_complete' | 'session_2_reminder';
}

// Exact notification copy as specified
const NOTIFICATIONS = {
  session_1_ended: {
    title: 'Mining paused',
    body: 'Session 1 is complete. Tap Continue Mining to start Session 2 and keep earning ECOIN.',
  },
  daily_complete: {
    title: 'Daily mining complete',
    body: 'You finished today\'s mining. Come back tomorrow to start Session 1 again.',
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
    } catch {
      // Default to session_1_ended if no body
    }

    const notificationType = payload.type || 'session_1_ended';
    const notification = NOTIFICATIONS[notificationType] || NOTIFICATIONS.session_1_ended;
    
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

    console.log(`[Push] Sending ${notificationType} to user:`, userId);

    // Send push notification via OneSignal
    const response = await fetch('https://onesignal.com/api/v1/notifications', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${ONESIGNAL_REST_API_KEY}`,
      },
      body: JSON.stringify({
        app_id: ONESIGNAL_APP_ID,
        include_player_ids: [pushToken],
        headings: { en: notification.title },
        contents: { en: notification.body },
        data: {
          type: notificationType,
          deepLink: 'eco://mining',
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
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
