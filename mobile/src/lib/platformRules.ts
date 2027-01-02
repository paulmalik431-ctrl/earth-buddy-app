import { Platform } from 'react-native';

/**
 * App Store guideline 3.1.5(v): crypto apps may not offer currency for
 * "encouraging other users to download". Referral bonuses are therefore
 * shown and recorded on Android only.
 */
export const REFERRAL_REWARDS = Platform.OS !== 'ios';
