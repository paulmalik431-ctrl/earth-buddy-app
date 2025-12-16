/**
 * Notification Service
 * Uses OneSignal via Median.co native bridge for push notifications
 */

// Storage keys
const MINING_END_KEY = 'mining_end_notification';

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

export class NotificationService {
  private static instance: NotificationService;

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
        return false;
      }

      // Median.co OneSignal prompts for permission automatically
      // We just need to check if it's available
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
    return isMedianAvailable();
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
   * Note: For true scheduled notifications, you'll need server-side scheduling
   * This stores the end time locally for reference
   */
  async scheduleMiningEndNotification(sessionDurationMs: number): Promise<void> {
    const endTime = new Date(Date.now() + sessionDurationMs);
    localStorage.setItem(MINING_END_KEY, endTime.toISOString());
    log('[Notifications] Mining end scheduled for:', endTime.toISOString());
    
    // For actual push notifications when app is closed, you need:
    // 1. Store the user's OneSignal player ID in your database
    // 2. Use a server-side scheduled job to send notifications via OneSignal API
  }

  /**
   * Cancel scheduled mining notifications
   */
  async cancelMiningNotifications(): Promise<void> {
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
    return isMedianAvailable();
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
}

export const notificationService = NotificationService.getInstance();
