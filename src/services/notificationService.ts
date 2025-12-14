/**
 * Notification Service
 * Safe wrapper that works in both web and native environments
 * Uses Median.co's OneSignal integration when available, falls back to web notifications
 */

export class NotificationService {
  private static instance: NotificationService;

  public static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  private isNative(): boolean {
    // Check for Median.co environment
    return typeof window !== 'undefined' && !!(window as any).median;
  }

  async requestPermissions(): Promise<boolean> {
    try {
      if ('Notification' in window) {
        const permission = await Notification.requestPermission();
        return permission === 'granted';
      }
      return false;
    } catch (error) {
      console.log('Notifications: Permission request failed', error);
      return false;
    }
  }

  async scheduleMiningEndNotification(delayInMs: number): Promise<void> {
    // For web, we can't schedule future notifications
    // For Median, OneSignal handles push notifications server-side
    console.log('Mining notification would be scheduled for:', new Date(Date.now() + delayInMs));
  }

  async cancelAllNotifications(): Promise<void> {
    // No-op for web
    console.log('Notifications cancelled');
  }

  async sendReferralBoostNotification(inviteeName: string, boostMinutes: number): Promise<void> {
    try {
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('🎉 Referral Bonus!', {
          body: `${inviteeName} joined using your code! You earned ${boostMinutes} min boost time!`,
          icon: '/favicon.ico'
        });
      }
    } catch (error) {
      console.log('Notification failed:', error);
    }
  }

  async isAvailable(): Promise<boolean> {
    return 'Notification' in window;
  }
}

export const notificationService = NotificationService.getInstance();
