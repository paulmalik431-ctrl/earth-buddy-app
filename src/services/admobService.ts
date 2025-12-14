/**
 * Universal Ad Service
 * Safe wrapper for Median.co JS Bridge AdMob integration
 * Uses Interstitial ads (Median only supports Banner + Interstitial, not Rewarded)
 */

// Check for Median JS Bridge
declare global {
  interface Window {
    median?: {
      admob?: {
        showInterstitialIfReady: () => void;
        showInterstitialOnNextPageLoadIfReady: () => void;
        banner: {
          enable: () => void;
          disable: () => void;
        };
      };
    };
  }
}

export interface AdMobRewardItem {
  type: string;
  amount: number;
}

class AdMobService {
  private static instance: AdMobService | null = null;
  private initialized = false;

  private constructor() {}

  public static getInstance(): AdMobService {
    if (!AdMobService.instance) {
      AdMobService.instance = new AdMobService();
    }
    return AdMobService.instance;
  }

  private safeGetMedian() {
    try {
      if (typeof window !== 'undefined' && window.median?.admob) {
        return window.median.admob;
      }
    } catch (e) {
      console.log('AdMob: Median bridge not available');
    }
    return null;
  }

  async initialize(): Promise<void> {
    if (this.initialized) return;
    
    try {
      const median = this.safeGetMedian();
      if (median) {
        console.log('AdMob: Median.co JS Bridge detected');
        this.initialized = true;
      } else {
        console.log('AdMob: Running in web mode (no ads)');
      }
    } catch (error) {
      console.log('AdMob: Initialization skipped', error);
    }
  }

  async showBannerAd(): Promise<void> {
    try {
      const median = this.safeGetMedian();
      if (median?.banner) {
        median.banner.enable();
        console.log('Banner ad enabled');
      }
    } catch (error) {
      // Silently fail
    }
  }

  async hideBannerAd(): Promise<void> {
    try {
      const median = this.safeGetMedian();
      if (median?.banner) {
        median.banner.disable();
      }
    } catch (error) {
      // Silently fail
    }
  }

  /**
   * Shows an interstitial ad and returns a mock reward
   * Median.co doesn't support rewarded ads, so we use interstitial instead
   * The reward is granted after the interstitial is shown
   */
  async showRewardedAd(): Promise<AdMobRewardItem | null> {
    try {
      const median = this.safeGetMedian();
      
      if (!median) {
        // Return mock reward for testing in web/dev
        console.log('AdMob: Returning mock reward for testing');
        return { type: 'coins', amount: 1 };
      }

      // Show interstitial ad (Median doesn't support rewarded ads)
      median.showInterstitialIfReady();
      
      // Since interstitials don't have a callback, we assume success
      // and return the reward after a brief delay
      await new Promise(resolve => setTimeout(resolve, 500));
      
      console.log('AdMob: Interstitial shown, granting reward');
      return { type: 'coins', amount: 1 };
    } catch (error) {
      console.log('AdMob: Ad error', error);
      // Still return reward on error in development
      return { type: 'coins', amount: 1 };
    }
  }

  async showInterstitialAd(): Promise<void> {
    try {
      const median = this.safeGetMedian();
      if (median) {
        median.showInterstitialIfReady();
      }
    } catch (error) {
      // Silently fail
    }
  }

  async isAvailable(): Promise<boolean> {
    return !!this.safeGetMedian();
  }
}

// Lazy initialization
let _instance: AdMobService | null = null;

export const admobService = {
  initialize: () => {
    if (!_instance) _instance = AdMobService.getInstance();
    return _instance.initialize();
  },
  showBannerAd: () => {
    if (!_instance) _instance = AdMobService.getInstance();
    return _instance.showBannerAd();
  },
  hideBannerAd: () => {
    if (!_instance) _instance = AdMobService.getInstance();
    return _instance.hideBannerAd();
  },
  showRewardedAd: () => {
    if (!_instance) _instance = AdMobService.getInstance();
    return _instance.showRewardedAd();
  },
  showInterstitialAd: () => {
    if (!_instance) _instance = AdMobService.getInstance();
    return _instance.showInterstitialAd();
  },
  isAvailable: () => {
    if (!_instance) _instance = AdMobService.getInstance();
    return _instance.isAvailable();
  }
};
