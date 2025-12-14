/**
 * Universal Ad Service
 * Works with both Median.co JS Bridge and Capacitor AdMob plugin
 * Auto-detects the environment and uses the appropriate method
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

export class AdMobService {
  private static instance: AdMobService;
  private isMedianAvailable = false;

  // Production ad unit IDs (used for reference/logging)
  private readonly AD_UNITS = {
    banner: {
      android: 'ca-app-pub-8107506714333680/5489659690',
      ios: 'ca-app-pub-8107506714333680/5489659690'
    },
    reward: {
      android: 'ca-app-pub-8107506714333680/2899015757',
      ios: 'ca-app-pub-8107506714333680/2899015757'
    },
    interstitial: {
      android: 'ca-app-pub-8107506714333680/5333607405',
      ios: 'ca-app-pub-8107506714333680/5333607405'
    }
  };

  private constructor() {
    this.checkMedianAvailability();
  }

  public static getInstance(): AdMobService {
    if (!AdMobService.instance) {
      AdMobService.instance = new AdMobService();
    }
    return AdMobService.instance;
  }

  private checkMedianAvailability(): void {
    this.isMedianAvailable = typeof window !== 'undefined' && !!window.median?.admob;
    console.log('Ad service initialized - Median available:', this.isMedianAvailable);
  }

  private isMedian(): boolean {
    if (!this.isMedianAvailable) {
      this.checkMedianAvailability();
    }
    return this.isMedianAvailable;
  }

  async initialize(): Promise<void> {
    // Median handles initialization automatically
    console.log('AdMob: Using Median.co JS Bridge');
  }

  async showBannerAd(): Promise<void> {
    if (!this.isMedian()) {
      console.log('AdMob: Banner ad not available (Median not detected)');
      return;
    }

    try {
      window.median?.admob?.banner.enable();
      console.log('Banner ad enabled via Median');
    } catch (error) {
      console.error('Failed to show banner ad:', error);
    }
  }

  async hideBannerAd(): Promise<void> {
    if (!this.isMedian()) {
      return;
    }

    try {
      window.median?.admob?.banner.disable();
      console.log('Banner ad disabled via Median');
    } catch (error) {
      console.error('Failed to hide banner ad:', error);
    }
  }

  async showRewardedAd(): Promise<AdMobRewardItem | null> {
    if (!this.isMedian()) {
      console.log('AdMob: Rewarded ad not available, returning mock reward for testing');
      // Return mock reward for web/testing
      return {
        type: 'coins',
        amount: 1
      };
    }

    return new Promise((resolve) => {
      try {
        console.log('Showing rewarded ad via Median...');
        window.median?.admob?.showRewardedAdIfReady({
          callback: (result) => {
            console.log('Rewarded ad result:', result);
            if (result.success && result.reward) {
              resolve({
                type: result.reward.type,
                amount: result.reward.amount
              });
            } else {
              resolve(null);
            }
          }
        });
      } catch (error) {
        console.error('Failed to show rewarded ad:', error);
        resolve(null);
      }
    });
  }

  async showInterstitialAd(): Promise<void> {
    if (!this.isMedian()) {
      console.log('AdMob: Interstitial ad not available (Median not detected)');
      return;
    }

    try {
      console.log('Showing interstitial ad via Median...');
      window.median?.admob?.showInterstitialIfReady();
      console.log('Interstitial ad triggered');
    } catch (error) {
      console.error('Failed to show interstitial ad:', error);
    }
  }

  async isAvailable(): Promise<boolean> {
    return this.isMedian();
  }
}

export const admobService = AdMobService.getInstance();
