/**
 * OneSignal Push Notifications Hook - LIGHTWEIGHT
 * 
 * IMPORTANT: 
 * - Do NOT request push permission during onboarding
 * - Trigger permission prompt after onboarding completes OR on first Start Mining tap
 * - Use Supabase user ID as OneSignal external user ID for targeting
 * 
 * Uses oneSignalCore for all actual OneSignal operations.
 */
import { useEffect, useState, useRef, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { 
  isInWrapperApp, 
  getOneSignalInfo, 
  setExternalUserId, 
  addTags,
  isInitialized,
  initializeOneSignal
} from '@/services/oneSignalCore';

// Session-level flag - prevent multiple user ID sets per session
let userIdSetThisSession = false;

// Flag to track if we've initialized push after onboarding
const PUSH_INITIALIZED_KEY = 'push_initialized_after_onboarding';

export const useOneSignal = () => {
  const [isRegistered, setIsRegistered] = useState(false);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const hasRun = useRef(false);

  // Initialize push and link user - called after onboarding or on first mining tap
  const initializePush = useCallback(async () => {
    if (!isInWrapperApp()) return false;
    
    try {
      // Initialize OneSignal (requests permission)
      const success = await initializeOneSignal();
      
      if (success) {
        localStorage.setItem(PUSH_INITIALIZED_KEY, 'true');
        
        // Get current user and set external ID
        const { data: { user } } = await supabase.auth.getUser();
        if (user && !userIdSetThisSession) {
          // IMPORTANT: Use Supabase user ID as OneSignal external user ID
          setExternalUserId(user.id);
          userIdSetThisSession = true;
          
          // Add tags for segmentation
          addTags({
            app_user: 'true',
            registered_at: new Date().toISOString().split('T')[0]
          });
        }
        
        // Get subscription info
        const info = await getOneSignalInfo();
        if (info?.playerId) {
          setPlayerId(info.playerId);
          setIsRegistered(true);
        }
        
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('[OneSignal Hook] Init error:', error);
      return false;
    }
  }, []);

  useEffect(() => {
    if (hasRun.current) return;
    hasRun.current = true;

    // Skip if not in wrapper
    if (!isInWrapperApp()) return;

    // Check if already initialized
    const alreadyInitialized = localStorage.getItem(PUSH_INITIALIZED_KEY) === 'true';
    
    if (alreadyInitialized) {
      // Just link user if already initialized (don't re-prompt)
      const timer = setTimeout(async () => {
        try {
          const { data: { user } } = await supabase.auth.getUser();
          if (!user) return;

          // Set external user ID once per session
          if (!userIdSetThisSession) {
            setExternalUserId(user.id);
            userIdSetThisSession = true;
          }

          // Add tags for segmentation
          addTags({
            app_user: 'true',
            registered_at: new Date().toISOString().split('T')[0]
          });

          // Check subscription info
          const info = await getOneSignalInfo();
          if (info?.playerId) {
            setPlayerId(info.playerId);
            setIsRegistered(true);
          }
        } catch (error) {
          console.error('[OneSignal Hook] Error:', error);
        }
      }, 2000); // 2s delay - after initial render

      return () => clearTimeout(timer);
    }
    // If not initialized, don't do anything here
    // initializePush should be called explicitly after onboarding or on first mining tap
  }, []);

  return {
    isRegistered,
    playerId,
    isPushAvailable: isInWrapperApp(),
    isInitialized: isInitialized(),
    initializePush, // Expose for triggering after onboarding or mining tap
  };
};

/**
 * Check if push has been initialized after onboarding
 */
export const isPushInitializedAfterOnboarding = (): boolean => {
  return localStorage.getItem(PUSH_INITIALIZED_KEY) === 'true';
};

/**
 * Reset session state (for debugging)
 */
export const resetOneSignalSessionState = () => {
  userIdSetThisSession = false;
  localStorage.removeItem(PUSH_INITIALIZED_KEY);
};
