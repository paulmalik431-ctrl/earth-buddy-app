/**
 * Notification Service - Production Ready
 * Uses OneSignal via Median.co native bridge for push notifications
 * Includes proper init guards, exponential backoff, and graceful fallbacks
 * 
 * CONFIGURATION REQUIRED IN MEDIAN DASHBOARD:
 * - OneSignal App ID must be set in Median dashboard
 * - Firebase/FCM must be properly configured
 */

// Storage keys
const MINING_END_KEY = 'mining_end_notification';
const LAST_NOTIFICATION_DATE_KEY = 'last_mining_notification_date';
const MINING_REMINDERS_KEY = 'mining_reminders';
const STREAK_REMINDER_KEY = 'streak_reminder_sent';
const STREAK_REMINDERS_ENABLED_KEY = 'streak_reminders_enabled';
const ONESIGNAL_INIT_KEY = 'onesignal_init_complete';
const ONESIGNAL_LAST_ATTEMPT_KEY = 'onesignal_last_attempt';

// Init tracking - module-level singleton guard
let oneSignalInitAttempted = false;
let oneSignalInitSuccess = false;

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

// Log once per session for important init messages
const logOnce = (() => {
  const logged = new Set<string>();
  return (key: string, message: string, data?: unknown) => {
    if (logged.has(key)) return;
    logged.add(key);
    if (data !== undefined) {
      console.log(message, data);
    } else {
      console.log(message);
    }
  };
})();

// Get Median OneSignal bridge
const getMedianOneSignal = (): any => {
  if (typeof window === 'undefined') return null;
  return (window as any).median?.onesignal?.onesignalInfo;
};

const isMedianAvailable = (): boolean => {
  return typeof window !== 'undefined' && !!(window as any).median;
};

// Check if we're in the wrapper app
const isInWrapperApp = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  const ua = (navigator.userAgent || '').toLowerCase();
  return ua.includes('median') || ua.includes('gonative');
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
  const today = new Date().toDateString();
  return lastDate === today;
};

// Mark that we sent a notification today
const markNotifiedToday = () => {
  localStorage.setItem(LAST_NOTIFICATION_DATE_KEY, new Date().toDateString());
};

// Exponential backoff helper
const getBackoffDelay = (attempt: number): number => {
  // 5s, 10s, 20s, 40s - then stop
  return Math.min(5000 * Math.pow(2, attempt), 40000);
};

// Check if enough time has passed since last attempt
const canRetryRegistration = (): boolean => {
  const lastAttempt = localStorage.getItem(ONESIGNAL_LAST_ATTEMPT_KEY);
  if (!lastAttempt) return true;
  
  const elapsed = Date.now() - parseInt(lastAttempt, 10);
  // Wait at least 1 hour between retry cycles
  return elapsed > 60 * 60 * 1000;
};

export class NotificationService {
  private static instance: NotificationService;
  private notificationTimer: ReturnType<typeof setTimeout> | null = null;
  private pushEnabled = true;

  public static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  /**
   * Initialize OneSignal - call once at app start
   * Has built-in guards to prevent duplicate initialization
   */
  async initializeOneSignal(): Promise<boolean> {
    // Guard: Only attempt once per session
    if (oneSignalInitAttempted) {
      log('[Notifications] OneSignal init already attempted this session');
      return oneSignalInitSuccess;
    }
    oneSignalInitAttempted = true;

    // Not in wrapper = no native push
    if (!isInWrapperApp()) {
      logOnce('web-mode', '[Notifications] Web mode - native push not available');
      return false;
    }

    // Check if Median is available
    if (!isMedianAvailable()) {
      logOnce('no-median', '[Notifications] Median bridge not available');
      return false;
    }

    // Check if we already successfully initialized
    const initComplete = localStorage.getItem(ONESIGNAL_INIT_KEY);
    if (initComplete === 'true') {
      logOnce('already-init', '[Notifications] OneSignal already initialized');
      oneSignalInitSuccess = true;
      return true;
    }

    // Check backoff period
    if (!canRetryRegistration()) {
      logOnce('backoff', '[Notifications] In backoff period, skipping registration');
      return false;
    }

    try {
      const median = (window as any).median;
      
      // Trigger OneSignal registration via Median bridge
      // The actual OneSignal App ID is configured in Median dashboard
      if (median?.onesignal?.register) {
        logOnce('registering', '[Notifications] Triggering OneSignal registration via Median');
        median.onesignal.register();
        
        // Wait a bit for registration to complete
        await new Promise(r => setTimeout(r, 2000));
        
        // Check if we got a player ID
        const info = await this.getSubscriptionInfo();
        if (info?.playerId) {
          oneSignalInitSuccess = true;
          localStorage.setItem(ONESIGNAL_INIT_KEY, 'true');
          logOnce('success', '[Notifications] OneSignal registration successful', { playerId: info.playerId });
          return true;
        }
      }
      
      // Registration didn't succeed immediately, but don't spam
      logOnce('pending', '[Notifications] OneSignal registration pending - will check again later');
      localStorage.setItem(ONESIGNAL_LAST_ATTEMPT_KEY, Date.now().toString());
      return false;
    } catch (error) {
      console.error('[Notifications] OneSignal init failed:', error);
      this.pushEnabled = false;
      localStorage.setItem(ONESIGNAL_LAST_ATTEMPT_KEY, Date.now().toString());
      return false;
    }
  }

  /**
   * Request push notification permissions via OneSignal
   */
  async requestPermissions(): Promise<boolean> {
    try {
      if (!isInWrapperApp()) {
        log('[Notifications] Not in wrapper - checking web notifications');
        if ('Notification' in window) {
          const permission = await Notification.requestPermission();
          return permission === 'granted';
        }
        return false;
      }

      // Use the init flow which has proper guards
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
    if (isInWrapperApp() && isMedianAvailable()) return this.pushEnabled;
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
        // Set a timeout in case callback never fires
        const timeout = setTimeout(() => {
          log('[Notifications] OneSignal info request timed out');
          resolve(null);
        }, 5000);

        median.onesignal.onesignalInfo((info: any) => {
          clearTimeout(timeout);
          if (info?.oneSignalUserId) {
            log('[Notifications] OneSignal info received', { 
              hasPlayerId: !!info?.oneSignalUserId,
              hasToken: !!info?.oneSignalPushToken 
            });
          }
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
    if (!areMiningRemindersEnabled()) {
      log('[Notifications] Mining reminders disabled, skipping notification');
      return;
    }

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
        
        if (median?.share?.localNotification) {
          median.share.localNotification({
            title,
            message: body,
            identifier: 'mining-end'
          });
          sent = true;
          log('[Notifications] Mining notification sent via Median localNotification');
        } else if (median?.onesignal?.showNotification) {
          median.onesignal.showNotification({
            title,
            body,
            url: '/home'
          });
          sent = true;
          log('[Notifications] Mining notification sent via Median OneSignal');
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
    return (isInWrapperApp() && isMedianAvailable()) || 'Notification' in window;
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
      log('[Notifications] External user ID set');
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
      log('[Notifications] Tags set');
    }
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
    
    if (lastSent === today) {
      log('[Notifications] Streak reminder already sent today');
      return;
    }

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
        
        if (median?.share?.localNotification) {
          median.share.localNotification({
            title,
            message: body,
            identifier: 'streak-risk'
          });
          sent = true;
          log('[Notifications] Streak notification sent via Median localNotification');
        } else if (median?.onesignal?.showNotification) {
          median.onesignal.showNotification({
            title,
            body,
            url: '/home'
          });
          sent = true;
          log('[Notifications] Streak notification sent via Median OneSignal');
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
   */
  scheduleStreakRiskReminder(currentStreak: number, delayMs: number = 4 * 60 * 60 * 1000): void {
    setTimeout(() => {
      this.sendStreakRiskNotification(currentStreak);
    }, delayMs);
    log('[Notifications] Streak risk reminder scheduled');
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
   * Check if push is working (for UI indicators)
   */
  isPushEnabled(): boolean {
    return this.pushEnabled && oneSignalInitSuccess;
  }

  /**
   * Clear init state (for debugging/testing)
   */
  resetInitState(): void {
    oneSignalInitAttempted = false;
    oneSignalInitSuccess = false;
    localStorage.removeItem(ONESIGNAL_INIT_KEY);
    localStorage.removeItem(ONESIGNAL_LAST_ATTEMPT_KEY);
    this.pushEnabled = true;
  }
}

export const notificationService = NotificationService.getInstance();
