/**
 * Phone Verification Edge Function
 * 
 * Handles sending and verifying OTP codes for SMS notification setup.
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface SendOtpRequest {
  action: 'send';
  phone: string;
}

interface VerifyOtpRequest {
  action: 'verify';
  phone: string;
  code: string;
}

type RequestBody = SendOtpRequest | VerifyOtpRequest;

function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function isValidE164(phone: string): boolean {
  return /^\+[1-9]\d{6,14}$/.test(phone);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const TWILIO_ACCOUNT_SID = Deno.env.get('TWILIO_ACCOUNT_SID');
    const TWILIO_AUTH_TOKEN = Deno.env.get('TWILIO_AUTH_TOKEN');
    const TWILIO_PHONE_NUMBER = Deno.env.get('TWILIO_PHONE_NUMBER');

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
    const body: RequestBody = await req.json();

    if (body.action === 'send') {
      // Validate phone format
      if (!isValidE164(body.phone)) {
        return new Response(
          JSON.stringify({ error: 'Invalid phone number format. Use E.164 format (e.g., +1234567890)' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_PHONE_NUMBER) {
        return new Response(
          JSON.stringify({ error: 'SMS service not configured' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Generate OTP and save
      const otp = generateOtp();
      const expiresAt = new Date();
      expiresAt.setMinutes(expiresAt.getMinutes() + 10); // 10 minute expiry

      // Store hashed OTP via SECURITY DEFINER RPC (plaintext never persisted)
      const { error: hashErr } = await supabase.rpc('set_phone_otp', {
        p_user_id: userId,
        p_phone: body.phone,
        p_code: otp,
        p_expires_at: expiresAt.toISOString(),
      });
      if (hashErr) {
        console.error('[SMS] Failed to store OTP hash:', hashErr);
        return new Response(
          JSON.stringify({ error: 'Failed to prepare verification' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Send SMS via Twilio
      const smsResponse = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'Authorization': 'Basic ' + btoa(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`),
          },
          body: new URLSearchParams({
            To: body.phone,
            From: TWILIO_PHONE_NUMBER,
            Body: `Your Eco App verification code is: ${otp}. Valid for 10 minutes.`,
          }).toString(),
        }
      );

      const smsResult = await smsResponse.json();
      
      if (!smsResponse.ok) {
        console.error('[SMS] Twilio error:', smsResult);
        return new Response(
          JSON.stringify({ error: 'Failed to send verification code' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      console.log('[SMS] Verification code sent to', body.phone);

      return new Response(
        JSON.stringify({ success: true, message: 'Verification code sent' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );

    } else if (body.action === 'verify') {
      // Verify via SECURITY DEFINER RPC (constant-time crypt comparison, deletes on success)
      const { data: result, error: verifyErr } = await supabase.rpc('verify_phone_otp', {
        p_user_id: userId,
        p_phone: body.phone,
        p_code: body.code,
      });

      if (verifyErr) {
        console.error('[SMS] verify_phone_otp error:', verifyErr);
        return new Response(
          JSON.stringify({ error: 'Verification failed' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const ok = result && (result as any).ok === true;
      if (!ok) {
        const code = (result as any)?.error ?? 'invalid';
        const messageMap: Record<string, string> = {
          no_pending: 'No verification pending',
          phone_mismatch: 'Phone number mismatch',
          expired: 'Verification code expired',
          invalid: 'Invalid verification code',
        };
        return new Response(
          JSON.stringify({ error: messageMap[code] ?? 'Invalid verification code' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Mark as verified on user_mining_status (service role bypasses protect trigger)
      await supabase
        .from('user_mining_status')
        .upsert({
          user_id: userId,
          phone_e164: body.phone,
          phone_verified: true,
          sms_enabled: true,
        }, { onConflict: 'user_id' });

      console.log('[SMS] Phone verified for user', userId);

      return new Response(
        JSON.stringify({ success: true, message: 'Phone verified successfully' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Invalid action' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('[Phone] Error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
