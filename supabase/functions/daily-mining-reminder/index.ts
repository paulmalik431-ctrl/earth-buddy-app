/**
 * Daily Mining Reminder Edge Function
 * 
 * Scheduled job that checks for users who haven't mined today
 * and sends a reminder push notification.
 * 
 * Should be triggered by a cron job once per day (e.g., at 12:00 UTC).
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const BATCH_SIZE = 100;

// Exact notification copy
const DAILY_REMINDER = {
  title: "Don't miss today",
  body: 'Tap Start Mining to keep earning ECOIN today.',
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
      console.log('[DailyReminder] OneSignal not configured');
      return new Response(
        JSON.stringify({ error: 'Missing OneSignal credentials' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Today's date
    const today = new Date().toISOString().split('T')[0];

    console.log(`[DailyReminder] Finding users who haven't mined today (${today})`);

    // Find users who:
    // 1. Have push enabled
    // 2. Are NOT currently mining
    // 3. Haven't mined today (mining_day_anchor_date != today OR is null)
    const { data: users, error: queryError } = await supabase
      .from('user_mining_status')
      .select(`
        user_id,
        push_enabled,
        mining_day_anchor_date,
        last_activity_at
      `)
      .eq('push_enabled', true)
      .eq('is_mining', false)
      .or(`mining_day_anchor_date.is.null,mining_day_anchor_date.neq.${today}`)
      .limit(BATCH_SIZE);

    if (queryError) {
      throw queryError;
    }

    console.log(`[DailyReminder] Found ${users?.length || 0} users to remind`);

    let sent = 0;
    let skipped = 0;

    for (const user of users || []) {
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

      // Check if we already sent daily reminder today
      const { count } = await supabase
        .from('notification_events')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.user_id)
        .eq('event_type', 'daily_reminder_push')
        .gte('created_at', today);

      if (count && count > 0) {
        console.log(`[DailyReminder] Already reminded user ${user.user_id} today`);
        skipped++;
        continue;
      }

      // Send reminder
      const response = await fetch('https://onesignal.com/api/v1/notifications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Basic ${ONESIGNAL_REST_API_KEY}`,
        },
        body: JSON.stringify({
          app_id: ONESIGNAL_APP_ID,
          include_player_ids: [pushToken],
          headings: { en: DAILY_REMINDER.title },
          contents: { en: DAILY_REMINDER.body },
          data: {
            type: 'daily_reminder',
            deepLink: 'eco://mining',
          },
          url: 'https://earth-buddy-app.lovable.app/home',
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
            event_type: 'daily_reminder_push',
            channel: 'push',
            meta: { onesignal_id: result.id },
          });

        console.log(`[DailyReminder] Sent reminder to user ${user.user_id}`);
      } else {
        console.log(`[DailyReminder] Failed to send to user ${user.user_id}:`, result);
        skipped++;
      }
    }

    console.log(`[DailyReminder] Complete: sent=${sent}, skipped=${skipped}`);

    return new Response(
      JSON.stringify({ success: true, stats: { sent, skipped } }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('[DailyReminder] Fatal error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
