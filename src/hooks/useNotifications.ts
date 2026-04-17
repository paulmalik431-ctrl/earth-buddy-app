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
      if (!isInWrapperApp()) {
        console.log('[Push] Not in wrapper — skipping');
        return;
      }

      const median = (window as any).median;
      if (!median?.onesignal) {
        console.log('[Push] Median OneSignal bridge not available');
        return;
      }

      // Step 1: Register with OneSignal
      if (median.onesignal.register) {
        median.onesignal.register();
      }

      // Step 2: Wait for OneSignal to be ready then get info
      // Try up to 5 times with 2 second gaps
      let playerId: string | null = null;
      for (let attempt = 1; attempt <= 5; attempt++) {
        await new Promise(r => setTimeout(r, 2000));

        playerId = await new Promise<string | null>((resolve) => {
          if (!median?.onesignal?.onesignalInfo) {
            resolve(null);
            return;
          }
          const timeout = setTimeout(() => resolve(null), 3000);
          median.onesignal.onesignalInfo((info: any) => {
            clearTimeout(timeout);
            console.log(`[Push] Attempt ${attempt}:`, {
              subscribed: info?.oneSignalSubscribed,
              playerId: info?.oneSignalUserId?.slice(0, 8) || 'NONE',
            });
            resolve(info?.oneSignalUserId || null);
          });
        });

        if (playerId) break;
        console.log(`[Push] No player ID yet, attempt ${attempt}/5`);
      }

      if (!playerId) {
        console.log('[Push] Could not get player ID after 5 attempts');
        await supabase.from('notification_events').insert({
          user_id: uid,
          event_type: 'push_registration_failed',
          channel: 'push',
          meta: {
            reason: 'no_player_id_after_retries',
            hasRegister: !!median?.onesignal?.register,
            hasInfo: !!median?.onesignal?.onesignalInfo,
            allMethods: Object.keys(median?.onesignal || {}),
          },
        });
        return;
      }

      // Step 3: Link external user ID
      if (median.onesignal.externalUserId) {
        median.onesignal.externalUserId({ visitorId: uid });
      }
      if (median.onesignal.login) {
        median.onesignal.login({ externalId: uid });
      }

      // Step 4: Save to database
      const platform: Platform = /android/i.test(navigator.userAgent) ? 'android' : 'ios';
      const { error } = await supabase
        .from('user_push_tokens')
        .upsert({
          user_id: uid,
          token: playerId,
          platform,
          last_seen_at: new Date().toISOString(),
        }, { onConflict: 'user_id,token' });

      if (error) {
        console.error('[Push] Failed to save token:', error);
        return;
      }

      console.log('[Push] Successfully registered:', playerId.slice(0, 8));
      registeredForUserId = uid;

      // Step 5: Log success
      await supabase.from('notification_events').insert({
        user_id: uid,
        event_type: 'push_token_registered',
        channel: 'push',
        meta: {
          player_id_prefix: playerId.slice(0, 8),
          platform,
        },
      });
    } catch (error) {
      console.error('[Push] Registration error:', error);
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
