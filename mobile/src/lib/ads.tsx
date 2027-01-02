import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AppState, Platform, View } from 'react-native';
import {
  AdEventType,
  AppOpenAd,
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
 * - Interstitials run at natural breaks (after submitting proof, after
 *   collecting earnings), never as the price of starting a Daily earn session.
 * - An app-open ad may show when the user returns to the app, never on the
 *   very first open, at most once every APP_OPEN_GAP_MS.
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
  appOpen: __DEV__
    ? TestIds.APP_OPEN
    : pick(process.env.EXPO_PUBLIC_ADMOB_APP_OPEN_ANDROID, process.env.EXPO_PUBLIC_ADMOB_APP_OPEN_IOS, TestIds.APP_OPEN),
  rewarded: __DEV__
    ? TestIds.REWARDED
    : pick(process.env.EXPO_PUBLIC_ADMOB_REWARDED_ANDROID, process.env.EXPO_PUBLIC_ADMOB_REWARDED_IOS, TestIds.REWARDED),
};

// One log line per ad event (visible in device logs; checked by the emulator test).
const adLog = (msg: string) => console.log(`[ads] ${msg}`);

// Ads may request only after the consent step has finished (see _layout).
let adsReady = false;
const readyListeners = new Set<() => void>();
export function markAdsReady() {
  adsReady = true;
  readyListeners.forEach((l) => l());
}
const subscribeReady = (l: () => void) => {
  readyListeners.add(l);
  return () => {
    readyListeners.delete(l);
  };
};
function useAdsReady() {
  return useSyncExternalStore(subscribeReady, () => adsReady, () => adsReady);
}

// Set while an interstitial or rewarded ad is on screen, and for a minute
// after it closes, so an app-open ad never follows another full-screen ad.
let fullScreenAdUntil = 0;
const holdFullScreen = (ms: number) => {
  fullScreenAdUntil = Math.max(fullScreenAdUntil, Date.now() + ms);
};

export function Banner() {
  const ready = useAdsReady();
  if (Platform.OS === 'web' || !ready) return null;
  return (
    <View style={{ alignItems: 'center', minHeight: 50 }}>
      <BannerAd
        unitId={AD_UNITS.banner}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        onAdLoaded={() => adLog('banner loaded')}
        onAdFailedToLoad={(e) => adLog(`banner failed ${e.code ?? ''} ${e.message ?? ''}`)}
      />
    </View>
  );
}

let lastInterstitial = 0;
/** Shows an interstitial at a natural break, at most once every 3 minutes. */
export function showInterstitialAtBreak() {
  if (Platform.OS === 'web' || !adsReady || Date.now() - lastInterstitial < 180_000) return;
  const ad = InterstitialAd.createForAdRequest(AD_UNITS.interstitial);
  ad.addAdEventListener(AdEventType.ERROR, (e) => adLog(`interstitial failed ${String(e)}`));
  const off = ad.addAdEventListener(AdEventType.LOADED, () => {
    adLog('interstitial loaded');
    lastInterstitial = Date.now();
    holdFullScreen(10 * 60_000);
    ad.show().catch(() => undefined);
    off();
  });
  const offClose = ad.addAdEventListener(AdEventType.CLOSED, () => {
    fullScreenAdUntil = Date.now() + 60_000;
    offClose();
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
      adLog('rewarded loaded');
      setState('showing');
      holdFullScreen(10 * 60_000);
      ad.show().catch(() => setState('idle'));
    });
    const offEarn = ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, async () => {
      const { data, error: err } = await supabase.rpc('grant_ad_cosmetic');
      if (err) setError(err.message);
      else setResult(data as CosmeticResult);
    });
    const offClose = ad.addAdEventListener(AdEventType.CLOSED, () => {
      fullScreenAdUntil = Date.now() + 60_000;
      setState('idle');
      setAd(null);
    });
    const offErr = ad.addAdEventListener(AdEventType.ERROR, (e) => {
      adLog(`rewarded failed ${String(e)}`);
      setError('earn.noAd');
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
    if (!adsReady) return setError('earn.noAd');
    setError(null);
    setResult(null);
    const next = RewardedAd.createForAdRequest(AD_UNITS.rewarded);
    setAd(next);
    setState('loading');
    next.load();
  };

  return { watch, state, result, error };
}

const APP_OPEN_GAP_MS = 4 * 60 * 60 * 1000; // at most one app-open ad every 4 hours
const BACKGROUND_MIN_MS = 60 * 1000; // only after a real return, not a quick switch
const OPENS_KEY = 'eco.ads.opens';

/**
 * Shows an app-open ad when a signed-in user comes back to ECO. Skips the
 * first ever open (Google's guidance) and respects the gap above.
 */
export function useAppOpenAds(enabled: boolean) {
  const lastShown = useRef(0);
  const wentBackground = useRef(0);

  useEffect(() => {
    if (!enabled || Platform.OS === 'web') return;
    let ad: AppOpenAd | null = null;
    let loaded = false;

    const load = () => {
      ad = AppOpenAd.createForAdRequest(AD_UNITS.appOpen);
      loaded = false;
      ad.addAdEventListener(AdEventType.LOADED, () => {
        adLog('app-open loaded');
        loaded = true;
      });
      ad.addAdEventListener(AdEventType.CLOSED, load);
      ad.addAdEventListener(AdEventType.ERROR, (e) => {
        adLog(`app-open failed ${String(e)}`);
        loaded = false;
      });
      ad.load();
    };

    AsyncStorage.getItem(OPENS_KEY)
      .then((v) => AsyncStorage.setItem(OPENS_KEY, String((Number(v) || 0) + 1)))
      .catch(() => undefined);
    // First request only once the consent step has finished.
    if (adsReady) load();
    else readyListeners.add(load);

    const sub = AppState.addEventListener('change', async (state) => {
      if (state === 'background') {
        wentBackground.current = Date.now();
        return;
      }
      if (state !== 'active' || !wentBackground.current) return;
      const away = Date.now() - wentBackground.current;
      wentBackground.current = 0;
      if (away < BACKGROUND_MIN_MS || Date.now() - lastShown.current < APP_OPEN_GAP_MS) return;
      if (!adsReady || Date.now() < fullScreenAdUntil) return;
      const opens = Number(await AsyncStorage.getItem(OPENS_KEY).catch(() => '0')) || 0;
      if (opens < 2 || !loaded || !ad) return;
      lastShown.current = Date.now();
      adLog('app-open shown');
      ad.show().catch(() => undefined);
    });
    return () => {
      readyListeners.delete(load);
      sub.remove();
    };
  }, [enabled]);
}
