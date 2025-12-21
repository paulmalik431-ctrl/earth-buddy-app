/**
 * Notification Service
 * Uses OneSignal via Median.co native bridge for push notifications
 * Also supports local notifications for mining session reminders
 */

// Storage keys
const MINING_END_KEY = 'mining_end_notification';
const LAST_NOTIFICATION_DATE_KEY = 'last_mining_notification_date';
const MINING_REMINDERS_KEY = 'mining_reminders';
const STREAK_REMINDER_KEY = 'streak_reminder_sent';
const STREAK_REMINDERS_ENABLED_KEY = 'streak_reminders_enabled';

// Only log in development
const isDev = typeof window !== 'undefined' && 
  (window.location.hostname === 'localhost' || 
   window.location.hostname === '127.0.0.1' || 
   window.location.hostname.includes('lovableproject.com'));

const log = (message: string, data?: unknown) => {
  if (!isDev) return;
  if (data !== undefined) {
    console.log(message, data);
  } else {
    console.log(message);
  }
};

// Get Median OneSignal bridge
const getMedianOneSignal = (): any => {
  if (typeof window === 'undefined') return null;
  return (window as any).median?.onesignal?.onesignalInfo;
};

const isMedianAvailable = (): boolean => {
  return !!(window as any).median;
};

// Check if mining reminders are enabled
const areMiningRemindersEnabled = (): boolean => {
  const saved = localStorage.getItem(MINING_REMINDERS_KEY);
  return saved === null || saved === 'true'; // Default to true
};

// Check if we already sent a notification today
const hasNotifiedToday = (): boolean => {
  const lastDate = localStorage.getItem(LAST_NOTIFICATION_DATE_KEY);
  if (!lastDate) return false;
  
  const today = new Date().toDateString();
  return lastDate === today;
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
   * Request push notification permissions via OneSignal
   */
  async requestPermissions(): Promise<boolean> {
    try {
      if (!isMedianAvailable()) {
        log('[Notifications] Median not available - running in web mode');
        // Check for web notification API
        if ('Notification' in window) {
          const permission = await Notification.requestPermission();
          return permission === 'granted';
        }
        return false;
      }

      // Median.co OneSignal prompts for permission automatically
      const median = (window as any).median;
      
      if (median?.onesignal?.register) {
        median.onesignal.register();
        log('[Notifications] OneSignal registration triggered');
        return true;
      }

      log('[Notifications] OneSignal not configured in Median');
      return false;
    } catch (error) {
      if (isDev) console.error('[Notifications] Permission request failed:', error);
      return false;
    }
  }

  /**
   * Check if notifications are available and permitted
   */
  async checkPermissions(): Promise<boolean> {
    if (isMedianAvailable()) return true;
    if ('Notification' in window) {
      return Notification.permission === 'granted';
    }
    return false;
  }

  /**
   * Get OneSignal player/subscription info
   */
  async getSubscriptionInfo(): Promise<{ playerId?: string; pushToken?: string } | null> {
    return new Promise((resolve) => {
      if (!isMedianAvailable()) {
        resolve(null);
        return;
      }

      const median = (window as any).median;
      
      if (median?.onesignal?.onesignalInfo) {
        median.onesignal.onesignalInfo((info: any) => {
          log('[Notifications] OneSignal info:', info);
          resolve({
            playerId: info?.oneSignalUserId,
            pushToken: info?.oneSignalPushToken
          });
        });
      } else {
        resolve(null);
      }
    });
  }

  /**
   * Schedule mining end notification
   * Sends local notification when the 24h session ends
   */
  async scheduleMiningEndNotification(sessionDurationMs: number): Promise<void> {
    // Clear any existing timer
    if (this.notificationTimer) {
      clearTimeout(this.notificationTimer);
      this.notificationTimer = null;
    }

    const endTime = new Date(Date.now() + sessionDurationMs);
    localStorage.setItem(MINING_END_KEY, endTime.toISOString());
    log('[Notifications] Mining end scheduled for:', endTime.toISOString());
    
    // Set a timer to send notification when session ends
    this.notificationTimer = setTimeout(() => {
      this.sendMiningEndNotification();
    }, sessionDurationMs);
  }

  /**
   * Send the mining session ended notification
   */
  private async sendMiningEndNotification(): Promise<void> {
    // Check if reminders are enabled
    if (!areMiningRemindersEnabled()) {
      log('[Notifications] Mining reminders disabled, skipping notification');
      return;
    }

    // Check if we already notified today (prevent spam)
    if (hasNotifiedToday()) {
      log('[Notifications] Already notified today, skipping');
      return;
    }

    const title = 'Keep mining ECOIN';
    const body = 'Tap to continue your daily mining and keep your streak.';

    try {
      let sent = false;

      if (isMedianAvailable()) {
        const median = (window as any).median;
        
        // Try Median's local notification API first
        if (median?.share?.localNotification) {
          median.share.localNotification({
            title,
            message: body,
            identifier: 'mining-end'
          });
          sent = true;
          log('[Notifications] Mining notification sent via Median localNotification');
        }
        // Fallback to OneSignal
        else if (median?.onesignal?.showNotification) {
          median.onesignal.showNotification({
            title,
            body,
            url: '/home'
          });
          sent = true;
          log('[Notifications] Mining notification sent via Median OneSignal');
        }
      }
      
      // Web notification fallback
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
        log('[Notifications] Mining notification sent via Web API');
      }

      if (sent) {
        markNotifiedToday();
      }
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
    return isMedianAvailable() || 'Notification' in window;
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
    if (!isMedianAvailable()) return;
    
    const median = (window as any).median;
    if (median?.onesignal?.externalUserId) {
      median.onesignal.externalUserId({ visitorId: userId });
      log('[Notifications] External user ID set:', userId);
    }
  }

  /**
   * Add tags for segmentation
   */
  async addTags(tags: Record<string, string>): Promise<void> {
    if (!isMedianAvailable()) return;
    
    const median = (window as any).median;
    if (median?.onesignal?.tags?.set) {
      median.onesignal.tags.set({ tags });
      log('[Notifications] Tags set:', tags);
    }
  }

  /**
   * Clear today's notification flag (for testing or new day)
   */
  clearNotificationFlag(): void {
    localStorage.removeItem(LAST_NOTIFICATION_DATE_KEY);
  }

  /**
   * Send streak at-risk reminder notification
   */
  async sendStreakRiskNotification(currentStreak: number): Promise<void> {
    // Check if we already sent a streak reminder today
    const lastSent = localStorage.getItem(STREAK_REMINDER_KEY);
    const today = new Date().toDateString();
    
    if (lastSent === today) {
      log('[Notifications] Streak reminder already sent today');
      return;
    }

    // Check if streak reminders are enabled
    const enabled = localStorage.getItem(STREAK_REMINDERS_ENABLED_KEY);
    if (enabled === 'false') {
      log('[Notifications] Streak reminders disabled');
      return;
    }

    const title = '🔥 Your streak is at risk!';
    const body = `Don't lose your ${currentStreak}-day streak! Start mining now to keep it going.`;

    try {
      let sent = false;

      if (isMedianAvailable()) {
        const median = (window as any).median;
        
        // Try Median's local notification API first
        if (median?.share?.localNotification) {
          median.share.localNotification({
            title,
            message: body,
            identifier: 'streak-risk'
          });
          sent = true;
          log('[Notifications] Streak notification sent via Median localNotification');
        }
        // Fallback to OneSignal showNotification
        else if (median?.onesignal?.showNotification) {
          median.onesignal.showNotification({
            title,
            body,
            url: '/home'
          });
          sent = true;
          log('[Notifications] Streak notification sent via Median OneSignal');
        }
      }
      
      // Web notification fallback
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
        log('[Notifications] Streak notification sent via Web API');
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
   * Call this when streak status changes to at_risk
   */
  scheduleStreakRiskReminder(currentStreak: number, delayMs: number = 4 * 60 * 60 * 1000): void {
    // Send reminder after 4 hours if streak is still at risk
    setTimeout(() => {
      this.sendStreakRiskNotification(currentStreak);
    }, delayMs);
    log('[Notifications] Streak risk reminder scheduled for', new Date(Date.now() + delayMs).toISOString());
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
    return saved === null || saved === 'true'; // Default to true
  }
}

export const notificationService = NotificationService.getInstance();
