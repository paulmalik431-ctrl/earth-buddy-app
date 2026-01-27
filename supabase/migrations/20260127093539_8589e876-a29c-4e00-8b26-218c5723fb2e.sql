-- Enable required extensions for scheduled jobs
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Grant usage on cron schema
GRANT USAGE ON SCHEMA cron TO postgres;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA cron TO postgres;

-- Schedule inactivity nudge job to run every 6 hours
SELECT cron.schedule(
  'inactivity-nudge-job',
  '0 */6 * * *', -- Every 6 hours at minute 0
  $$
  SELECT
    net.http_post(
      url := 'https://wihlzxhvqjjacictzzjb.supabase.co/functions/v1/inactivity-nudge',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndpaGx6eGh2cWpqYWNpY3R6empiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTI2NTk3NzAsImV4cCI6MjA2ODIzNTc3MH0.9GncxRl-8V2piMSnxgTS5XOMJn5Q5dIknGNWiUAdhco'
      ),
      body := jsonb_build_object('triggered_by', 'cron')
    ) AS request_id;
  $$
);