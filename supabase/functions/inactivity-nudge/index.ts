/**
 * Inactivity Nudge Edge Function
 * 
 * Scheduled job that runs every 6 hours to send re-engagement notifications
 * to users who haven't mined in 3+ days.
 * 
 * Priority order: Push → Email → SMS
 * Max 1 reminder per 24 hours across all channels combined.
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { Resend } from 'npm:resend@4.0.0';
import { isCronAuthorized, unauthorizedResponse } from '../_shared/cronAuth.ts';
import { oneSignalAuth } from "../_shared/onesignal.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Constants
const INACTIVITY_DAYS = 3;
const NUDGE_COOLDOWN_HOURS = 24;
const BATCH_SIZE = 50;

// Deep links
const APP_DEEP_LINK = 'eco://mining';
const WEB_FALLBACK = 'https://eco-app.lovable.app/home';

// Push notification copy
const PUSH_NOTIFICATION = {
  title: "We miss you! 🌍",
  body: "You haven't used Daily earn in 3 days. Open ECO and start a session to keep earning ECOIN.",
};

// Email templates - Option A
const EMAIL_SUBJECT = 'Your ECOIN is waiting';
const EMAIL_HTML = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; background-color: #000000; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; margin: 0 auto; padding: 48px 24px;">
    <tr>
      <td align="center">
        <h1 style="color: #00E676; font-size: 32px; margin-bottom: 8px; font-weight: 700;">🌍 ECOIN</h1>
        <h2 style="color: #FFFFFF; font-size: 24px; margin-bottom: 32px; font-weight: 600;">Hey there,</h2>
        <p style="color: #E0E0E0; font-size: 16px; line-height: 1.7; margin-bottom: 24px; text-align: left;">
          We noticed you haven't mined in a few days. Your next session is ready whenever you are.
        </p>
        <p style="color: #E0E0E0; font-size: 16px; line-height: 1.7; margin-bottom: 40px; text-align: left;">
          Open Eco App and tap <strong style="color: #00E676;">Start Earning</strong> to keep earning ECOIN and protect your streak.
        </p>
        <a href="${WEB_FALLBACK}" style="display: inline-block; background: linear-gradient(180deg, #00E676 0%, #00C853 100%); color: #000000; font-size: 16px; font-weight: 700; text-decoration: none; padding: 18px 56px; border-radius: 16px; box-shadow: 0 4px 16px rgba(0, 230, 118, 0.3);">
          Open Eco App
        </a>
        <p style="color: #666666; font-size: 12px; margin-top: 56px; line-height: 1.6;">
          You're receiving this because you have an Eco App account.<br>
          <a href="${WEB_FALLBACK}/settings" style="color: #666666; text-decoration: underline;">Manage notification preferences</a>
        </p>
      </td>
    </tr>
  </table>
</body>
</html>
`;

// SMS copy - Option A
const SMS_MESSAGE = "ECO App reminder: you haven't used Daily earn in 3 days. Open ECO and start a session to keep earning ECOIN.";

interface InactiveUser {
  user_id: string;
  email: string | null;
  push_enabled: boolean;
  email_enabled: boolean;
  sms_enabled: boolean;
  phone_e164: string | null;
  phone_verified: boolean;
  last_activity_at: string;
  last_nudge_sent_at: string | null;
}

async function sendPushNotification(
  userId: string,
  token: string
): Promise<boolean> {
  const ONESIGNAL_APP_ID = Deno.env.get('ONESIGNAL_APP_ID');
  const ONESIGNAL_REST_API_KEY = Deno.env.get('ONESIGNAL_REST_API_KEY');

  if (!ONESIGNAL_APP_ID || !ONESIGNAL_REST_API_KEY) {
    console.log('[Push] Missing OneSignal credentials');
    return false;
  }

  try {
    const response = await fetch('https://onesignal.com/api/v1/notifications', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': oneSignalAuth(ONESIGNAL_REST_API_KEY),
      },
      body: JSON.stringify({
        app_id: ONESIGNAL_APP_ID,
        include_player_ids: [token],
        headings: { en: PUSH_NOTIFICATION.title },
        contents: { en: PUSH_NOTIFICATION.body },
        data: {
          type: 'inactivity_nudge',
          deepLink: APP_DEEP_LINK,
        },
        url: WEB_FALLBACK,
      }),
    });

    const result = await response.json();
    console.log('[Push] OneSignal response:', result);
    return response.ok && result.id;
  } catch (error) {
    console.error('[Push] Error:', error);
    return false;
  }
}

async function sendEmailNudge(
  email: string,
  resend: Resend
): Promise<boolean> {
  try {
    const { error } = await resend.emails.send({
      from: 'Eco App <noreply@eco-app.lovable.app>',
      to: [email],
      subject: EMAIL_SUBJECT,
      html: EMAIL_HTML,
    });

    if (error) {
      console.error('[Email] Resend error:', error);
      return false;
    }
    return true;
  } catch (error) {
    console.error('[Email] Error:', error);
    return false;
  }
}

async function sendSmsNudge(
  phone: string
): Promise<boolean> {
  const TWILIO_ACCOUNT_SID = Deno.env.get('TWILIO_ACCOUNT_SID');
  const TWILIO_AUTH_TOKEN = Deno.env.get('TWILIO_AUTH_TOKEN');
  const TWILIO_PHONE_NUMBER = Deno.env.get('TWILIO_PHONE_NUMBER');

  if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_PHONE_NUMBER) {
    console.log('[SMS] Missing Twilio credentials');
    return false;
  }

  try {
    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': 'Basic ' + btoa(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`),
        },
        body: new URLSearchParams({
          To: phone,
          From: TWILIO_PHONE_NUMBER,
          Body: SMS_MESSAGE,
        }).toString(),
      }
    );

    const result = await response.json();
    console.log('[SMS] Twilio response:', result);
    return response.ok && result.sid;
  } catch (error) {
    console.error('[SMS] Error:', error);
    return false;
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
    const resendApiKey = Deno.env.get('RESEND_API_KEY');

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const resend = resendApiKey ? new Resend(resendApiKey) : null;

    // Calculate thresholds
    const inactivityThreshold = new Date();
    inactivityThreshold.setDate(inactivityThreshold.getDate() - INACTIVITY_DAYS);

    const nudgeCooldownThreshold = new Date();
    nudgeCooldownThreshold.setHours(nudgeCooldownThreshold.getHours() - NUDGE_COOLDOWN_HOURS);

    console.log(`[Nudge] Finding users inactive since ${inactivityThreshold.toISOString()}`);
    console.log(`[Nudge] Cooldown threshold: ${nudgeCooldownThreshold.toISOString()}`);

    // Find inactive users who need nudging
    const { data: inactiveUsers, error: queryError } = await supabase
      .from('user_mining_status')
      .select(`
        user_id,
        push_enabled,
        email_enabled,
        sms_enabled,
        phone_e164,
        phone_verified,
        last_activity_at,
        last_nudge_sent_at
      `)
      .eq('is_mining', false)
      .lte('last_activity_at', inactivityThreshold.toISOString())
      .or(`last_nudge_sent_at.is.null,last_nudge_sent_at.lte.${nudgeCooldownThreshold.toISOString()}`)
      .limit(BATCH_SIZE);

    if (queryError) {
      throw queryError;
    }

    console.log(`[Nudge] Found ${inactiveUsers?.length || 0} users to nudge`);

    const stats = { push: 0, email: 0, sms: 0, skipped: 0 };

    for (const user of inactiveUsers || []) {
      let sent = false;
      let channel = '';

      // Get user email from auth.users
      const { data: authUser } = await supabase.auth.admin.getUserById(user.user_id);
      const email = authUser?.user?.email;

      // Get push token
      const { data: tokens } = await supabase
        .from('user_push_tokens')
        .select('token')
        .eq('user_id', user.user_id)
        .order('last_seen_at', { ascending: false })
        .limit(1);

      const pushToken = tokens?.[0]?.token;

      // Priority 1: Push
      if (!sent && user.push_enabled && pushToken) {
        sent = await sendPushNotification(user.user_id, pushToken);
        if (sent) {
          channel = 'push';
          stats.push++;
        }
      }

      // Priority 2: Email
      if (!sent && user.email_enabled && email && resend) {
        sent = await sendEmailNudge(email, resend);
        if (sent) {
          channel = 'email';
          stats.email++;
        }
      }

      // Priority 3: SMS (only if verified)
      if (!sent && user.sms_enabled && user.phone_e164 && user.phone_verified) {
        sent = await sendSmsNudge(user.phone_e164);
        if (sent) {
          channel = 'sms';
          stats.sms++;
        }
      }

      // Update nudge tracking if sent
      if (sent) {
        await supabase
          .from('user_mining_status')
          .update({
            last_nudge_sent_at: new Date().toISOString(),
            last_nudge_channel: channel,
          })
          .eq('user_id', user.user_id);

        // Log event
        await supabase
          .from('notification_events')
          .insert({
            user_id: user.user_id,
            event_type: `inactivity_${channel}`,
            channel,
            meta: { reason: 'inactivity', days_inactive: INACTIVITY_DAYS },
          });

        console.log(`[Nudge] Sent ${channel} to user ${user.user_id}`);
      } else {
        stats.skipped++;
        console.log(`[Nudge] Skipped user ${user.user_id} (no available channel)`);
      }
    }

    console.log('[Nudge] Complete:', stats);

    return new Response(
      JSON.stringify({ success: true, stats }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('[Nudge] Fatal error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
