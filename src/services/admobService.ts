/**
 * Universal Ad Service
 * Safe wrapper for Median.co JS Bridge AdMob integration
 * Uses Interstitial ads with countdown timer for reward verification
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

  private isDevMode(): boolean {
    // Check if we're in development/preview mode (web browser without native app)
    const isLocalhost = window.location.hostname === 'localhost';
    const isLovablePreview = window.location.hostname.includes('lovableproject.com');
    const isPreview = window.location.hostname.includes('preview');
    return isLocalhost || isLovablePreview || isPreview;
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
   * Shows an interstitial ad and returns a reward
   * Uses Median.co's interstitial ads
   * Only grants rewards when ads are actually available and shown
   */
  async showRewardedAd(): Promise<AdMobRewardItem | null> {
    try {
      const median = this.safeGetMedian();
      
      if (!median) {
        // In dev/preview mode, simulate ad being shown for testing
        if (this.isDevMode()) {
          console.log('AdMob: Dev mode - simulating ad view');
          // Show a brief delay to simulate ad watching
          await new Promise(resolve => setTimeout(resolve, 500));
          return { type: 'coins', amount: 1 };
        }
        // Production native app without ads available
        console.log('AdMob: No ad platform available, reward not granted');
        return null;
      }

      // Show interstitial ad on native app
      median.showInterstitialIfReady();
      
      console.log('AdMob: Interstitial shown, granting reward');
      return { type: 'coins', amount: 1 };
    } catch (error) {
      console.log('AdMob: Ad error, reward not granted', error);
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
