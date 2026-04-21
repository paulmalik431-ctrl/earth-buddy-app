/**
 * Push Service - Server-Side Push Notifications
 * 
 * This service schedules push notifications via the server (edge function)
 * ensuring they are delivered even when the app is closed/backgrounded.
 * 
 * Unlike client-side notifications, these will:
 * - Wake the device
 * - Show in notification center
 * - Work when app is killed
 * - Work when phone screen is locked
 */

import { supabase } from '@/integrations/supabase/client';

// Prevent duplicate calls within short time window
let lastMiningReminderScheduled = 0;
let lastStreakReminderScheduled = 0;
const MIN_SCHEDULE_INTERVAL = 30000; // 30 seconds

class PushService {
  private static instance: PushService;

  public static getInstance(): PushService {
    if (!PushService.instance) {
      PushService.instance = new PushService();
    }
    return PushService.instance;
  }

  /**
   * Schedule a push notification for when mining session ends
   * Called from useMiningSession when a session starts
   */
  async scheduleMiningEndReminder(sessionEndTime: Date): Promise<boolean> {
    const now = Date.now();
    if (now - lastMiningReminderScheduled < MIN_SCHEDULE_INTERVAL) {
      console.log('[PushService] Mining reminder already scheduled recently');
      return true;
    }
    lastMiningReminderScheduled = now;

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user) {
        console.log('[PushService] No user - skipping push schedule');
        return false;
      }

      // Calculate delay in minutes
      const delayMs = sessionEndTime.getTime() - Date.now();
      const delayMinutes = Math.max(0, Math.floor(delayMs / 60000));

      // Schedule via edge function
      const { data, error } = await supabase.functions.invoke('schedule-mining-reminder', {
        body: {
          user_id: user.id,
          reminder_type: 'mining_end',
          delay_minutes: delayMinutes,
        },
      });

      if (error) {
        console.error('[PushService] Failed to schedule mining reminder:', error);
        return false;
      }

      console.log('[PushService] Mining end reminder scheduled:', {
        notification_id: data?.notification_id,
        scheduled_for: sessionEndTime.toISOString(),
      });
      return true;
    } catch (error) {
      console.error('[PushService] Error scheduling mining reminder:', error);
      return false;
    }
  }

  /**
   * Schedule a streak risk reminder
   * Called when user hasn't mined today and streak is at risk
   */
  async scheduleStreakRiskReminder(currentStreak: number, delayMinutes = 240): Promise<boolean> {
    const now = Date.now();
    if (now - lastStreakReminderScheduled < MIN_SCHEDULE_INTERVAL) {
      console.log('[PushService] Streak reminder already scheduled recently');
      return true;
    }
    lastStreakReminderScheduled = now;

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user) return false;

      const { data, error } = await supabase.functions.invoke('schedule-mining-reminder', {
        body: {
          user_id: user.id,
          reminder_type: 'streak_risk',
          delay_minutes: delayMinutes,
          streak_days: currentStreak,
        },
      });

      if (error) {
        console.error('[PushService] Failed to schedule streak reminder:', error);
        return false;
      }

      console.log('[PushService] Streak risk reminder scheduled:', data);
      return true;
    } catch (error) {
      console.error('[PushService] Error scheduling streak reminder:', error);
      return false;
    }
  }

  /**
   * Send an immediate push notification
   */
  async sendImmediateNotification(title: string, message: string, data?: Record<string, unknown>): Promise<boolean> {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user) return false;

      const { error } = await supabase.functions.invoke('send-push-notification', {
        body: {
          user_id: user.id,
          title,
          message,
          data,
        },
      });

      if (error) {
        console.error('[PushService] Failed to send notification:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('[PushService] Error sending notification:', error);
      return false;
    }
  }
}

export const pushService = PushService.getInstance();
