-- Update mining config to new rate: 100 ECO over 365 days
-- 100 / (365 * 24) = 0.011415525 ECO/hour
UPDATE mining_configs 
SET 
  base_rate_per_hour = 0.011415525,
  session_length_hours = 24
WHERE id IN (SELECT id FROM mining_configs ORDER BY created_at DESC LIMIT 1);

-- If no config exists, insert the default
INSERT INTO mining_configs (
  base_rate_per_hour,
  session_length_hours,
  streak_step_pct,
  streak_cap_pct,
  seasonal_multiplier
)
SELECT 
  0.011415525,
  24,
  0.05,
  0.50,
  1.0
WHERE NOT EXISTS (SELECT 1 FROM mining_configs LIMIT 1);