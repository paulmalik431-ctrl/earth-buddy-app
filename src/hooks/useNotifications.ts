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
      // Step 1: Check if we're in the native wrapper
      if (!isInWrapperApp()) {
        console.log('[Push] Not in wrapper app — skipping registration');
        return;
      }

      // Step 2: Initialize OneSignal if not already done
      const initState = getInitState();
      if (initState !== 'success') {
        // Clear session guard so we can retry after login
        try { sessionStorage.removeItem('onesignal_v2_attempted_this_session'); } catch {}
        
        console.log('[Push] Initializing OneSignal...');
        const success = await initializeOneSignal();
        if (!success) {
          console.warn('[Push] OneSignal init failed — will retry next session');
          return;
        }
      }

      // Step 3: Set external user ID (Supabase UUID → OneSignal)
      // This is CRITICAL for server-side push targeting via include_external_user_ids
      console.log('[Push] Setting external user ID:', uid.slice(0, 8) + '...');

      // Try all available Median OneSignal methods for linking user ID
      const median = (window as any).median;

      const bridgeState = {
        hasMedian: !!median,
        hasOneSignal: !!median?.onesignal,
        hasExternalUserId: !!median?.onesignal?.externalUserId,
        hasLogin: !!median?.onesignal?.login,
        hasSetAlias: !!median?.onesignal?.setAlias,
        availableMethods: median?.onesignal ? Object.keys(median.onesignal) : [],
      };

      console.log('[Push] Median bridge state:', bridgeState);

      // Log bridge state to Supabase for remote debugging
      await supabase.from('notification_events').insert({
        user_id: uid,
        event_type: 'push_bridge_diagnostic',
        channel: 'push',
        meta: bridgeState,
      });

      // Method 1: externalUserId (older Median versions)
      if (median?.onesignal?.externalUserId) {
        median.onesignal.externalUserId({ visitorId: uid });
        console.log('[Push] Set via externalUserId');
      }

      // Method 2: login (newer OneSignal SDK v5)
      if (median?.onesignal?.login) {
        median.onesignal.login({ externalId: uid });
        console.log('[Push] Set via login');
      }

      // Method 3: setAlias
      if (median?.onesignal?.setAlias) {
        median.onesignal.setAlias({ label: 'external_id', id: uid });
        console.log('[Push] Set via setAlias');
      }

      // Verify the external ID was actually set by checking OneSignal info
      setTimeout(async () => {
        const median = (window as any).median;
        if (!median?.onesignal?.onesignalInfo) return;

        median.onesignal.onesignalInfo((info: any) => {
          console.log('[Push] Subscription state:', {
            playerId: info?.oneSignalUserId?.slice(0, 8),
            subscribed: info?.oneSignalSubscribed,
            externalId: info?.externalUserId || 'NOT SET',
          });

          // If external ID still not set, retry once
          if (!info?.externalUserId && uid) {
            console.log('[Push] Retrying setExternalUserId...');
            median.onesignal.externalUserId({ visitorId: uid });
          }
        });
      }, 3000);

      // Step 4: Add tags for segmentation
      addTags({
        app_user: 'true',
        platform: detectPlatform(),
        registered_at: new Date().toISOString().split('T')[0],
      });

      // Step 5: Get player ID and save to database
      const info = await getOneSignalInfo();
      const playerId = info?.playerId;

      if (!playerId) {
        console.warn('[Push] No player ID available after init');
        return;
      }

      const platform = detectPlatform();

      // Upsert token to database for server-side targeting
      const { error } = await supabase
        .from('user_push_tokens')
        .upsert(
          {
            user_id: uid,
            token: playerId,
            platform,
            last_seen_at: new Date().toISOString(),
          },
          { onConflict: 'user_id,token' }
        );

      if (error) {
        console.error('[Push] Failed to save token:', error);
        return;
      }

      console.log('[Push] ✓ Registered:', playerId.slice(0, 8) + '...');
      registeredForUserId = uid;

      // Step 6: Log analytics event (fire-and-forget)
      supabase
        .from('notification_events')
        .insert({
          user_id: uid,
          event_type: 'push_token_registered',
          channel: 'push',
          meta: { platform, player_id_prefix: playerId.slice(0, 8) },
        })
        .then(() => {}, () => {});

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
