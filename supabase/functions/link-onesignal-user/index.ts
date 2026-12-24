import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';
import { oneSignalAuth } from "../_shared/onesignal.ts";

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
    const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
    const ONESIGNAL_APP_ID = Deno.env.get('ONESIGNAL_APP_ID')!;
    const ONESIGNAL_REST_API_KEY = Deno.env.get('ONESIGNAL_REST_API_KEY')!;

    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return new Response(JSON.stringify({ error: 'Not authenticated' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const { onesignal_id } = await req.json();
    if (!onesignal_id) {
      return new Response(JSON.stringify({ error: 'onesignal_id required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Link external_id via OneSignal REST API (server-side, no bridge needed)
    const response = await fetch(
      `https://onesignal.com/api/v1/apps/${ONESIGNAL_APP_ID}/users/by/onesignal_id/${onesignal_id}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': oneSignalAuth(ONESIGNAL_REST_API_KEY),
        },
        body: JSON.stringify({
          aliases: { external_id: user.id }
        }),
      }
    );

    const result = await response.json();
    console.log('[link-onesignal] Result:', JSON.stringify(result));

    // Also save to user_push_tokens as backup
    const supabaseAdmin = createClient(
      SUPABASE_URL,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    await supabaseAdmin.from('user_push_tokens').upsert({
      user_id: user.id,
      token: onesignal_id,
      platform: 'android',
      last_seen_at: new Date().toISOString(),
    }, { onConflict: 'user_id,token' });

    return new Response(
      JSON.stringify({ success: response.ok, result }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('[link-onesignal-user] Error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
