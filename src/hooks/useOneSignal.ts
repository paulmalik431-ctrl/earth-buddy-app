/**
 * OneSignal Push Notifications Hook
 * Registers user for push notifications via Median.co bridge
 * OPTIMIZED: Deferred registration, runs only once per session
 */
import { useEffect, useState, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { notificationService } from '@/services/notificationService';

// Session-level flag to prevent duplicate registrations
let hasRegisteredThisSession = false;

export const useOneSignal = () => {
  const [isRegistered, setIsRegistered] = useState(hasRegisteredThisSession);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const registrationAttempted = useRef(hasRegisteredThisSession);

  useEffect(() => {
    // Skip if already registered this session
    if (registrationAttempted.current) return;
    registrationAttempted.current = true;

    const registerForPush = async () => {
      try {
        // Request permissions (triggers OneSignal registration)
        await notificationService.requestPermissions();
        
        // Get subscription info
        const info = await notificationService.getSubscriptionInfo();
        
        if (info?.playerId) {
          setPlayerId(info.playerId);
          setIsRegistered(true);
          hasRegisteredThisSession = true;
          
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
            
            console.log('[OneSignal] User registered:', user.id, 'Player ID:', info.playerId);
          }
        }
      } catch (error) {
        console.error('[OneSignal] Registration failed:', error);
      }
    };

    // Defer registration to 3s after mount for faster initial load
    const timer = setTimeout(registerForPush, 3000);
    
    return () => clearTimeout(timer);
  }, []);

  return {
    isRegistered,
    playerId
  };
};
