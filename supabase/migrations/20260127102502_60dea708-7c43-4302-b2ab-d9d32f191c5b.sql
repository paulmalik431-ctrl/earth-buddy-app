-- Add mining session tracking fields to user_mining_status table
ALTER TABLE user_mining_status 
ADD COLUMN IF NOT EXISTS mining_session_number integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS mining_session_started_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS mining_session_ends_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS mining_day_anchor_date date;

-- Create index for efficient queries
CREATE INDEX IF NOT EXISTS idx_user_mining_status_session_number ON user_mining_status(mining_session_number);
CREATE INDEX IF NOT EXISTS idx_user_mining_status_day_anchor ON user_mining_status(mining_day_anchor_date);

-- Update mining_configs to have 12-hour sessions instead of 24
UPDATE mining_configs SET session_length_hours = 12 WHERE session_length_hours = 24;

-- Add comments for clarity
COMMENT ON COLUMN user_mining_status.mining_session_number IS '0 = no session started today, 1 = session 1 in progress or completed, 2 = session 2 in progress or completed';
COMMENT ON COLUMN user_mining_status.mining_day_anchor_date IS 'Date when the daily cycle started, used to reset session_number on new day';