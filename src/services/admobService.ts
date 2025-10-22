import { AdMob, BannerAdOptions, BannerAdSize, BannerAdPosition, RewardAdOptions, AdMobRewardItem } from '@capacitor-community/admob';
import { Capacitor } from '@capacitor/core';

export class AdMobService {
  private static instance: AdMobService;
  private isInitialized = false;

  // Production ad unit IDs
  private readonly AD_UNITS = {
    banner: {
      android: 'ca-app-pub-8107506714333680/2899015757',
      ios: 'ca-app-pub-8107506714333680/2899015757'
    },
    reward: {
      android: 'ca-app-pub-8107506714333680/2899015757', // Rewarded for mining
      ios: 'ca-app-pub-8107506714333680/2899015757'
    },
    interstitial: {
      android: 'ca-app-pub-8107506714333680/5333607405', // Interstitial for support
      ios: 'ca-app-pub-8107506714333680/5333607405'
    }
  };

  public static getInstance(): AdMobService {
    if (!AdMobService.instance) {
      AdMobService.instance = new AdMobService();
    }
    return AdMobService.instance;
  }

  async initialize(): Promise<void> {
    if (!Capacitor.isNativePlatform()) {
      console.log('AdMob: Running on web, skipping initialization');
      return;
    }

    if (this.isInitialized) {
      return;
    }

    try {
      await AdMob.initialize({
        testingDevices: [],
        initializeForTesting: false,
      });
      this.isInitialized = true;
      console.log('AdMob initialized successfully');
    } catch (error) {
      console.error('Failed to initialize AdMob:', error);
      throw error;
    }
  }

  async showBannerAd(): Promise<void> {
    if (!Capacitor.isNativePlatform()) {
      console.log('AdMob: Banner ad not available on web');
      return;
    }

    await this.initialize();

    const options: BannerAdOptions = {
      adId: this.getAdUnitId('banner'),
      adSize: BannerAdSize.BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 0,
    };

    try {
      await AdMob.showBanner(options);
      console.log('Banner ad shown successfully');
    } catch (error) {
      console.error('Failed to show banner ad:', error);
      throw error;
    }
  }

  async hideBannerAd(): Promise<void> {
    if (!Capacitor.isNativePlatform()) {
      return;
    }

    try {
      await AdMob.hideBanner();
      console.log('Banner ad hidden successfully');
    } catch (error) {
      console.error('Failed to hide banner ad:', error);
    }
  }

  async showRewardedAd(): Promise<AdMobRewardItem | null> {
    if (!Capacitor.isNativePlatform()) {
      console.log('AdMob: Rewarded ad not available on web, showing mock reward');
      // Return mock reward for web testing
      return {
        type: 'coins',
        amount: 1
      };
    }

    await this.initialize();

    const options: RewardAdOptions = {
      adId: this.getAdUnitId('reward'),
    };

    try {
      console.log('Preparing rewarded ad...');
      await AdMob.prepareRewardVideoAd(options);
      
      console.log('Showing rewarded ad...');
      const result = await AdMob.showRewardVideoAd();
      
      console.log('Rewarded ad completed:', result);
      return result;
    } catch (error) {
      console.error('Failed to show rewarded ad:', error);
      throw error;
    }
  }

  async showInterstitialAd(): Promise<void> {
    if (!Capacitor.isNativePlatform()) {
      console.log('AdMob: Interstitial ad not available on web');
      return;
    }

    await this.initialize();

    const options = {
      adId: this.getAdUnitId('interstitial'),
    };

    try {
      console.log('Preparing interstitial ad...');
      await AdMob.prepareInterstitial(options);
      
      console.log('Showing interstitial ad...');
      await AdMob.showInterstitial();
      
      console.log('Interstitial ad completed successfully');
    } catch (error) {
      console.error('Failed to show interstitial ad:', error);
      throw error;
    }
  }

  private getAdUnitId(type: 'banner' | 'reward' | 'interstitial'): string {
    const platform = Capacitor.getPlatform();
    return this.AD_UNITS[type][platform as 'android' | 'ios'] || this.AD_UNITS[type].android;
  }

  async isAvailable(): Promise<boolean> {
    return Capacitor.isNativePlatform() && this.isInitialized;
  }
}

export const admobService = AdMobService.getInstance();