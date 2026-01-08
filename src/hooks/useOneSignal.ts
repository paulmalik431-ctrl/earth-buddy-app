/**
 * OneSignal Push Notifications Hook - OPTIMIZED
 * 
 * IMPORTANT: Early registration happens in main.tsx BEFORE React loads.
 * This hook only handles:
 * - Setting external user ID (for targeted notifications)
 * - Adding tags for segmentation
 * - Checking push status
 * 
 * It does NOT do heavy initialization - that's already done.
 */
import { useEffect, useState, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';

// Session-level flags - prevent multiple registrations
let userIdSetThisSession = false;

// Helpers
const isInWrapperApp = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  const ua = (navigator.userAgent || '').toLowerCase();
  return ua.includes('median') || ua.includes('gonative');
};

const getMedianOneSignal = () => {
  if (typeof window === 'undefined') return null;
  return (window as any).median?.onesignal;
};

export const useOneSignal = () => {
  const [isRegistered, setIsRegistered] = useState(false);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const hasRun = useRef(false);

  useEffect(() => {
    if (hasRun.current) return;
    hasRun.current = true;

    // Skip if not in wrapper
    if (!isInWrapperApp()) return;

    // Defer this work - not critical for initial render
    const timer = setTimeout(async () => {
      try {
        // Get current user
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const onesignal = getMedianOneSignal();
        if (!onesignal) return;

        // Set external user ID once per session (for server-side targeted push)
        if (!userIdSetThisSession && onesignal.externalUserId) {
          onesignal.externalUserId({ visitorId: user.id });
          userIdSetThisSession = true;
          console.log('[OneSignal] External user ID set');
        }

        // Add tags for segmentation
        if (onesignal.tags?.set) {
          onesignal.tags.set({
            tags: {
              app_user: 'true',
              registered_at: new Date().toISOString().split('T')[0]
            }
          });
        }

        // Check subscription info
        if (onesignal.onesignalInfo) {
          onesignal.onesignalInfo((info: any) => {
            if (info?.oneSignalUserId) {
              setPlayerId(info.oneSignalUserId);
              setIsRegistered(true);
            }
          });
        }
      } catch (error) {
        console.error('[OneSignal] Hook error:', error);
      }
    }, 2000); // 2s delay - not blocking initial render

    return () => clearTimeout(timer);
  }, []);

  return {
    isRegistered,
    playerId,
    isPushAvailable: isInWrapperApp()
  };
};

/**
 * Reset state (for debugging)
 */
export const resetOneSignalState = () => {
  userIdSetThisSession = false;
};
