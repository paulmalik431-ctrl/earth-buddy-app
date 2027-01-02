import AsyncStorage from '@react-native-async-storage/async-storage';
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
// The translator last used to plan reminders, so callers that only hold data (the wallet) can plan too.
let translate: T | null = null;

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
  translate = t;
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

const WEEK_ONE: { day: number; title: Key; body: Key; url: string }[] = [
  { day: 1, title: 'notify.d1Title', body: 'notify.d1Body', url: '/earn' },
  { day: 3, title: 'notify.d3Title', body: 'notify.d3Body', url: '/community' },
  { day: 5, title: 'notify.d5Title', body: 'notify.d5Body', url: '/prove' },
  { day: 7, title: 'notify.d7Title', body: 'notify.d7Body', url: '/impact' },
];

/**
 * A new account's first week: four short notes (days 1, 3, 5 and 7, at
 * 10 in the morning on the phone's own clock) that introduce one thing
 * each. Scheduled once per account on this phone, and only for accounts
 * created in the last day, so nobody who has been here for months gets them.
 */
export async function planFirstWeek(t: T, uid: string, accountCreatedAt: string | undefined) {
  if (Platform.OS === 'web' || !accountCreatedAt) return;
  try {
    const key = `eco.week1.${uid}`;
    if (await AsyncStorage.getItem(key)) return;
    await AsyncStorage.setItem(key, '1');
    const created = new Date(accountCreatedAt).getTime();
    if (!(Date.now() - created < 24 * HOUR)) return;
    await setup(t);
    for (const n of WEEK_ONE) {
      const at = new Date(created + n.day * 24 * HOUR);
      at.setHours(10, 0, 0, 0);
      if (at.getTime() <= Date.now() + 60_000) continue;
      await Notifications.scheduleNotificationAsync({
        identifier: `eco-week1-${n.day}`,
        content: { title: t(n.title), body: t(n.body), data: { url: n.url } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL },
      });
    }
  } catch (e) {
    console.log(`[notify] first week failed ${String(e)}`);
  }
}

const TREE_PREFIX = 'eco-tree-';

/**
 * One note per tree on the morning its follow-up photo falls due (the next
 * five at most), opening the camera for that tree. Trees that are no longer
 * waiting have their note removed.
 */
export async function planFollowups(trees: { id: string; status: string; followup_due_at: string | null }[]) {
  if (Platform.OS === 'web' || !translate) return;
  const t = translate;
  try {
    await setup(t);
    const wanted: { id: string; tree: string; at: Date }[] = [];
    for (const p of trees) {
      if (p.status !== 'pending' || !p.followup_due_at) continue;
      const due = new Date(p.followup_due_at);
      const at = new Date(due);
      at.setHours(10, 0, 0, 0);
      if (at.getTime() < due.getTime()) at.setDate(at.getDate() + 1);
      if (at.getTime() > Date.now() + 60_000) wanted.push({ id: TREE_PREFIX + p.id, tree: p.id, at });
    }
    wanted.sort((a, b) => a.at.getTime() - b.at.getTime());
    const next = wanted.slice(0, 5);
    const keep = new Set(next.map((n) => n.id));
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const have = new Set(scheduled.map((n) => n.identifier));
    for (const id of have) {
      if (id.startsWith(TREE_PREFIX) && !keep.has(id)) await Notifications.cancelScheduledNotificationAsync(id).catch(() => undefined);
    }
    for (const n of next) {
      if (have.has(n.id)) continue;
      await Notifications.scheduleNotificationAsync({
        identifier: n.id,
        content: { title: t('notify.treeTitle'), body: t('notify.treeBody'), data: { url: `/prove?followup=${n.tree}` } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: n.at, channelId: CHANNEL },
      });
    }
  } catch (e) {
    console.log(`[notify] follow-ups failed ${String(e)}`);
  }
}

/** On sign-out: no reminders for an account that is no longer on this phone. */
export async function clearReminders() {
  if (Platform.OS === 'web') return;
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => undefined);
}

/**
 * Runs `open` with the screen a reminder points to when the user taps it,
 * including a tap that launched the app. Returns a function that stops listening.
 */
export function onReminderOpened(open: (path: string) => void) {
  if (Platform.OS === 'web') return () => undefined;
  const read = (response: Notifications.NotificationResponse | null | undefined) => {
    const url = response?.notification.request.content.data?.url;
    if (typeof url === 'string' && url.startsWith('/')) open(url);
  };
  try {
    read(Notifications.getLastNotificationResponse());
  } catch {
    /* not available on this platform */
  }
  const sub = Notifications.addNotificationResponseReceivedListener(read);
  return () => sub.remove();
}
