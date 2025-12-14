/**
 * Notification Service
 * Handles push/local notifications for mining session reminders
 * Uses Web Notifications API with localStorage scheduling for web
 * Native Capacitor notifications are handled in the native app build
 */

// Notification IDs
const MINING_END_KEY = 'mining_end_notification';
const NOTIFICATION_PERMISSION_KEY = 'notification_permission_asked';

export class NotificationService {
  private static instance: NotificationService;
  private checkInterval: ReturnType<typeof setInterval> | null = null;

  public static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  constructor() {
    // Start checking for scheduled notifications
    this.startNotificationChecker();
  }

  private startNotificationChecker(): void {
    // Check every minute for scheduled notifications
    if (this.checkInterval) return;
    
    this.checkInterval = setInterval(() => {
      this.checkScheduledNotifications();
    }, 60000); // Check every minute
  }

  private async checkScheduledNotifications(): Promise<void> {
    const miningEndTime = localStorage.getItem(MINING_END_KEY);
    if (!miningEndTime) return;

    const endTime = new Date(miningEndTime).getTime();
    const now = Date.now();
    const fiveMinutes = 5 * 60 * 1000;

    // 5-minute warning
    if (endTime - now <= fiveMinutes && endTime - now > fiveMinutes - 60000) {
      await this.showWebNotification(
        '⏰ Mining Almost Done!',
        '5 minutes left in your mining session. Get ready to claim your rewards!'
      );
    }

    // Session complete
    if (now >= endTime) {
      await this.showWebNotification(
        '⛏️ Mining Session Complete!',
        'Your 24-hour mining session has ended. Tap to claim your E-coins and start a new session!'
      );
      localStorage.removeItem(MINING_END_KEY);
    }
  }

  private async showWebNotification(title: string, body: string): Promise<void> {
    if (!('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;

    try {
      new Notification(title, {
        body,
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        tag: 'mining-notification',
        requireInteraction: true,
      });
    } catch (error) {
      console.log('NotificationService: Web notification failed', error);
    }
  }

  async requestPermissions(): Promise<boolean> {
    try {
      if (!('Notification' in window)) {
        console.log('NotificationService: Notifications not supported');
        return false;
      }

      if (Notification.permission === 'granted') {
        return true;
      }

      if (Notification.permission === 'denied') {
        return false;
      }

      const permission = await Notification.requestPermission();
      return permission === 'granted';
    } catch (error) {
      console.log('NotificationService: Permission request failed', error);
      return false;
    }
  }

  async checkPermissions(): Promise<boolean> {
    if (!('Notification' in window)) return false;
    return Notification.permission === 'granted';
  }

  async scheduleMiningEndNotification(sessionDurationMs: number): Promise<void> {
    const endTime = new Date(Date.now() + sessionDurationMs);
    
    // Store the end time for the notification checker
    localStorage.setItem(MINING_END_KEY, endTime.toISOString());
    
    console.log('NotificationService: Mining notification scheduled for', endTime.toISOString());

    // For visibility timeout (if page stays open), set a timeout for the notification
    // This works even in the background on some browsers
    if (sessionDurationMs < 24 * 60 * 60 * 1000) {
      // Set timeout for 5-minute warning
      const warningDelay = Math.max(0, sessionDurationMs - 5 * 60 * 1000);
      setTimeout(() => {
        this.showWebNotification(
          '⏰ Mining Almost Done!',
          '5 minutes left in your mining session. Get ready to claim your rewards!'
        );
      }, warningDelay);

      // Set timeout for session complete
      setTimeout(() => {
        this.showWebNotification(
          '⛏️ Mining Session Complete!',
          'Your 24-hour mining session has ended. Tap to claim your E-coins and start a new session!'
        );
        localStorage.removeItem(MINING_END_KEY);
      }, sessionDurationMs);
    }
  }

  async cancelMiningNotifications(): Promise<void> {
    localStorage.removeItem(MINING_END_KEY);
    console.log('NotificationService: Mining notifications cancelled');
  }

  async cancelAllNotifications(): Promise<void> {
    await this.cancelMiningNotifications();
  }

  async sendReferralBoostNotification(inviteeName: string, boostMinutes: number): Promise<void> {
    await this.showWebNotification(
      '🎉 Referral Bonus!',
      `${inviteeName} joined using your code! You earned ${boostMinutes} min boost time!`
    );
  }

  async sendInstantNotification(title: string, body: string): Promise<void> {
    await this.showWebNotification(title, body);
  }

  async isAvailable(): Promise<boolean> {
    return 'Notification' in window;
  }

  getScheduledMiningEndTime(): Date | null {
    const stored = localStorage.getItem(MINING_END_KEY);
    return stored ? new Date(stored) : null;
  }
}

export const notificationService = NotificationService.getInstance();
