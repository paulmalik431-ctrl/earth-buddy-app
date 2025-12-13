import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor } from '@capacitor/core';

export class NotificationService {
  private static instance: NotificationService;

  public static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  async requestPermissions(): Promise<boolean> {
    if (!Capacitor.isNativePlatform()) {
      console.log('Notifications: Not available on web');
      return false;
    }

    try {
      const permission = await LocalNotifications.requestPermissions();
      return permission.display === 'granted';
    } catch (error) {
      console.error('Failed to request notification permissions:', error);
      return false;
    }
  }

  async scheduleMiningEndNotification(delayInMs: number): Promise<void> {
    if (!Capacitor.isNativePlatform()) {
      console.log('Notifications: Not available on web, skipping notification schedule');
      return;
    }

    try {
      // Cancel any existing notifications
      await LocalNotifications.cancel({ notifications: [{ id: 1 }] });

      // Schedule new notification
      const scheduleTime = new Date(Date.now() + delayInMs);
      
      await LocalNotifications.schedule({
        notifications: [
          {
            id: 1,
            title: '⚡ Mining Session Complete!',
            body: 'Your mining session has ended. Start a new session to continue earning E-coins!',
            schedule: { at: scheduleTime },
            actionTypeId: 'MINING_END',
            extra: {
              type: 'mining_complete'
            }
          }
        ]
      });

      console.log('Mining end notification scheduled for:', scheduleTime);
    } catch (error) {
      console.error('Failed to schedule notification:', error);
    }
  }

  async cancelAllNotifications(): Promise<void> {
    if (!Capacitor.isNativePlatform()) {
      return;
    }

    try {
      await LocalNotifications.cancel({ notifications: [{ id: 1 }] });
    } catch (error) {
      console.error('Failed to cancel notifications:', error);
    }
  }

  async sendReferralBoostNotification(inviteeName: string, boostMinutes: number): Promise<void> {
    if (!Capacitor.isNativePlatform()) {
      console.log('Notifications: Not available on web, skipping referral notification');
      return;
    }

    try {
      await LocalNotifications.schedule({
        notifications: [
          {
            id: 2,
            title: '🎉 Referral Bonus!',
            body: `${inviteeName} joined using your code! You earned ${boostMinutes} min boost time!`,
            schedule: { at: new Date(Date.now() + 1000) }, // 1 second delay
            actionTypeId: 'REFERRAL_BONUS',
            extra: {
              type: 'referral_bonus',
              invitee_name: inviteeName,
              boost_minutes: boostMinutes
            }
          }
        ]
      });

      console.log('Referral boost notification sent for:', inviteeName);
    } catch (error) {
      console.error('Failed to send referral notification:', error);
    }
  }

  async isAvailable(): Promise<boolean> {
    return Capacitor.isNativePlatform();
  }
}

export const notificationService = NotificationService.getInstance();
