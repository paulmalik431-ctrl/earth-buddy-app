-- Drop and recreate crons with service role key from postgres settings
DO $$ BEGIN PERFORM cron.unschedule('mining-session-dispatcher'); 
EXCEPTION WHEN OTHERS THEN NULL; END $$;
DO $$ BEGIN PERFORM cron.unschedule('daily-mining-reminder'); 
EXCEPTION WHEN OTHERS THEN NULL; END $$;
DO $$ BEGIN PERFORM cron.unschedule('inactivity-nudge'); 
EXCEPTION WHEN OTHERS THEN NULL; END $$;

SELECT cron.schedule(
  'mining-session-dispatcher',
  '*/5 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://wihlzxhvqjjacictzzjb.supabase.co/functions/v1/mining-cron-dispatcher',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key', true)
    ),
    body := '{}'::jsonb
  )
  $$
);

SELECT cron.schedule(
  'daily-mining-reminder',
  '0 15 * * *',
  $$
  SELECT net.http_post(
    url := 'https://wihlzxhvqjjacictzzjb.supabase.co/functions/v1/daily-mining-reminder',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key', true)
    ),
    body := '{}'::jsonb
  )
  $$
);

SELECT cron.schedule(
  'inactivity-nudge',
  '0 */6 * * *',
  $$
  SELECT net.http_post(
    url := 'https://wihlzxhvqjjacictzzjb.supabase.co/functions/v1/inactivity-nudge',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key', true)
    ),
    body := '{}'::jsonb
  )
  $$
);