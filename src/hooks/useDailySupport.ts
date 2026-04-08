/**
 * useDailySupport Hook
 * 
 * Manages the "Support Climate Action" feature with:
 * - One support per user per day (Africa/Nairobi timezone)
 * - Server-authoritative state from support_status/support_checkin RPCs
 * - Double-tap prevention
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { adManager } from '@/services/adManager';

interface SupportStatus {
  today_day_key: string;
  has_supported_today: boolean;
}

interface UseDailySupportResult {
  hasSupportedToday: boolean;
  isLoading: boolean;
  isCheckinLoading: boolean;
  secondsUntilMidnight: number;
  support: () => Promise<boolean>;
  refetch: () => Promise<void>;
}

/**
 * Calculate seconds until next midnight in Africa/Nairobi timezone
 */
function getSecondsUntilNairobiMidnight(): number {
  const now = new Date();
  // Get Nairobi offset (UTC+3)
  const nairobiOffset = 3 * 60; // minutes
  const utcMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();
  const nairobiMinutes = utcMinutes + nairobiOffset;
  
  // Minutes until next midnight in Nairobi
  const minutesInDay = 24 * 60;
  const minutesUntilMidnight = minutesInDay - (nairobiMinutes % minutesInDay);
  
  return minutesUntilMidnight * 60;
}

export function useDailySupport(): UseDailySupportResult {
  const [hasSupportedToday, setHasSupportedToday] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isCheckinLoading, setIsCheckinLoading] = useState(false);
  const [secondsUntilMidnight, setSecondsUntilMidnight] = useState(0);
  
  // Prevent double-tap
  const isActionInProgress = useRef(false);

  const fetchStatus = useCallback(async () => {
    try {
      const { data, error } = await supabase.rpc('support_status');
      
      if (error) {
        console.error('[useDailySupport] Status fetch error:', error);
        return;
      }
      
      const status = data as unknown as SupportStatus;
      setHasSupportedToday(status.has_supported_today);
      
      if (status.has_supported_today) {
        setSecondsUntilMidnight(getSecondsUntilNairobiMidnight());
      }
    } catch (err) {
      console.error('[useDailySupport] Error:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Fetch status on mount — deferred to not block first paint
  useEffect(() => {
    const timer = setTimeout(fetchStatus, 1500);
    return () => clearTimeout(timer);
  }, [fetchStatus]);

  // Update countdown every minute if supported today
  useEffect(() => {
    if (!hasSupportedToday) return;
    
    const interval = setInterval(() => {
      setSecondsUntilMidnight(getSecondsUntilNairobiMidnight());
    }, 60000);
    
    return () => clearInterval(interval);
  }, [hasSupportedToday]);

  const support = useCallback(async (): Promise<boolean> => {
    // Prevent double-tap
    if (isActionInProgress.current) return false;
    if (hasSupportedToday) return false;
    
    isActionInProgress.current = true;
    setIsCheckinLoading(true);
    
    try {
      // 1. Show interstitial ad FIRST (always attempt)
      await adManager.showAdForContext('project_action');
      
      // 2. Record support in database
      const { data, error } = await supabase.rpc('support_checkin');
      
      if (error) {
        // If unique constraint error, treat as already supported
        if (error.code === '23505') {
          setHasSupportedToday(true);
          setSecondsUntilMidnight(getSecondsUntilNairobiMidnight());
          return false;
        }
        console.error('[useDailySupport] Checkin error:', error);
        return false;
      }
      
      const result = data as unknown as SupportStatus;
      setHasSupportedToday(result.has_supported_today);
      
      if (result.has_supported_today) {
        setSecondsUntilMidnight(getSecondsUntilNairobiMidnight());
      }
      
      return true;
    } catch (err) {
      console.error('[useDailySupport] Support error:', err);
      return false;
    } finally {
      setIsCheckinLoading(false);
      // 2 second cooldown before allowing another tap
      setTimeout(() => {
        isActionInProgress.current = false;
      }, 2000);
    }
  }, [hasSupportedToday]);

  return {
    hasSupportedToday,
    isLoading,
    isCheckinLoading,
    secondsUntilMidnight,
    support,
    refetch: fetchStatus,
  };
}
