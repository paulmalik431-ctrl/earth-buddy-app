/**
 * useMiningBoost - Hook for managing mining speed boosts
 * 
 * Features:
 * - Fetches current boost status from server
 * - Provides real-time countdown
 * - Supports project support with ad flow
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface BoostStatus {
  active: boolean;
  multiplier: number;
  expiresAt: string | null;
  secondsRemaining: number;
}

interface BoostStatusResponse {
  active: boolean;
  multiplier: number;
  expires_at: string | null;
  seconds_remaining: number;
}

interface SupportResponse {
  success: boolean;
  boost_multiplier: number;
  boost_expires_at: string;
  message: string;
}

export const useMiningBoost = () => {
  const [boostStatus, setBoostStatus] = useState<BoostStatus>({
    active: false,
    multiplier: 1.0,
    expiresAt: null,
    secondsRemaining: 0,
  });
  const [isLoading, setIsLoading] = useState(false);
  const countdownRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch boost status from server
  const fetchBoostStatus = useCallback(async () => {
    try {
      const { data, error } = await supabase.rpc('get_mining_boost_status');
      
      if (error) {
        console.error('[useMiningBoost] Error fetching boost status:', error);
        return;
      }
      
      if (data) {
        const response = data as unknown as BoostStatusResponse;
        setBoostStatus({
          active: response.active,
          multiplier: response.multiplier,
          expiresAt: response.expires_at,
          secondsRemaining: response.seconds_remaining || 0,
        });
      }
    } catch (err) {
      console.error('[useMiningBoost] Fetch error:', err);
    }
  }, []);

  // Support a project and get boost
  const supportProject = useCallback(async (projectId: string, adShown: boolean): Promise<boolean> => {
    setIsLoading(true);
    
    try {
      const { data, error } = await supabase.rpc('support_project_and_boost', {
        p_project_id: projectId,
        p_ad_shown: adShown,
      });
      
      if (error) {
        console.error('[useMiningBoost] Support error:', error);
        toast.error('Failed to support project. Please try again.');
        return false;
      }
      
      if (data) {
        const response = data as unknown as SupportResponse;
        
        if (response.success) {
          toast.success(response.message || 'Boost activated!');
          
          // Update local state immediately
          setBoostStatus({
            active: true,
            multiplier: response.boost_multiplier,
            expiresAt: response.boost_expires_at,
            secondsRemaining: 1800, // 30 minutes
          });
          
          return true;
        }
      }
      
      return false;
    } catch (err) {
      console.error('[useMiningBoost] Support error:', err);
      toast.error('Something went wrong. Please try again.');
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Countdown timer
  useEffect(() => {
    if (boostStatus.active && boostStatus.secondsRemaining > 0) {
      countdownRef.current = setInterval(() => {
        setBoostStatus(prev => {
          const newSeconds = prev.secondsRemaining - 1;
          if (newSeconds <= 0) {
            return {
              active: false,
              multiplier: 1.0,
              expiresAt: null,
              secondsRemaining: 0,
            };
          }
          return { ...prev, secondsRemaining: newSeconds };
        });
      }, 1000);
    }
    
    return () => {
      if (countdownRef.current) {
        clearInterval(countdownRef.current);
      }
    };
  }, [boostStatus.active, boostStatus.secondsRemaining > 0]);

  // Initial fetch
  useEffect(() => {
    fetchBoostStatus();
  }, [fetchBoostStatus]);

  // Refresh on window focus
  useEffect(() => {
    const handleFocus = () => fetchBoostStatus();
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [fetchBoostStatus]);

  // Format remaining time
  const formatTimeRemaining = useCallback(() => {
    const seconds = boostStatus.secondsRemaining;
    if (seconds <= 0) return '';
    
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }, [boostStatus.secondsRemaining]);

  return {
    boostStatus,
    isLoading,
    fetchBoostStatus,
    supportProject,
    formatTimeRemaining,
  };
};
