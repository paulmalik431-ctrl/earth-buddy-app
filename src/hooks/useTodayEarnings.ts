/**
 * useTodayEarnings — sum of mining/positive ECOIN transactions for the
 * current calendar day in Africa/Nairobi (UTC+3).
 *
 * Filtering by Nairobi-day boundaries (not raw UTC) prevents the dashboard
 * "TODAY" counter from showing wildly inflated lifetime totals when the UTC
 * boundary differs from the user's local day.
 */
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuthSession } from '@/hooks/useAuthSession';
import { getNairobiTodayUtcBounds } from '@/lib/nairobiTime';

export function useTodayEarnings() {
  const { userId } = useAuthSession();
  const [todayEarnings, setTodayEarnings] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchToday = useCallback(async () => {
    if (!userId) {
      setTodayEarnings(0);
      setIsLoading(false);
      return;
    }
    try {
      const { startUtcIso, endUtcIso } = getNairobiTodayUtcBounds();
      const { data, error } = await supabase
        .from('transactions')
        .select('amount, type')
        .eq('user_id', userId)
        .gte('created_at', startUtcIso)
        .lt('created_at', endUtcIso);

      if (error || !data) {
        setTodayEarnings(0);
        return;
      }
      const sum = data.reduce((acc, row: any) => {
        const amt = Number(row.amount) || 0;
        return amt > 0 ? acc + amt : acc;
      }, 0);
      setTodayEarnings(sum);
    } catch {
      setTodayEarnings(0);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    setIsLoading(true);
    fetchToday();
    // Refresh at most every 60s
    const id = setInterval(fetchToday, 60_000);
    // Re-check when app returns to foreground (handles day rollover after sleep)
    const onVis = () => { if (document.visibilityState === 'visible') fetchToday(); };
    document.addEventListener('visibilitychange', onVis);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', onVis); };
  }, [fetchToday]);

  return { todayEarnings, isLoading, refetch: fetchToday };
}
