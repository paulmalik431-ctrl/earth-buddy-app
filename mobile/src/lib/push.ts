import Constants from 'expo-constants';
import { OneSignal } from 'react-native-onesignal';
import { clearReminders } from './reminders';
import { supabase } from './supabase';

/**
 * Links this device to the signed-in user in the three ways the existing
 * push functions target people:
 *  - external_id (OneSignal.login): send-push-notification, tree follow-ups
 *  - the `uid` tag: the 24-hour session-end and streak reminders
 *  - the push subscription id saved in user_push_tokens: the daily
 *    dispatcher, inactivity nudge and session-2 reminder
 */
let linkedFor: string | null = null;

export function linkPushUser(uid: string) {
  OneSignal.login(uid);
  OneSignal.User.addTag('uid', uid);
  OneSignal.User.addTag('app_user', 'native');

  if (linkedFor === uid) return;
  linkedFor = uid;

  const save = async (subscriptionId: string | null | undefined) => {
    if (!subscriptionId) return;
    await supabase.functions
      .invoke('link-onesignal-user', { body: { onesignal_id: subscriptionId } })
      .catch(() => undefined);
  };

  // The id exists only once the device has registered with OneSignal, which
  // can take a few seconds after first launch, so also listen for it.
  OneSignal.User.pushSubscription.getIdAsync().then(save).catch(() => undefined);
  OneSignal.User.pushSubscription.addEventListener('change', (e) => {
    if (linkedFor === uid) save(e.current.id);
  });
}

export function unlinkPushUser() {
  linkedFor = null;
  OneSignal.logout();
  clearReminders().catch(() => undefined);
}

/** Starts OneSignal once, when the app opens. */
export function initPush() {
  const appId = Constants.expoConfig?.extra?.oneSignalAppId as string | undefined;
  if (appId) OneSignal.initialize(appId);
}

/** Asks for notification permission; resolves to whether it was granted. */
export const requestPushPermission = () => OneSignal.Notifications.requestPermission(true).catch(() => false);
