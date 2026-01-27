/**
 * Hook to register push tokens and handle mining notifications
 * 
 * Registers OneSignal player ID with our backend for server-side push targeting.
 * Uses Supabase user ID as external user ID for reliable targeting.
 */

import { useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { getOneSignalInfo, isInWrapperApp } from '@/services/oneSignalCore';
import { useAuthSession } from '@/hooks/useAuthSession';

// Type for platform detection
type Platform = 'android' | 'ios' | 'web';

function detectPlatform(): Platform {
  const userAgent = navigator.userAgent.toLowerCase();
  if (/android/.test(userAgent)) return 'android';
  if (/iphone|ipad|ipod/.test(userAgent)) return 'ios';
  return 'web';
}

/**
 * Registers the push token with our backend when available
 */
export function useNotificationRegistration() {
  const registeredRef = useRef(false);
  const { userId, isLoading: authLoading } = useAuthSession();

  useEffect(() => {
    if (registeredRef.current) return;
    if (authLoading) return;
    if (!userId) return;

    const registerToken = async () => {
      try {
        // Check if in wrapper app
        if (!isInWrapperApp()) {
          console.log('[Notification] Not in wrapper app - skipping token registration');
          return;
        }

        // Get OneSignal info
        const info = await getOneSignalInfo();
        const playerId = info?.playerId;
        
        if (!playerId) {
          console.log('[Notification] No OneSignal player ID available');
          return;
        }

        const platform = detectPlatform();

        // Upsert token to database
        const { error } = await supabase
          .from('user_push_tokens')
          .upsert({
            user_id: userId,
            token: playerId,
            platform,
            last_seen_at: new Date().toISOString(),
          }, {
            onConflict: 'user_id,token',
          });

        if (error) {
          console.error('[Notification] Failed to register token:', error);
          return;
        }

        console.log('[Notification] Token registered:', playerId.slice(0, 8) + '...');
        registeredRef.current = true;

        // Log analytics event
        await supabase
          .from('notification_events')
          .insert({
            user_id: userId,
            event_type: 'push_token_registered',
            channel: 'push',
            meta: { platform },
          });

      } catch (error) {
        console.error('[Notification] Registration error:', error);
      }
    };

    // Delay registration to not block initial render
    const timer = setTimeout(registerToken, 3000);
    return () => clearTimeout(timer);
  }, [authLoading, userId]);
}

/**
 * Sends a push notification when mining session ends
 */
export async function sendMiningEndedNotification(
  type: 'session_1_ended' | 'daily_complete' = 'session_1_ended'
): Promise<boolean> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return false;

    const response = await supabase.functions.invoke('send-mining-ended-push', {
      body: { type }
    });
    
    if (response.error) {
      console.error('[Notification] Failed to send mining push:', response.error);
      return false;
    }

    console.log('[Notification] Mining push sent:', response.data);
    return response.data?.success ?? false;
  } catch (error) {
    console.error('[Notification] Error sending mining push:', error);
    return false;
  }
}

/**
 * Logs a notification analytics event
 */
export async function logNotificationEvent(
  eventType: string,
  channel?: 'push' | 'email' | 'sms',
  meta?: Record<string, any>
): Promise<void> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    const uid = session?.user?.id;
    if (!uid) return;

    await supabase
      .from('notification_events')
      .insert({
        user_id: uid,
        event_type: eventType,
        channel,
        meta: meta || {},
      });
  } catch (error) {
    console.error('[Notification] Failed to log event:', error);
  }
}
