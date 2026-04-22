DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'calculate-carbon-credits-daily') THEN
    PERFORM cron.unschedule('calculate-carbon-credits-daily');
  END IF;
END $$;

SELECT cron.schedule(
  'calculate-carbon-credits-daily',
  '15 3 * * *',
  $$
  SELECT net.http_post(
    url := 'https://wihlzxhvqjjacictzzjb.supabase.co/functions/v1/calculate-carbon-credits',
    headers := '{"Content-Type":"application/json","Authorization":"Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndpaGx6eGh2cWpqYWNpY3R6empiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTI2NTk3NzAsImV4cCI6MjA2ODIzNTc3MH0.9GncxRl-8V2piMSnxgTS5XOMJn5Q5dIknGNWiUAdhco"}'::jsonb,
    body := jsonb_build_object('triggered_at', now())
  ) AS request_id;
  $$
);