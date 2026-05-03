ALTER TABLE public.mining_sessions
ADD COLUMN IF NOT EXISTS mining_session_number integer NOT NULL DEFAULT 1
CHECK (mining_session_number IN (1, 2));

CREATE INDEX IF NOT EXISTS idx_mining_sessions_user_session_number
ON public.mining_sessions(user_id, mining_session_number, started_at DESC);

NOTIFY pgrst, 'reload schema';