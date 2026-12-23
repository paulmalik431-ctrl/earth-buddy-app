import { supabase } from './supabase';

/**
 * Asks the server to push "your Daily earn session has ended" at the moment
 * the session ends (existing schedule-mining-reminder function, via OneSignal).
 * Best-effort: a failed schedule never blocks the session.
 */
export async function scheduleSessionEndReminder(userId: string, endsAtIso: string) {
  const delayMinutes = Math.max(0, Math.floor((new Date(endsAtIso).getTime() - Date.now()) / 60000));
  await supabase.functions
    .invoke('schedule-mining-reminder', { body: { user_id: userId, reminder_type: 'mining_end', delay_minutes: delayMinutes } })
    .catch(() => undefined);
}

/** A gentle nudge 20 hours after a check-in if the user has not come back. */
export async function scheduleStreakReminder(userId: string, streakDays: number) {
  await supabase.functions
    .invoke('schedule-mining-reminder', {
      body: { user_id: userId, reminder_type: 'streak_risk', delay_minutes: 20 * 60, streak_days: streakDays },
    })
    .catch(() => undefined);
}
