/**
 * Universal Ad Service
 * Safe wrapper for Median.co JS Bridge AdMob integration
 * Gracefully handles missing bridge or initialization errors
 */

// Check for Median JS Bridge
declare global {
  interface Window {
    median?: {
      admob?: {
        showInterstitialIfReady: () => void;
        showInterstitialOnNextPageLoadIfReady: () => void;
        showRewardedAdIfReady: (options?: { callback?: (result: { success: boolean; reward?: { type: string; amount: number } }) => void }) => void;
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

  private constructor() {
    // Don't check availability in constructor - wait for explicit init
  }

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
      // Silently fail - ads are optional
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

  async showRewardedAd(): Promise<AdMobRewardItem | null> {
    try {
      const median = this.safeGetMedian();
      
      if (!median) {
        // Return mock reward for testing in web/dev
        console.log('AdMob: Returning mock reward for testing');
        return { type: 'coins', amount: 1 };
      }

      return new Promise((resolve) => {
        try {
          median.showRewardedAdIfReady({
            callback: (result) => {
              if (result?.success && result?.reward) {
                resolve({
                  type: result.reward.type,
                  amount: result.reward.amount
                });
              } else {
                resolve(null);
              }
            }
          });
        } catch (e) {
          console.log('AdMob: Rewarded ad failed', e);
          resolve(null);
        }
      });
    } catch (error) {
      console.log('AdMob: Rewarded ad error', error);
      return null;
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

// Lazy initialization - don't create instance until first use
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
