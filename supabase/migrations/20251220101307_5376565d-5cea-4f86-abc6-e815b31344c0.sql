-- Update mining config to new rate: 0.1 ECO per 24h session = 0.004166666666666667 ECO per hour
-- 10 days at 0.1 ECO/day = 1 ECO total base mining

UPDATE mining_configs 
SET 
  base_rate_per_hour = 0.004166666666666667,
  updated_at = now()
WHERE id = (SELECT id FROM mining_configs ORDER BY created_at DESC LIMIT 1);