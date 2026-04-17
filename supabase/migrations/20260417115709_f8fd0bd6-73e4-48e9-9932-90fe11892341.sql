-- Drop existing schedules if they exist (idempotent)
DO $$ BEGIN PERFORM cron.unschedule('mining-session-dispatcher'); EXCEPTION WHEN OTHERS THEN NULL; END $$;
DO $$ BEGIN PERFORM cron.unschedule('daily-mining-reminder'); EXCEPTION WHEN OTHERS THEN NULL; END $$;
DO $$ BEGIN PERFORM cron.unschedule('inactivity-nudge'); EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- Mining session dispatcher: every 5 minutes
SELECT cron.schedule(
  'mining-session-dispatcher',
  '*/5 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://wihlzxhvqjjacictzzjb.supabase.co/functions/v1/mining-cron-dispatcher',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndpaGx6eGh2cWpqYWNpY3R6empiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTI2NTk3NzAsImV4cCI6MjA2ODIzNTc3MH0.9GncxRl-8V2piMSnxgTS5XOMJn5Q5dIknGNWiUAdhco'
    ),
    body := '{}'::jsonb
  )
  $$
);

-- Daily mining reminder: 18:00 Africa/Nairobi == 15:00 UTC
SELECT cron.schedule(
  'daily-mining-reminder',
  '0 15 * * *',
  $$
  SELECT net.http_post(
    url := 'https://wihlzxhvqjjacictzzjb.supabase.co/functions/v1/daily-mining-reminder',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndpaGx6eGh2cWpqYWNpY3R6empiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTI2NTk3NzAsImV4cCI6MjA2ODIzNTc3MH0.9GncxRl-8V2piMSnxgTS5XOMJn5Q5dIknGNWiUAdhco'
    ),
    body := '{}'::jsonb
  )
  $$
);

-- Inactivity nudge: every 6 hours
SELECT cron.schedule(
  'inactivity-nudge',
  '0 */6 * * *',
  $$
  SELECT net.http_post(
    url := 'https://wihlzxhvqjjacictzzjb.supabase.co/functions/v1/inactivity-nudge',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndpaGx6eGh2cWpqYWNpY3R6empiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTI2NTk3NzAsImV4cCI6MjA2ODIzNTc3MH0.9GncxRl-8V2piMSnxgTS5XOMJn5Q5dIknGNWiUAdhco'
    ),
    body := '{}'::jsonb
  )
  $$
);