/**
 * Universal Ad Service
 * Uses @capacitor-community/admob for native Capacitor builds
 * Falls back to simulator for browser/dev environments
 */

import {
  AdMob,
  BannerAdOptions,
  BannerAdSize,
  BannerAdPosition,
  BannerAdPluginEvents,
  AdOptions,
  InterstitialAdPluginEvents,
  RewardAdOptions,
  RewardAdPluginEvents,
  AdMobRewardItem as CapacitorAdMobRewardItem,
} from '@capacitor-community/admob';

// Ad Unit IDs from README.android.txt
const AD_UNIT_IDS = {
  banner: 'ca-app-pub-8107506714333680/5489659690',
  interstitial: 'ca-app-pub-8107506714333680/5333607405',
  rewarded: 'ca-app-pub-8107506714333680/2899015757',
};

export interface AdMobRewardItem {
  type: string;
  amount: number;
}

// Logging utility - only logs in development
const isDev = typeof window !== 'undefined' && 
  (window.location.hostname === 'localhost' || 
   window.location.hostname === '127.0.0.1' || 
   window.location.hostname.includes('lovableproject.com'));

const logAd = (message: string, data?: unknown) => {
  if (!isDev) return;
  const timestamp = new Date().toISOString();
  if (data !== undefined) {
    console.log(`[AdMob ${timestamp}] ${message}`, data);
  } else {
    console.log(`[AdMob ${timestamp}] ${message}`);
  }
};

const logAdError = (message: string, error?: unknown) => {
  if (!isDev) return;
  const timestamp = new Date().toISOString();
  console.error(`[AdMob ERROR ${timestamp}] ${message}`, error);
};

// ============= ENV HELPERS =============
const isMobileDevice = () => {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
};

const isCapacitorNative = () => {
  if (typeof window === 'undefined') return false;
  // Check if running in Capacitor native context
  return !!(window as any).Capacitor?.isNativePlatform?.();
};

// ============= SIMULATOR FOR DEV =============
const createSimulatedInterstitial = (): Promise<void> => {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.id = 'admob-sim-interstitial';
    overlay.style.cssText = `
      position: fixed;
      inset: 0;
      background: rgba(0,0,0,0.95);
      z-index: 99999;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      font-family: system-ui, -apple-system, sans-serif;
      animation: fadeIn 0.2s ease-out;
    `;
    
    overlay.innerHTML = `
      <style>
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes pulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.05); } }
      </style>
      <div style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); padding: 32px; border-radius: 16px; text-align: center; max-width: 320px; box-shadow: 0 25px 50px rgba(0,0,0,0.5);">
        <div style="width: 64px; height: 64px; background: linear-gradient(135deg, #4ade80, #22c55e); border-radius: 12px; margin: 0 auto 16px; display: flex; align-items: center; justify-content: center; animation: pulse 2s infinite;">
          <span style="font-size: 32px;">🎬</span>
        </div>
        <div style="color: #fff; font-size: 18px; font-weight: 600; margin-bottom: 8px;">Simulated Ad</div>
        <div style="color: #94a3b8; font-size: 14px; margin-bottom: 20px;">Development Mode</div>
        <div id="sim-countdown" style="color: #4ade80; font-size: 24px; font-weight: bold;">3</div>
        <div style="color: #64748b; font-size: 12px; margin-top: 8px;">Ad will close automatically</div>
      </div>
    `;
    
    document.body.appendChild(overlay);
    
    let countdown = 3;
    const countdownEl = overlay.querySelector('#sim-countdown');
    
    const interval = setInterval(() => {
      countdown--;
      if (countdownEl) countdownEl.textContent = countdown.toString();
      
      if (countdown <= 0) {
        clearInterval(interval);
        overlay.style.opacity = '0';
        overlay.style.transition = 'opacity 0.2s';
        setTimeout(() => {
          overlay.remove();
          resolve();
        }, 200);
      }
    }, 1000);
  });
};

const createSimulatedBanner = () => {
  const existing = document.getElementById('admob-sim-banner');
  if (existing) existing.remove();
  
  const banner = document.createElement('div');
  banner.id = 'admob-sim-banner';
  banner.style.cssText = `
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    height: 50px;
    background: linear-gradient(90deg, #1e293b 0%, #334155 50%, #1e293b 100%);
    z-index: 99998;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    font-family: system-ui, -apple-system, sans-serif;
    border-top: 1px solid #475569;
    animation: slideUp 0.3s ease-out;
  `;
  
  banner.innerHTML = `
    <style>@keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }</style>
    <span style="font-size: 16px;">📢</span>
    <span style="color: #94a3b8; font-size: 12px;">Simulated Banner Ad</span>
    <span style="color: #4ade80; font-size: 10px; background: #166534; padding: 2px 6px; border-radius: 4px;">DEV</span>
  `;
  
  document.body.appendChild(banner);
  logAd('SIMULATOR: Banner ad shown');
};

const removeSimulatedBanner = () => {
  const banner = document.getElementById('admob-sim-banner');
  if (banner) {
    banner.style.opacity = '0';
    banner.style.transition = 'opacity 0.2s';
    setTimeout(() => banner.remove(), 200);
    logAd('SIMULATOR: Banner ad hidden');
  }
};

class AdMobService {
  private static instance: AdMobService | null = null;
  private initialized = false;
  private interstitialReady = false;
  private rewardedReady = false;

  private constructor() {
    logAd('AdMobService instance created');
  }

  public static getInstance(): AdMobService {
    if (!AdMobService.instance) {
      logAd('Creating new AdMobService singleton instance');
      AdMobService.instance = new AdMobService();
    }
    return AdMobService.instance;
  }

  private isDevMode(): boolean {
    const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
    const isLocalhost = hostname === 'localhost' || hostname === '127.0.0.1';
    const isLovablePreview = hostname.includes('lovableproject.com');
    const isPreview = hostname.includes('preview');
    
    // Only use simulator in non-native dev environments
    const isNative = isCapacitorNative();
    const result = !isNative && (isLocalhost || isLovablePreview || isPreview);

    logAd('Dev mode check', { hostname, isNative, isDevMode: result });
    return result;
  }

  async initialize(): Promise<void> {
    logAd('Initialize called', { alreadyInitialized: this.initialized });
    
    if (this.initialized) {
      logAd('Already initialized, skipping');
      return;
    }
    
    try {
      if (isCapacitorNative()) {
        logAd('Initializing native AdMob...');
        
        // Initialize AdMob
        await AdMob.initialize({
          initializeForTesting: false,
        });
        
        // Set up event listeners
        this.setupEventListeners();
        
        // Pre-load ads
        await this.prepareInterstitial();
        await this.prepareRewarded();
        
        this.initialized = true;
        logAd('Native AdMob initialized successfully');
      } else {
        logAd('Not in native context, using simulator for dev');
        this.initialized = true;
      }
    } catch (error) {
      logAdError('Initialization error', error);
    }
  }

  private setupEventListeners(): void {
    // Interstitial events
    AdMob.addListener(InterstitialAdPluginEvents.Loaded, () => {
      logAd('Interstitial ad loaded');
      this.interstitialReady = true;
    });
    
    AdMob.addListener(InterstitialAdPluginEvents.FailedToLoad, (error) => {
      logAdError('Interstitial failed to load', error);
      this.interstitialReady = false;
    });
    
    AdMob.addListener(InterstitialAdPluginEvents.Dismissed, () => {
      logAd('Interstitial dismissed, preparing next one');
      this.interstitialReady = false;
      this.prepareInterstitial();
    });

    // Rewarded events
    AdMob.addListener(RewardAdPluginEvents.Loaded, () => {
      logAd('Rewarded ad loaded');
      this.rewardedReady = true;
    });
    
    AdMob.addListener(RewardAdPluginEvents.FailedToLoad, (error) => {
      logAdError('Rewarded ad failed to load', error);
      this.rewardedReady = false;
    });
    
    AdMob.addListener(RewardAdPluginEvents.Dismissed, () => {
      logAd('Rewarded ad dismissed, preparing next one');
      this.rewardedReady = false;
      this.prepareRewarded();
    });

    // Banner events
    AdMob.addListener(BannerAdPluginEvents.Loaded, () => {
      logAd('Banner ad loaded');
    });
    
    AdMob.addListener(BannerAdPluginEvents.FailedToLoad, (error) => {
      logAdError('Banner failed to load', error);
    });
  }

  private async prepareInterstitial(): Promise<void> {
    if (!isCapacitorNative()) return;
    
    try {
      const options: AdOptions = {
        adId: AD_UNIT_IDS.interstitial,
      };
      await AdMob.prepareInterstitial(options);
      logAd('Interstitial prepared');
    } catch (error) {
      logAdError('Error preparing interstitial', error);
    }
  }

  private async prepareRewarded(): Promise<void> {
    if (!isCapacitorNative()) return;
    
    try {
      const options: RewardAdOptions = {
        adId: AD_UNIT_IDS.rewarded,
      };
      await AdMob.prepareRewardVideoAd(options);
      logAd('Rewarded ad prepared');
    } catch (error) {
      logAdError('Error preparing rewarded ad', error);
    }
  }

  async showBannerAd(): Promise<void> {
    logAd('showBannerAd called');
    
    try {
      if (this.isDevMode()) {
        createSimulatedBanner();
        return;
      }
      
      if (isCapacitorNative()) {
        const options: BannerAdOptions = {
          adId: AD_UNIT_IDS.banner,
          adSize: BannerAdSize.ADAPTIVE_BANNER,
          position: BannerAdPosition.BOTTOM_CENTER,
          margin: 0,
        };
        await AdMob.showBanner(options);
        logAd('Banner ad shown');
      }
    } catch (error) {
      logAdError('Error showing banner ad', error);
    }
  }

  async hideBannerAd(): Promise<void> {
    logAd('hideBannerAd called');
    
    try {
      if (this.isDevMode()) {
        removeSimulatedBanner();
        return;
      }
      
      if (isCapacitorNative()) {
        await AdMob.hideBanner();
        logAd('Banner ad hidden');
      }
    } catch (error) {
      logAdError('Error hiding banner ad', error);
    }
  }

  async showRewardedAd(): Promise<AdMobRewardItem | null> {
    logAd('showRewardedAd called');

    try {
      if (this.isDevMode()) {
        logAd('DEV MODE: Simulating rewarded ad');
        await createSimulatedInterstitial();
        return { type: 'coins', amount: 1 };
      }
      
      if (isCapacitorNative()) {
        if (!this.rewardedReady) {
          logAd('Rewarded ad not ready, preparing...');
          await this.prepareRewarded();
          // Wait a bit for the ad to load
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
        
        const rewardItem = await AdMob.showRewardVideoAd();
        logAd('Rewarded ad completed', rewardItem);
        return {
          type: rewardItem?.type || 'coins',
          amount: rewardItem?.amount || 1,
        };
      }
      
      logAd('Not in native context and not dev mode');
      return null;
    } catch (error) {
      logAdError('Error showing rewarded ad', error);
      return null;
    }
  }

  async showInterstitialAd(): Promise<void> {
    logAd('showInterstitialAd called');

    try {
      if (this.isDevMode()) {
        logAd('DEV MODE: Simulating interstitial');
        await createSimulatedInterstitial();
        return;
      }
      
      if (isCapacitorNative()) {
        if (!this.interstitialReady) {
          logAd('Interstitial not ready, preparing...');
          await this.prepareInterstitial();
          // Wait a bit for the ad to load
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
        
        await AdMob.showInterstitial();
        logAd('Interstitial shown');
      }
    } catch (error) {
      logAdError('Error showing interstitial ad', error);
    }
  }

  async isAvailable(): Promise<boolean> {
    const native = isCapacitorNative();
    const dev = this.isDevMode();
    logAd('isAvailable check', { native, dev, initialized: this.initialized });
    return native || dev;
  }
  
  async debugBridgeStatus(): Promise<void> {
    logAd('=== FULL ADMOB STATUS DEBUG ===');
    logAd('isCapacitorNative', isCapacitorNative());
    logAd('isDevMode', this.isDevMode());
    logAd('initialized', this.initialized);
    logAd('interstitialReady', this.interstitialReady);
    logAd('rewardedReady', this.rewardedReady);
    logAd('=== END DEBUG ===');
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
  },
  debugBridgeStatus: () => {
    if (!_instance) _instance = AdMobService.getInstance();
    return _instance.debugBridgeStatus();
  }
};
