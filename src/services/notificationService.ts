/**
 * Notification Service
 * Handles push/local notifications for mining session reminders
 * Uses Capacitor Local Notifications for scheduled notifications
 */

interface LocalNotificationsPlugin {
  schedule: (options: { notifications: ScheduledNotification[] }) => Promise<{ notifications: { id: number }[] }>;
  cancel: (options: { notifications: { id: number }[] }) => Promise<void>;
  requestPermissions: () => Promise<{ display: string }>;
  checkPermissions: () => Promise<{ display: string }>;
  getPending: () => Promise<{ notifications: { id: number }[] }>;
}

interface ScheduledNotification {
  id: number;
  title: string;
  body: string;
  schedule: {
    at: Date;
    allowWhileIdle?: boolean;
  };
  sound?: string;
  smallIcon?: string;
  largeIcon?: string;
  channelId?: string;
  extra?: Record<string, any>;
}

// Notification IDs
const MINING_END_NOTIFICATION_ID = 1001;
const MINING_REMINDER_NOTIFICATION_ID = 1002;
const REFERRAL_NOTIFICATION_ID = 2001;

export class NotificationService {
  private static instance: NotificationService;
  private localNotifications: LocalNotificationsPlugin | null = null;
  private isInitialized = false;

  public static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  private async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      // Dynamically import Capacitor Local Notifications
      const { LocalNotifications } = await import('@capacitor/local-notifications');
      this.localNotifications = LocalNotifications as unknown as LocalNotificationsPlugin;
      this.isInitialized = true;
      console.log('NotificationService: Capacitor Local Notifications initialized');
    } catch (error) {
      console.log('NotificationService: Capacitor not available, using web fallback');
      this.isInitialized = true;
    }
  }

  private isNative(): boolean {
    return typeof window !== 'undefined' && !!(window as any).Capacitor;
  }

  async requestPermissions(): Promise<boolean> {
    await this.initialize();

    try {
      // Try Capacitor first
      if (this.localNotifications) {
        const result = await this.localNotifications.requestPermissions();
        return result.display === 'granted';
      }

      // Fallback to web notifications
      if ('Notification' in window) {
        const permission = await Notification.requestPermission();
        return permission === 'granted';
      }

      return false;
    } catch (error) {
      console.log('NotificationService: Permission request failed', error);
      return false;
    }
  }

  async checkPermissions(): Promise<boolean> {
    await this.initialize();

    try {
      if (this.localNotifications) {
        const result = await this.localNotifications.checkPermissions();
        return result.display === 'granted';
      }

      if ('Notification' in window) {
        return Notification.permission === 'granted';
      }

      return false;
    } catch (error) {
      console.log('NotificationService: Permission check failed', error);
      return false;
    }
  }

  async scheduleMiningEndNotification(sessionDurationMs: number): Promise<void> {
    await this.initialize();

    const endTime = new Date(Date.now() + sessionDurationMs);
    
    // Schedule a reminder 5 minutes before session ends
    const reminderTime = new Date(endTime.getTime() - 5 * 60 * 1000);

    try {
      if (this.localNotifications) {
        // Cancel any existing mining notifications first
        await this.cancelMiningNotifications();

        const notifications: ScheduledNotification[] = [
          {
            id: MINING_END_NOTIFICATION_ID,
            title: '⛏️ Mining Session Complete!',
            body: 'Your 24-hour mining session has ended. Tap to claim your E-coins and start a new session!',
            schedule: {
              at: endTime,
              allowWhileIdle: true,
            },
            sound: 'default',
            smallIcon: 'ic_stat_icon_config_sample',
            channelId: 'mining',
            extra: {
              action: 'mining_complete',
            },
          },
          {
            id: MINING_REMINDER_NOTIFICATION_ID,
            title: '⏰ Mining Almost Done!',
            body: '5 minutes left in your mining session. Get ready to claim your rewards!',
            schedule: {
              at: reminderTime,
              allowWhileIdle: true,
            },
            sound: 'default',
            smallIcon: 'ic_stat_icon_config_sample',
            channelId: 'mining',
            extra: {
              action: 'mining_reminder',
            },
          },
        ];

        // Only schedule reminder if it's in the future
        const validNotifications = notifications.filter(n => n.schedule.at.getTime() > Date.now());
        
        if (validNotifications.length > 0) {
          await this.localNotifications.schedule({ notifications: validNotifications });
          console.log('NotificationService: Mining notifications scheduled', {
            endTime: endTime.toISOString(),
            reminderTime: reminderTime.toISOString(),
          });
        }
      } else {
        // Web fallback - store in localStorage for service worker
        localStorage.setItem('mining_end_time', endTime.toISOString());
        console.log('NotificationService: Mining end time saved for web', endTime.toISOString());
      }
    } catch (error) {
      console.error('NotificationService: Failed to schedule mining notification', error);
    }
  }

  async cancelMiningNotifications(): Promise<void> {
    await this.initialize();

    try {
      if (this.localNotifications) {
        await this.localNotifications.cancel({
          notifications: [
            { id: MINING_END_NOTIFICATION_ID },
            { id: MINING_REMINDER_NOTIFICATION_ID },
          ],
        });
        console.log('NotificationService: Mining notifications cancelled');
      }

      // Clear web storage
      localStorage.removeItem('mining_end_time');
    } catch (error) {
      console.error('NotificationService: Failed to cancel notifications', error);
    }
  }

  async cancelAllNotifications(): Promise<void> {
    await this.cancelMiningNotifications();
  }

  async sendReferralBoostNotification(inviteeName: string, boostMinutes: number): Promise<void> {
    await this.initialize();

    try {
      if (this.localNotifications) {
        await this.localNotifications.schedule({
          notifications: [
            {
              id: REFERRAL_NOTIFICATION_ID + Math.floor(Math.random() * 1000),
              title: '🎉 Referral Bonus!',
              body: `${inviteeName} joined using your code! You earned ${boostMinutes} min boost time!`,
              schedule: {
                at: new Date(Date.now() + 1000), // 1 second delay
              },
              sound: 'default',
              channelId: 'rewards',
            },
          ],
        });
      } else if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('🎉 Referral Bonus!', {
          body: `${inviteeName} joined using your code! You earned ${boostMinutes} min boost time!`,
          icon: '/favicon.ico',
        });
      }
    } catch (error) {
      console.log('NotificationService: Referral notification failed', error);
    }
  }

  async sendInstantNotification(title: string, body: string): Promise<void> {
    await this.initialize();

    try {
      if (this.localNotifications) {
        await this.localNotifications.schedule({
          notifications: [
            {
              id: Math.floor(Math.random() * 10000),
              title,
              body,
              schedule: {
                at: new Date(Date.now() + 500),
              },
              sound: 'default',
            },
          ],
        });
      } else if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(title, {
          body,
          icon: '/favicon.ico',
        });
      }
    } catch (error) {
      console.log('NotificationService: Instant notification failed', error);
    }
  }

  async getPendingNotifications(): Promise<number[]> {
    await this.initialize();

    try {
      if (this.localNotifications) {
        const result = await this.localNotifications.getPending();
        return result.notifications.map(n => n.id);
      }
      return [];
    } catch (error) {
      console.log('NotificationService: Failed to get pending notifications', error);
      return [];
    }
  }

  async isAvailable(): Promise<boolean> {
    await this.initialize();
    return this.localNotifications !== null || 'Notification' in window;
  }
}

export const notificationService = NotificationService.getInstance();
