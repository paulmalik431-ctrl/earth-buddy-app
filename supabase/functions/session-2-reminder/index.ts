/**
 * Session 2 Reminder Edge Function
 * 
 * Scheduled job that checks for users who completed Session 1 more than 2 hours ago
 * but haven't started Session 2 yet. Sends a reminder push notification.
 * 
 * Should be triggered by a cron job every hour.
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { isCronAuthorized, unauthorizedResponse } from '../_shared/cronAuth.ts';
import { oneSignalAuth } from "../_shared/onesignal.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Send reminder 2 hours after Session 1 ends
const REMINDER_DELAY_HOURS = 2;
const BATCH_SIZE = 50;

// Exact notification copy
const REMINDER_NOTIFICATION = {
  title: 'Keep your streak alive',
  body: 'Session 2 is waiting. Open ECO and start it to earn more ECOIN today.',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  if (!isCronAuthorized(req)) {
    return unauthorizedResponse(corsHeaders);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const ONESIGNAL_APP_ID = Deno.env.get('ONESIGNAL_APP_ID');
    const ONESIGNAL_REST_API_KEY = Deno.env.get('ONESIGNAL_REST_API_KEY');

    if (!ONESIGNAL_APP_ID || !ONESIGNAL_REST_API_KEY) {
      console.log('[Session2Reminder] OneSignal not configured');
      return new Response(
        JSON.stringify({ error: 'Missing OneSignal credentials' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Calculate threshold: Session 1 ended more than 2 hours ago
    const reminderThreshold = new Date();
    reminderThreshold.setHours(reminderThreshold.getHours() - REMINDER_DELAY_HOURS);

    // Today's date for anchor check
    const today = new Date().toISOString().split('T')[0];

    console.log(`[Session2Reminder] Finding users with Session 1 ended before ${reminderThreshold.toISOString()}`);

    // Find users who:
    // 1. Have mining_session_number = 1 (completed session 1, waiting for session 2)
    // 2. Are NOT currently mining
    // 3. Session ended more than 2 hours ago
    // 4. Day anchor is today (so we don't remind about old sessions)
    const { data: waitingUsers, error: queryError } = await supabase
      .from('user_mining_status')
      .select(`
        user_id,
        push_enabled,
        mining_session_ends_at,
        mining_session_number
      `)
      .eq('mining_session_number', 1)
      .eq('is_mining', false)
      .eq('mining_day_anchor_date', today)
      .lte('mining_session_ends_at', reminderThreshold.toISOString())
      .limit(BATCH_SIZE);

    if (queryError) {
      throw queryError;
    }

    console.log(`[Session2Reminder] Found ${waitingUsers?.length || 0} users to remind`);

    let sent = 0;
    let skipped = 0;

    for (const user of waitingUsers || []) {
      if (!user.push_enabled) {
        skipped++;
        continue;
      }

      // Get push token
      const { data: tokens } = await supabase
        .from('user_push_tokens')
        .select('token')
        .eq('user_id', user.user_id)
        .order('last_seen_at', { ascending: false })
        .limit(1);

      const pushToken = tokens?.[0]?.token;
      if (!pushToken) {
        skipped++;
        continue;
      }

      // Check if we already sent this reminder today
      const { count } = await supabase
        .from('notification_events')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.user_id)
        .eq('event_type', 'session_2_reminder_push')
        .gte('created_at', today);

      if (count && count > 0) {
        console.log(`[Session2Reminder] Already reminded user ${user.user_id} today`);
        skipped++;
        continue;
      }

      // Send reminder
      const response = await fetch('https://onesignal.com/api/v1/notifications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': oneSignalAuth(ONESIGNAL_REST_API_KEY),
        },
        body: JSON.stringify({
          app_id: ONESIGNAL_APP_ID,
          include_player_ids: [pushToken],
          headings: { en: REMINDER_NOTIFICATION.title },
          contents: { en: REMINDER_NOTIFICATION.body },
          data: {
            type: 'session_2_reminder',
            deepLink: 'eco://mining',
          },
          url: 'https://eco-app.lovable.app/home',
        }),
      });

      const result = await response.json();

      if (response.ok) {
        sent++;
        
        // Log event
        await supabase
          .from('notification_events')
          .insert({
            user_id: user.user_id,
            event_type: 'session_2_reminder_push',
            channel: 'push',
            meta: { onesignal_id: result.id },
          });

        console.log(`[Session2Reminder] Sent reminder to user ${user.user_id}`);
      } else {
        console.log(`[Session2Reminder] Failed to send to user ${user.user_id}:`, result);
        skipped++;
      }
    }

    console.log(`[Session2Reminder] Complete: sent=${sent}, skipped=${skipped}`);

    return new Response(
      JSON.stringify({ success: true, stats: { sent, skipped } }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('[Session2Reminder] Fatal error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
