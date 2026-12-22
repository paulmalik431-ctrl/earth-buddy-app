import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import {
  AdEventType,
  BannerAd,
  BannerAdSize,
  InterstitialAd,
  RewardedAd,
  RewardedAdEventType,
  TestIds,
} from 'react-native-google-mobile-ads';
import { supabase } from './supabase';

/*
 * Ad rules for ECO (AdMob policy for ad units that offer rewards):
 * - A rewarded ad never pays, boosts or unlocks ECOIN. Cryptocurrency is a
 *   "direct monetary item" and may not be offered as a reward.
 * - Rewarded ads give in-app cosmetic items only (badges), recorded by the
 *   grant_ad_cosmetic database function, at most 5 a day.
 * - Rewarded ads play only after the user taps "Watch an ad".
 * - Interstitials run at natural breaks (after submitting proof), never as
 *   the price of starting a Daily earn session.
 * Unit IDs come from EAS environment variables; development builds use
 * Google's test units.
 */
const pick = (android?: string, ios?: string, test?: string) =>
  (Platform.OS === 'ios' ? ios : android) || (test as string);

export const AD_UNITS = {
  banner: __DEV__
    ? TestIds.ADAPTIVE_BANNER
    : pick(process.env.EXPO_PUBLIC_ADMOB_BANNER_ANDROID, process.env.EXPO_PUBLIC_ADMOB_BANNER_IOS, TestIds.ADAPTIVE_BANNER),
  interstitial: __DEV__
    ? TestIds.INTERSTITIAL
    : pick(process.env.EXPO_PUBLIC_ADMOB_INTERSTITIAL_ANDROID, process.env.EXPO_PUBLIC_ADMOB_INTERSTITIAL_IOS, TestIds.INTERSTITIAL),
  rewarded: __DEV__
    ? TestIds.REWARDED
    : pick(process.env.EXPO_PUBLIC_ADMOB_REWARDED_ANDROID, process.env.EXPO_PUBLIC_ADMOB_REWARDED_IOS, TestIds.REWARDED),
};

export function Banner() {
  if (Platform.OS === 'web') return null;
  return (
    <View style={{ alignItems: 'center', minHeight: 50 }}>
      <BannerAd unitId={AD_UNITS.banner} size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER} />
    </View>
  );
}

let lastInterstitial = 0;
/** Shows an interstitial at a natural break, at most once every 3 minutes. */
export function showInterstitialAtBreak() {
  if (Platform.OS === 'web' || Date.now() - lastInterstitial < 180_000) return;
  const ad = InterstitialAd.createForAdRequest(AD_UNITS.interstitial);
  const off = ad.addAdEventListener(AdEventType.LOADED, () => {
    lastInterstitial = Date.now();
    ad.show().catch(() => undefined);
    off();
  });
  ad.load();
}

export type CosmeticResult = { badge: string; remaining_today: number };

/** Loads a rewarded ad when asked; the reward is a cosmetic badge, never ECOIN. */
export function useRewardedCosmetic() {
  const [state, setState] = useState<'idle' | 'loading' | 'showing'>('idle');
  const [ad, setAd] = useState<RewardedAd | null>(null);
  const [result, setResult] = useState<CosmeticResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ad) return;
    const offLoad = ad.addAdEventListener(RewardedAdEventType.LOADED, () => {
      setState('showing');
      ad.show().catch(() => setState('idle'));
    });
    const offEarn = ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, async () => {
      const { data, error: err } = await supabase.rpc('grant_ad_cosmetic');
      if (err) setError(err.message);
      else setResult(data as CosmeticResult);
    });
    const offClose = ad.addAdEventListener(AdEventType.CLOSED, () => {
      setState('idle');
      setAd(null);
    });
    const offErr = ad.addAdEventListener(AdEventType.ERROR, () => {
      setError('No ad available right now. Try again later.');
      setState('idle');
      setAd(null);
    });
    return () => {
      offLoad();
      offEarn();
      offClose();
      offErr();
    };
  }, [ad]);

  const watch = () => {
    if (Platform.OS === 'web') return;
    setError(null);
    setResult(null);
    const next = RewardedAd.createForAdRequest(AD_UNITS.rewarded);
    setAd(next);
    setState('loading');
    next.load();
  };

  return { watch, state, result, error };
}
