/**
 * Universal Ad Service
 * Uses Capacitor AdMob plugin for native rewarded ads
 * Falls back to Median.co JS Bridge for interstitial ads
 */

import { Capacitor } from '@capacitor/core';

// Capacitor AdMob types
interface AdMobPlugin {
  initialize: (options: { testingDevices?: string[]; initializeForTesting?: boolean }) => Promise<void>;
  showRewardVideoAd: (options: { adId: string }) => Promise<{ type: string; amount: number }>;
  prepareRewardVideoAd: (options: { adId: string }) => Promise<void>;
  showInterstitial: (options: { adId: string }) => Promise<void>;
  prepareInterstitial: (options: { adId: string }) => Promise<void>;
}

// Check for Median JS Bridge (fallback)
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

// AdMob Ad Unit IDs - Replace with your actual IDs
const AD_UNITS = {
  // Android Ad Units
  android: {
    rewarded: 'ca-app-pub-8107506714333680/XXXXXXXXXX', // Replace with your Rewarded Ad Unit ID
    interstitial: 'ca-app-pub-8107506714333680/2899015757',
    banner: 'ca-app-pub-8107506714333680/5489659690',
  },
  // iOS Ad Units (if you have them)
  ios: {
    rewarded: 'ca-app-pub-XXXXXXXXXXXXXXXX/YYYYYYYYYY',
    interstitial: 'ca-app-pub-XXXXXXXXXXXXXXXX/YYYYYYYYYY',
    banner: 'ca-app-pub-XXXXXXXXXXXXXXXX/YYYYYYYYYY',
  },
  // Test Ad Units (for development)
  test: {
    rewarded: 'ca-app-pub-3940256099942544/5224354917',
    interstitial: 'ca-app-pub-3940256099942544/1033173712',
    banner: 'ca-app-pub-3940256099942544/6300978111',
  }
};

class AdMobService {
  private static instance: AdMobService | null = null;
  private initialized = false;
  private admob: AdMobPlugin | null = null;
  private isNative = false;
  private rewardedAdReady = false;

  private constructor() {}

  public static getInstance(): AdMobService {
    if (!AdMobService.instance) {
      AdMobService.instance = new AdMobService();
    }
    return AdMobService.instance;
  }

  private getAdUnitId(type: 'rewarded' | 'interstitial' | 'banner'): string {
    const platform = Capacitor.getPlatform();
    
    // Use test ads in development
    if (import.meta.env.DEV) {
      return AD_UNITS.test[type];
    }
    
    if (platform === 'android') {
      return AD_UNITS.android[type];
    } else if (platform === 'ios') {
      return AD_UNITS.ios[type];
    }
    
    return AD_UNITS.test[type];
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
      // Check if running on native platform
      this.isNative = Capacitor.isNativePlatform();
      
      if (this.isNative) {
        // Dynamically import Capacitor AdMob
        const { AdMob } = await import('@capacitor-community/admob');
        this.admob = AdMob as unknown as AdMobPlugin;
        
        await this.admob.initialize({
          initializeForTesting: import.meta.env.DEV,
        });
        
        console.log('AdMob: Capacitor AdMob initialized');
        
        // Pre-load rewarded ad
        await this.prepareRewardedAd();
        
        this.initialized = true;
      } else {
        // Check for Median fallback
        const median = this.safeGetMedian();
        if (median) {
          console.log('AdMob: Median.co JS Bridge detected (fallback mode)');
          this.initialized = true;
        } else {
          console.log('AdMob: Running in web mode (no ads)');
        }
      }
    } catch (error) {
      console.log('AdMob: Initialization error', error);
    }
  }

  private async prepareRewardedAd(): Promise<void> {
    if (!this.admob) return;
    
    try {
      const adId = this.getAdUnitId('rewarded');
      await this.admob.prepareRewardVideoAd({ adId });
      this.rewardedAdReady = true;
      console.log('AdMob: Rewarded ad prepared');
    } catch (error) {
      console.log('AdMob: Failed to prepare rewarded ad', error);
      this.rewardedAdReady = false;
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
   * Shows a rewarded ad and returns the reward after completion
   * Uses Capacitor AdMob on native, falls back to Median interstitial on web
   */
  async showRewardedAd(): Promise<AdMobRewardItem | null> {
    try {
      // Native Capacitor AdMob - True rewarded ads
      if (this.isNative && this.admob) {
        const adId = this.getAdUnitId('rewarded');
        
        // Prepare ad if not ready
        if (!this.rewardedAdReady) {
          await this.prepareRewardedAd();
        }
        
        // Show the rewarded ad - this waits for completion
        const result = await this.admob.showRewardVideoAd({ adId });
        
        // Prepare next ad in background
        this.prepareRewardedAd();
        
        console.log('AdMob: Rewarded ad completed', result);
        return {
          type: result.type || 'coins',
          amount: result.amount || 1
        };
      }
      
      // Median fallback - Interstitial (can be skipped)
      const median = this.safeGetMedian();
      if (median) {
        median.showInterstitialIfReady();
        await new Promise(resolve => setTimeout(resolve, 500));
        console.log('AdMob: Interstitial shown via Median (fallback)');
        return { type: 'coins', amount: 1 };
      }
      
      // Web/dev mode - Mock reward
      console.log('AdMob: Returning mock reward for testing');
      return { type: 'coins', amount: 1 };
      
    } catch (error: any) {
      console.log('AdMob: Ad error', error);
      
      // User cancelled or ad failed - no reward
      if (error?.message?.includes('cancel') || error?.code === 'AD_NOT_READY') {
        return null;
      }
      
      // Return mock reward in development
      if (import.meta.env.DEV) {
        return { type: 'coins', amount: 1 };
      }
      
      return null;
    }
  }

  /**
   * Shows an interstitial ad (no reward verification)
   */
  async showInterstitialAd(): Promise<void> {
    try {
      if (this.isNative && this.admob) {
        const adId = this.getAdUnitId('interstitial');
        await this.admob.prepareInterstitial({ adId });
        await this.admob.showInterstitial({ adId });
        return;
      }
      
      const median = this.safeGetMedian();
      if (median) {
        median.showInterstitialIfReady();
      }
    } catch (error) {
      console.log('AdMob: Interstitial error', error);
    }
  }

  async isAvailable(): Promise<boolean> {
    return this.isNative || !!this.safeGetMedian();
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
