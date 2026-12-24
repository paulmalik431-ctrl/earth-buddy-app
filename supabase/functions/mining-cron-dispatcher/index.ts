/**
 * Mining Cron Dispatcher
 * 
 * Scheduled function that runs every 5 minutes via pg_cron.
 * Handles THREE automated notification scenarios:
 * 
 * 1. MINING ENDED — session ended, user hasn't restarted yet
 *    → "Earning Complete ⛏️" notification
 * 
 * 2. SESSION 2 REMINDER — Session 1 ended 2+ hours ago, Session 2 not started
 *    → "Keep your streak alive" notification
 * 
 * 3. DAILY REMINDER — User hasn't mined at all today
 *    → "Don't miss today" notification
 * 
 * Each scenario is deduplicated via notification_events so users
 * never receive the same notification twice in a day.
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { isCronAuthorized, unauthorizedResponse } from '../_shared/cronAuth.ts';
import { oneSignalAuth } from "../_shared/onesignal.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const BATCH_SIZE = 100;

interface NotificationPayload {
  userId: string;
  token: string;
  title: string;
  body: string;
  eventType: string;
  data?: Record<string, string>;
}

async function sendOneSignalNotification(
  payload: NotificationPayload,
  appId: string,
  restApiKey: string,
): Promise<{ ok: boolean; id?: string; recipients?: number }> {
  try {
    // Try player ID first
    const onesignalPayload: Record<string, unknown> = {
      app_id: appId,
      headings: { en: payload.title },
      contents: { en: payload.body },
      data: {
        type: payload.eventType,
        deepLink: 'eco://mining',
        ...(payload.data || {}),
      },
      url: 'https://eco-app.lovable.app/home',
      include_player_ids: [payload.token],
    };

    const response = await fetch('https://onesignal.com/api/v1/notifications', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: oneSignalAuth(restApiKey),
      },
      body: JSON.stringify(onesignalPayload),
    });

    const result = await response.json();

    // Fallback to external_user_id if player ID yielded 0 recipients
    if (response.ok && result.recipients === 0) {
      console.log(`[Cron] Player ID miss for ${payload.userId.slice(0, 8)}, trying external_user_id`);
      const fallback = {
        ...onesignalPayload,
        include_external_user_ids: [payload.userId],
      };
      delete (fallback as Record<string, unknown>).include_player_ids;

      const retryRes = await fetch('https://onesignal.com/api/v1/notifications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: oneSignalAuth(restApiKey),
        },
        body: JSON.stringify(fallback),
      });
      const retryResult = await retryRes.json();
      return { ok: retryRes.ok, id: retryResult.id, recipients: retryResult.recipients };
    }

    return { ok: response.ok, id: result.id, recipients: result.recipients };
  } catch (error) {
    console.error(`[Cron] OneSignal error for ${payload.userId.slice(0, 8)}:`, error);
    return { ok: false };
  }
}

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
      console.log('[Cron] OneSignal not configured — skipping');
      return new Response(
        JSON.stringify({ success: true, skipped: true, reason: 'OneSignal not configured' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    const stats = { mining_ended: 0, session2_reminder: 0, daily_reminder: 0, skipped: 0 };

    // Helper: get push token for a user
    async function getToken(userId: string): Promise<string | null> {
      const { data } = await supabase
        .from('user_push_tokens')
        .select('token')
        .eq('user_id', userId)
        .order('last_seen_at', { ascending: false })
        .limit(1);
      return data?.[0]?.token || null;
    }

    // Helper: check if notification already sent today
    async function alreadySentToday(userId: string, eventType: string): Promise<boolean> {
      const { count } = await supabase
        .from('notification_events')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('event_type', eventType)
        .gte('created_at', todayStr);
      return (count || 0) > 0;
    }

    // Helper: log notification event
    async function logEvent(userId: string, eventType: string, meta: Record<string, unknown>) {
      await supabase.from('notification_events').insert({
        user_id: userId,
        event_type: eventType,
        channel: 'push',
        meta,
      });
    }

    // ──────────────────────────────────────────────
    // SCENARIO 1: Mining session ended, user not mining
    // Find users whose mining_end_at is in the past and is_mining is false
    // but they haven't been notified yet today
    // ──────────────────────────────────────────────
    console.log('[Cron] Checking for ended mining sessions...');

    const { data: endedUsers } = await supabase
      .from('user_mining_status')
      .select('user_id, push_enabled, mining_end_at, last_mining_ended_at')
      .eq('is_mining', false)
      .eq('push_enabled', true)
      .not('last_mining_ended_at', 'is', null)
      .gte('last_mining_ended_at', new Date(now.getTime() - 30 * 60 * 1000).toISOString()) // ended within last 30 min
      .limit(BATCH_SIZE);

    for (const user of endedUsers || []) {
      if (await alreadySentToday(user.user_id, 'mining_ended_push')) {
        stats.skipped++;
        continue;
      }

      const token = await getToken(user.user_id);
      if (!token) { stats.skipped++; continue; }

      const result = await sendOneSignalNotification(
        {
          userId: user.user_id,
          token,
          title: 'Daily earn complete',
          body: 'Your session has ended. Open ECO to collect your ECOIN and start the next one.',
          eventType: 'mining_ended',
        },
        ONESIGNAL_APP_ID,
        ONESIGNAL_REST_API_KEY,
      );

      if (result.ok) {
        stats.mining_ended++;
        await logEvent(user.user_id, 'mining_ended_push', {
          onesignal_id: result.id,
          recipients: result.recipients,
        });
        console.log(`[Cron] mining_ended → ${user.user_id.slice(0, 8)}`);
      } else {
        stats.skipped++;
      }
    }

    // ──────────────────────────────────────────────
    // SCENARIO 2: Session 2 reminder (2h after Session 1 ended)
    // ──────────────────────────────────────────────
    console.log('[Cron] Checking for Session 2 reminders...');

    const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);

    const { data: session2Users } = await supabase
      .from('user_mining_status')
      .select('user_id, push_enabled, mining_session_number, mining_session_ends_at')
      .eq('mining_session_number', 1)
      .eq('is_mining', false)
      .eq('push_enabled', true)
      .eq('mining_day_anchor_date', todayStr)
      .lte('mining_session_ends_at', twoHoursAgo.toISOString())
      .limit(BATCH_SIZE);

    for (const user of session2Users || []) {
      if (await alreadySentToday(user.user_id, 'session_2_reminder_push')) {
        stats.skipped++;
        continue;
      }

      const token = await getToken(user.user_id);
      if (!token) { stats.skipped++; continue; }

      const result = await sendOneSignalNotification(
        {
          userId: user.user_id,
          token,
          title: 'Keep your streak alive 🔥',
          body: 'Session 2 is waiting. Open ECO and start it to earn more ECOIN today.',
          eventType: 'session_2_reminder',
        },
        ONESIGNAL_APP_ID,
        ONESIGNAL_REST_API_KEY,
      );

      if (result.ok) {
        stats.session2_reminder++;
        await logEvent(user.user_id, 'session_2_reminder_push', {
          onesignal_id: result.id,
        });
        console.log(`[Cron] session2_reminder → ${user.user_id.slice(0, 8)}`);
      } else {
        stats.skipped++;
      }
    }

    // ──────────────────────────────────────────────
    // SCENARIO 3: Daily reminder — haven't mined today at all
    // (runs only after 12:00 UTC to give users time to mine)
    // ──────────────────────────────────────────────
    const currentHourUTC = now.getUTCHours();
    if (currentHourUTC >= 9) {
      console.log('[Cron] Checking for daily reminders...');

      const { data: dailyUsers } = await supabase
        .from('user_mining_status')
        .select('user_id, push_enabled, mining_day_anchor_date')
        .eq('is_mining', false)
        .eq('push_enabled', true)
        .or(`mining_day_anchor_date.is.null,mining_day_anchor_date.neq.${todayStr}`)
        .limit(BATCH_SIZE);

      for (const user of dailyUsers || []) {
        if (await alreadySentToday(user.user_id, 'daily_reminder_push')) {
          stats.skipped++;
          continue;
        }

        const token = await getToken(user.user_id);
        if (!token) { stats.skipped++; continue; }

        const result = await sendOneSignalNotification(
          {
            userId: user.user_id,
            token,
            title: "Don't Miss Your Rewards 🌱",
            body: "You haven't started Daily earn today. Open ECO to start a session and keep your streak.",
            eventType: 'daily_reminder',
          },
          ONESIGNAL_APP_ID,
          ONESIGNAL_REST_API_KEY,
        );

        if (result.ok) {
          stats.daily_reminder++;
          await logEvent(user.user_id, 'daily_reminder_push', {
            onesignal_id: result.id,
          });
          console.log(`[Cron] daily_reminder → ${user.user_id.slice(0, 8)}`);
        } else {
          stats.skipped++;
        }
      }
    } else {
      console.log(`[Cron] Skipping daily reminders (UTC hour ${currentHourUTC} < 9)`);
    }

    console.log('[Cron] Complete:', stats);

    return new Response(
      JSON.stringify({ success: true, stats, timestamp: now.toISOString() }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (error) {
    console.error('[Cron] Fatal error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
