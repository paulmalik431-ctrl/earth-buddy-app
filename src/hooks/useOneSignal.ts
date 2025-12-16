/**
 * OneSignal Push Notifications Hook
 * Registers user for push notifications via Median.co bridge
 */
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { notificationService } from '@/services/notificationService';

export const useOneSignal = () => {
  const [isRegistered, setIsRegistered] = useState(false);
  const [playerId, setPlayerId] = useState<string | null>(null);

  useEffect(() => {
    const registerForPush = async () => {
      try {
        // Request permissions (triggers OneSignal registration)
        await notificationService.requestPermissions();
        
        // Get subscription info
        const info = await notificationService.getSubscriptionInfo();
        
        if (info?.playerId) {
          setPlayerId(info.playerId);
          setIsRegistered(true);
          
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

    // Small delay to ensure Median bridge is ready
    const timer = setTimeout(registerForPush, 1000);
    
    return () => clearTimeout(timer);
  }, []);

  return {
    isRegistered,
    playerId
  };
};
