/**
 * OneSignal Push Notifications Hook - Production Ready
 * Registers user for push notifications via Median.co bridge
 * 
 * FEATURES:
 * - Single initialization per app session (no duplicate registration)
 * - Proper guards against TOO_MANY_REGISTRATIONS
 * - Graceful failure handling
 * - Deferred registration for faster initial load
 * 
 * CONFIGURATION REQUIRED IN MEDIAN DASHBOARD:
 * - OneSignal App ID: Set in Median.co dashboard under Native Plugins > OneSignal
 * - Firebase: google-services.json uploaded to Median dashboard
 */
import { useEffect, useState, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { notificationService } from '@/services/notificationService';

// Session-level flags - prevent multiple registrations across component re-mounts
let sessionInitStarted = false;
let sessionInitComplete = false;

export const useOneSignal = () => {
  const [isRegistered, setIsRegistered] = useState(false);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [initError, setInitError] = useState<string | null>(null);
  const initRef = useRef(false);

  useEffect(() => {
    // Guard: Only attempt init once per component mount
    if (initRef.current) return;
    initRef.current = true;

    // Guard: Only attempt init once per session
    if (sessionInitStarted) {
      // Already attempted - just get current state
      if (sessionInitComplete) {
        notificationService.getSubscriptionInfo().then(info => {
          if (info?.playerId) {
            setPlayerId(info.playerId);
            setIsRegistered(true);
          }
        });
      }
      return;
    }
    sessionInitStarted = true;

    const registerForPush = async () => {
      try {
        // Initialize OneSignal through notification service
        // This has its own guards against duplicate registration
        const success = await notificationService.initializeOneSignal();
        
        if (success) {
          // Get subscription info
          const info = await notificationService.getSubscriptionInfo();
          
          if (info?.playerId) {
            setPlayerId(info.playerId);
            setIsRegistered(true);
            sessionInitComplete = true;
            
            // Get current user and set external user ID
            const { data: { user } } = await supabase.auth.getUser();
            
            if (user?.id) {
              // Set external user ID for targeted notifications
              await notificationService.setExternalUserId(user.id);
              
              // Add useful tags for segmentation
              await notificationService.addTags({
                app_user: 'true',
                registered_at: new Date().toISOString().split('T')[0]
              });
            }
          }
        } else {
          // Init didn't succeed but that's okay - app continues
          sessionInitComplete = true;
          console.log('[OneSignal] Push notifications not available, app continuing normally');
        }
      } catch (error) {
        console.error('[OneSignal] Registration error:', error);
        setInitError(error instanceof Error ? error.message : 'Unknown error');
        sessionInitComplete = true;
        // App continues normally without push
      }
    };

    // Defer registration to 3s after mount for faster initial load
    const timer = setTimeout(registerForPush, 3000);
    
    return () => clearTimeout(timer);
  }, []);

  return {
    isRegistered,
    playerId,
    initError,
    isPushAvailable: notificationService.isPushEnabled()
  };
};

/**
 * Reset OneSignal state (for testing/debugging)
 */
export const resetOneSignalState = () => {
  sessionInitStarted = false;
  sessionInitComplete = false;
  notificationService.resetInitState();
};
