import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';
import type { Key } from './i18n';

/**
 * Daily earn reminders, scheduled on the phone itself, so they arrive on
 * time even offline and without any server push key:
 *  - "Daily earn complete" at the moment the running session ends
 *  - "Don't miss today" 6 hours after that if the user has not come back,
 *    or 20 hours after an app open with no session running
 * Each schedule replaces the previous one with the same id, so a user who
 * comes back never gets a stale nudge. Best-effort: never blocks the app.
 */
type T = (key: Key, vars?: Record<string, string | number>) => string;

const CHANNEL = 'daily-earn';
const END_ID = 'eco-session-end';
const BACK_ID = 'eco-come-back';
const STREAK_ID = 'eco-streak-risk';
const HOUR = 3600_000;

let setupDone: Promise<void> | null = null;

function setup(t: T) {
  if (!setupDone) {
    setupDone = (async () => {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
        }),
      });
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync(CHANNEL, {
          name: t('notify.channel'),
          importance: AndroidImportance.HIGH,
        });
      }
    })().catch(() => {
      setupDone = null;
    });
  }
  return setupDone;
}

async function scheduleAt(id: string, date: Date, title: string, body: string) {
  await Notifications.cancelScheduledNotificationAsync(id).catch(() => undefined);
  if (date.getTime() <= Date.now() + 5_000) return;
  await Notifications.scheduleNotificationAsync({
    identifier: id,
    content: { title, body, data: { url: '/earn' } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL },
  });
  console.log(`[notify] scheduled ${id} at ${date.toISOString()}`);
}

/** Call whenever the session state is known: on open, after start, after collect. */
export async function planReminders(
  t: T,
  runningEndsAtIso: string | null,
  streak?: { days: number; activeToday: boolean },
) {
  if (Platform.OS === 'web') return;
  try {
    await setup(t);
    const endMs = runningEndsAtIso ? new Date(runningEndsAtIso).getTime() : 0;
    if (endMs > Date.now()) {
      await scheduleAt(END_ID, new Date(endMs), t('notify.endTitle'), t('notify.endBody'));
      await scheduleAt(BACK_ID, new Date(endMs + 6 * HOUR), t('notify.backTitle'), t('notify.backBody'));
    } else {
      await Notifications.cancelScheduledNotificationAsync(END_ID).catch(() => undefined);
      await scheduleAt(BACK_ID, new Date(Date.now() + 20 * HOUR), t('notify.backTitle'), t('notify.backBody'));
    }
    // Streak at risk: at 7 pm local time on a day with no activity yet.
    await Notifications.cancelScheduledNotificationAsync(STREAK_ID).catch(() => undefined);
    if (streak && streak.days > 0 && !streak.activeToday) {
      const at = new Date();
      at.setHours(19, 0, 0, 0);
      if (at.getTime() > Date.now() + 60_000) {
        await scheduleAt(STREAK_ID, at, t('notify.streakTitle', { n: streak.days }), t('notify.streakBody'));
      }
    }
  } catch (e) {
    console.log(`[notify] failed ${String(e)}`);
  }
}

/** On sign-out: no reminders for an account that is no longer on this phone. */
export async function clearReminders() {
  if (Platform.OS === 'web') return;
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => undefined);
}
