/**
 * useNotificationRegistration - UNIFIED push notification setup
 * 
 * This is the SINGLE hook responsible for the entire push flow:
 * 1. Wait for authenticated user
 * 2. Initialize OneSignal (if in wrapper app)
 * 3. Set external user ID (Supabase user ID → OneSignal)
 * 4. Save player ID to user_push_tokens table
 * 5. Log analytics event
 * 
 * Called once in App.tsx. Reacts to auth state changes (login/logout).
 */

import { useEffect, useRef, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import {
  isInWrapperApp,
  initializeOneSignal,
  getOneSignalInfo,
  addTags,
  resetOneSignalState,
  getInitState,
} from '@/services/oneSignalCore';
import { useAuthSession } from '@/hooks/useAuthSession';

type Platform = 'android' | 'ios' | 'web';

function detectPlatform(): Platform {
  const ua = navigator.userAgent.toLowerCase();
  if (/android/.test(ua)) return 'android';
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  return 'web';
}

// Module-level flag: tracks which userId we last registered for.
// Prevents duplicate registration but ALLOWS re-registration on user change.
let registeredForUserId: string | null = null;

/**
 * Full push notification registration hook.
 * Handles init → link → persist in one place.
 */
export function useNotificationRegistration() {
  const { userId, isLoading: authLoading } = useAuthSession();
  const attemptingRef = useRef(false);

  const registerPush = useCallback(async (uid: string) => {
    if (attemptingRef.current) return;
    attemptingRef.current = true;
    try {
      if (!isInWrapperApp()) return;

      const linkById = async (playerId: string) => {
        if (!playerId) return;
        await supabase.functions.invoke('link-onesignal-user', {
          body: { onesignal_id: playerId }
        });
        console.log('[Push] Linked:', playerId.slice(0, 8));
      };

      // Check if already available from global callback
      if ((window as any)._onesignal_player_id) {
        await linkById((window as any)._onesignal_player_id);
        attemptingRef.current = false;
        return;
      }

      // Listen for the global callback event
      const handler = async (e: any) => {
        window.removeEventListener('onesignal_ready', handler);
        const id = e.detail?.oneSignalUserId;
        if (id) await linkById(id);
      };
      window.addEventListener('onesignal_ready', handler);

      // Trigger registration which fires window.median_onesignal_info
      const median = (window as any).median;
      if (median?.onesignal?.register) {
        median.onesignal.register();
      }

      // Cleanup listener after 30 seconds if never fired
      setTimeout(() => {
        window.removeEventListener('onesignal_ready', handler);
      }, 30000);
    } catch (error) {
      console.error('[Push] Error:', error);
    } finally {
      attemptingRef.current = false;
    }
  }, []);

  useEffect(() => {
    // Wait for auth to finish loading
    if (authLoading) return;

    // No user → nothing to register
    if (!userId) {
      registeredForUserId = null;
      return;
    }

    // Already registered for this exact user
    if (registeredForUserId === userId) return;

    // Delay registration slightly so it doesn't compete with initial render
    const timer = setTimeout(() => {
      registerPush(userId);
    }, 2500);

    return () => clearTimeout(timer);
  }, [authLoading, userId, registerPush]);
}

/**
 * Sends a push notification when mining session ends (server-side)
 */
export async function sendMiningEndedNotification(
  type: 'session_1_ended' | 'daily_complete' = 'session_1_ended'
): Promise<boolean> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return false;

    const response = await supabase.functions.invoke('send-mining-ended-push', {
      body: { type },
    });

    if (response.error) {
      console.error('[Push] Failed to send mining push:', response.error);
      return false;
    }

    console.log('[Push] Mining push sent:', response.data);
    return response.data?.success ?? false;
  } catch (error) {
    console.error('[Push] Error sending mining push:', error);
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

    await supabase.from('notification_events').insert({
      user_id: uid,
      event_type: eventType,
      channel,
      meta: meta || {},
    });
  } catch (error) {
    console.error('[Push] Failed to log event:', error);
  }
}
