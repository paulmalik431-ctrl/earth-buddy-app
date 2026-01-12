/**
 * OneSignal Push Notifications Hook - LIGHTWEIGHT
 * 
 * IMPORTANT: Early registration happens in main.tsx BEFORE React loads.
 * This hook only handles:
 * - Setting external user ID (for targeted notifications)
 * - Adding tags for segmentation
 * - Checking push status
 * 
 * It does NOT do heavy initialization - that's already done.
 * Uses oneSignalCore for all actual OneSignal operations.
 */
import { useEffect, useState, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { 
  isInWrapperApp, 
  getOneSignalInfo, 
  setExternalUserId, 
  addTags,
  isInitialized 
} from '@/services/oneSignalCore';

// Session-level flag - prevent multiple user ID sets per session
let userIdSetThisSession = false;

export const useOneSignal = () => {
  const [isRegistered, setIsRegistered] = useState(false);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const hasRun = useRef(false);

  useEffect(() => {
    if (hasRun.current) return;
    hasRun.current = true;

    // Skip if not in wrapper
    if (!isInWrapperApp()) return;

    // Defer user linking - not critical for initial render
    const timer = setTimeout(async () => {
      try {
        // Get current user
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        // Set external user ID once per session (for server-side targeted push)
        if (!userIdSetThisSession) {
          setExternalUserId(user.id);
          userIdSetThisSession = true;
        }

        // Add tags for segmentation (lightweight, won't trigger re-registration)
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
    }, 3000); // 3s delay - well after initial render

    return () => clearTimeout(timer);
  }, []);

  return {
    isRegistered,
    playerId,
    isPushAvailable: isInWrapperApp(),
    isInitialized: isInitialized()
  };
};

/**
 * Reset session state (for debugging)
 */
export const resetOneSignalSessionState = () => {
  userIdSetThisSession = false;
};
