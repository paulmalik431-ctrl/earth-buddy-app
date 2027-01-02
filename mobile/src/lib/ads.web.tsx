// Web preview build: no ads SDK. Same exports as ads.tsx, all inert.
export const AD_UNITS = { banner: '', interstitial: '', appOpen: '', rewarded: '' };
export function markAdsReady() {}
export function Banner() {
  return null;
}
export function showInterstitialAtBreak() {}
export function useRewardedAd(_onEarned: () => Promise<string | void>) {
  return { watch: () => undefined, state: 'idle' as 'idle' | 'loading' | 'showing', done: false, error: null as string | null, available: false };
}
export function startAds() {}
export async function adPrivacyRequired() {
  return false;
}
export const showAdPrivacyOptions = async () => undefined;
export function useAppOpenAds(_enabled: boolean) {}
