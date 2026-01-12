/**
 * Notification Service - Production Ready
 * Uses OneSignal via Median.co native bridge for push notifications
 * 
 * IMPORTANT: Uses oneSignalCore for all OneSignal operations.
 * OneSignal App ID is configured in Median Dashboard, NOT in code.
 */

import {
  initializeOneSignal,
  getOneSignalInfo,
  setExternalUserId,
  addTags,
  isInWrapperApp,
  isInitialized,
  resetOneSignalState as resetCore,
} from './oneSignalCore';

// Storage keys
const MINING_END_KEY = 'mining_end_notification';
const LAST_NOTIFICATION_DATE_KEY = 'last_mining_notification_date';
const MINING_REMINDERS_KEY = 'mining_reminders';
const STREAK_REMINDER_KEY = 'streak_reminder_sent';
const STREAK_REMINDERS_ENABLED_KEY = 'streak_reminders_enabled';

// Logging
const log = (message: string, data?: unknown) => {
  if (data !== undefined) {
    console.log(message, data);
  } else {
    console.log(message);
  }
};

const getMedianBridge = () => {
  if (typeof window === 'undefined') return null;
  return (window as any).median;
};

// Check if mining reminders are enabled
const areMiningRemindersEnabled = (): boolean => {
  const saved = localStorage.getItem(MINING_REMINDERS_KEY);
  return saved === null || saved === 'true';
};

// Check if we already sent a notification today
const hasNotifiedToday = (): boolean => {
  const lastDate = localStorage.getItem(LAST_NOTIFICATION_DATE_KEY);
  if (!lastDate) return false;
  return lastDate === new Date().toDateString();
};

// Mark that we sent a notification today
const markNotifiedToday = () => {
  localStorage.setItem(LAST_NOTIFICATION_DATE_KEY, new Date().toDateString());
};

export class NotificationService {
  private static instance: NotificationService;
  private notificationTimer: ReturnType<typeof setTimeout> | null = null;

  public static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  /**
   * Initialize OneSignal - delegates to oneSignalCore
   */
  async initializeOneSignal(): Promise<boolean> {
    return initializeOneSignal();
  }

  /**
   * Request push notification permissions
   */
  async requestPermissions(): Promise<boolean> {
    try {
      if (!isInWrapperApp()) {
        if ('Notification' in window) {
          const permission = await Notification.requestPermission();
          return permission === 'granted';
        }
        return false;
      }
      return await this.initializeOneSignal();
    } catch (error) {
      console.error('[Notifications] Permission request failed:', error);
      return false;
    }
  }

  /**
   * Check if notifications are available and permitted
   */
  async checkPermissions(): Promise<boolean> {
    if (isInWrapperApp()) return isInitialized();
    if ('Notification' in window) {
      return Notification.permission === 'granted';
    }
    return false;
  }

  /**
   * Get OneSignal player/subscription info
   */
  async getSubscriptionInfo(): Promise<{ playerId?: string; pushToken?: string } | null> {
    return getOneSignalInfo();
  }

  /**
   * Schedule mining end notification (client-side timer)
   */
  async scheduleMiningEndNotification(sessionDurationMs: number): Promise<void> {
    if (this.notificationTimer) {
      clearTimeout(this.notificationTimer);
      this.notificationTimer = null;
    }

    const endTime = new Date(Date.now() + sessionDurationMs);
    localStorage.setItem(MINING_END_KEY, endTime.toISOString());
    log('[Notifications] Mining end scheduled for:', endTime.toISOString());
    
    this.notificationTimer = setTimeout(() => {
      this.sendMiningEndNotification();
    }, sessionDurationMs);
  }

  /**
   * Send the mining session ended notification
   */
  private async sendMiningEndNotification(): Promise<void> {
    if (!areMiningRemindersEnabled()) return;
    if (hasNotifiedToday()) return;

    const title = 'Keep mining ECOIN';
    const body = 'Tap to continue your daily mining and keep your streak.';

    try {
      let sent = false;
      const median = getMedianBridge();

      if (median) {
        if (median.share?.localNotification) {
          median.share.localNotification({
            title,
            message: body,
            identifier: 'mining-end'
          });
          sent = true;
        } else if (median.onesignal?.showNotification) {
          median.onesignal.showNotification({ title, body, url: '/home' });
          sent = true;
        }
      }
      
      if (!sent && 'Notification' in window && Notification.permission === 'granted') {
        const notification = new Notification(title, {
          body,
          icon: '/favicon.ico',
          tag: 'mining-end',
        });
        notification.onclick = () => {
          window.focus();
          window.location.href = '/home';
          notification.close();
        };
        sent = true;
      }

      if (sent) markNotifiedToday();
    } catch (error) {
      console.error('[Notifications] Failed to send notification:', error);
    }
  }

  /**
   * Cancel scheduled mining notifications
   */
  async cancelMiningNotifications(): Promise<void> {
    if (this.notificationTimer) {
      clearTimeout(this.notificationTimer);
      this.notificationTimer = null;
    }
    localStorage.removeItem(MINING_END_KEY);
  }

  /**
   * Cancel all notifications
   */
  async cancelAllNotifications(): Promise<void> {
    await this.cancelMiningNotifications();
  }

  /**
   * Check if notification service is available
   */
  async isAvailable(): Promise<boolean> {
    return isInWrapperApp() || 'Notification' in window;
  }

  /**
   * Get scheduled mining end time
   */
  getScheduledMiningEndTime(): Date | null {
    const stored = localStorage.getItem(MINING_END_KEY);
    return stored ? new Date(stored) : null;
  }

  /**
   * Set external user ID for targeted notifications
   */
  async setExternalUserId(userId: string): Promise<void> {
    setExternalUserId(userId);
  }

  /**
   * Add tags for segmentation
   */
  async addTags(tags: Record<string, string>): Promise<void> {
    addTags(tags);
  }

  /**
   * Clear today's notification flag
   */
  clearNotificationFlag(): void {
    localStorage.removeItem(LAST_NOTIFICATION_DATE_KEY);
  }

  /**
   * Send streak at-risk reminder notification
   */
  async sendStreakRiskNotification(currentStreak: number): Promise<void> {
    const lastSent = localStorage.getItem(STREAK_REMINDER_KEY);
    const today = new Date().toDateString();
    
    if (lastSent === today) return;

    const enabled = localStorage.getItem(STREAK_REMINDERS_ENABLED_KEY);
    if (enabled === 'false') return;

    const title = '🔥 Your streak is at risk!';
    const body = `Don't lose your ${currentStreak}-day streak! Start mining now.`;

    try {
      let sent = false;
      const median = getMedianBridge();

      if (median) {
        if (median.share?.localNotification) {
          median.share.localNotification({
            title,
            message: body,
            identifier: 'streak-risk'
          });
          sent = true;
        } else if (median.onesignal?.showNotification) {
          median.onesignal.showNotification({ title, body, url: '/home' });
          sent = true;
        }
      }
      
      if (!sent && 'Notification' in window && Notification.permission === 'granted') {
        const notification = new Notification(title, {
          body,
          icon: '/favicon.ico',
          tag: 'streak-risk',
          requireInteraction: true,
        });
        notification.onclick = () => {
          window.focus();
          window.location.href = '/home';
          notification.close();
        };
        sent = true;
      }

      if (sent) {
        localStorage.setItem(STREAK_REMINDER_KEY, today);
      }
    } catch (error) {
      console.error('[Notifications] Failed to send streak notification:', error);
    }
  }

  /**
   * Schedule streak risk check
   */
  scheduleStreakRiskReminder(currentStreak: number, delayMs = 4 * 60 * 60 * 1000): void {
    setTimeout(() => {
      this.sendStreakRiskNotification(currentStreak);
    }, delayMs);
  }

  /**
   * Set streak reminder preference
   */
  setStreakRemindersEnabled(enabled: boolean): void {
    localStorage.setItem(STREAK_REMINDERS_ENABLED_KEY, enabled.toString());
  }

  /**
   * Check if streak reminders are enabled
   */
  areStreakRemindersEnabled(): boolean {
    const saved = localStorage.getItem(STREAK_REMINDERS_ENABLED_KEY);
    return saved === null || saved === 'true';
  }

  /**
   * Check if push is working
   */
  isPushEnabled(): boolean {
    return isInitialized();
  }

  /**
   * Reset all push state (for debugging or user-triggered reset)
   */
  resetInitState(): void {
    resetCore();
  }
}

export const notificationService = NotificationService.getInstance();
