import { Platform } from 'react-native';

/**
 * App Store guideline 3.1.5(v): crypto apps may not offer currency for
 * "encouraging other users to download". Joining a friend's circle with a
 * code gives no ECOIN on any platform. The inviter does get a streak freeze,
 * which is not currency; to stay well clear of the rule the iPhone app does
 * not present that as something you get for inviting.
 */
export const INVITE_PERK_COPY = Platform.OS !== 'ios';
