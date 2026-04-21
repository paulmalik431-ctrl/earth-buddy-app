/**
 * OneSignal Push Notifications Hook - LIGHTWEIGHT
 * 
 * This hook exposes push state and an `initializePush` callback
 * for triggering permission prompts after onboarding or first mining tap.
 * 
 * The heavy lifting (init + user link + DB save) is done by
 * useNotificationRegistration in useNotifications.ts.
 */
import { useEffect, useState, useRef, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import {
  isInWrapperApp,
  getOneSignalInfo,
  setExternalUserId,
  addTags,
  isInitialized,
  initializeOneSignal,
} from '@/services/oneSignalCore';

const PUSH_INITIALIZED_KEY = 'push_initialized_after_onboarding';

export const useOneSignal = () => {
  const [isRegistered, setIsRegistered] = useState(false);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const hasRun = useRef(false);

  // Called explicitly after onboarding or on first mining tap
  const initializePush = useCallback(async () => {
    if (!isInWrapperApp()) return false;

    try {
      // Clear session guard so init can proceed
      try { sessionStorage.removeItem('onesignal_v2_attempted_this_session'); } catch {}

      const success = await initializeOneSignal();
      if (!success) return false;

      localStorage.setItem(PUSH_INITIALIZED_KEY, 'true');

      // Link user
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user;
      if (user) {
        setExternalUserId(user.id);
        addTags({
          app_user: 'true',
          registered_at: new Date().toISOString().split('T')[0],
        });
      }

      const info = await getOneSignalInfo();
      if (info?.playerId) {
        setPlayerId(info.playerId);
        setIsRegistered(true);
      }

      return true;
    } catch (error) {
      console.error('[OneSignal Hook] Init error:', error);
      return false;
    }
  }, []);

  useEffect(() => {
    if (hasRun.current) return;
    hasRun.current = true;
    if (!isInWrapperApp()) return;

    const alreadyInitialized = localStorage.getItem(PUSH_INITIALIZED_KEY) === 'true';
    if (!alreadyInitialized) return;

    // Already initialized previously — just check subscription state
    const timer = setTimeout(async () => {
      try {
        const info = await getOneSignalInfo();
        if (info?.playerId) {
          setPlayerId(info.playerId);
          setIsRegistered(true);
        }
      } catch (error) {
        console.error('[OneSignal Hook] Error:', error);
      }
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  return {
    isRegistered,
    playerId,
    isPushAvailable: isInWrapperApp(),
    isInitialized: isInitialized(),
    initializePush,
  };
};

export const isPushInitializedAfterOnboarding = (): boolean => {
  return localStorage.getItem(PUSH_INITIALIZED_KEY) === 'true';
};

export const resetOneSignalSessionState = () => {
  localStorage.removeItem(PUSH_INITIALIZED_KEY);
};
