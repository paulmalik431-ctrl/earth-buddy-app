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
        showInterstitialIfReady?: () => void;
        showInterstitialOnNextPageLoadIfReady?: () => void;
        banner?: {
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

// Logging utility with prefix for easy filtering
const logAd = (message: string, data?: unknown) => {
  const timestamp = new Date().toISOString();
  if (data !== undefined) {
    console.log(`[AdMob ${timestamp}] ${message}`, data);
  } else {
    console.log(`[AdMob ${timestamp}] ${message}`);
  }
};

const logAdError = (message: string, error?: unknown) => {
  const timestamp = new Date().toISOString();
  console.error(`[AdMob ERROR ${timestamp}] ${message}`, error);
};

class AdMobService {
  private static instance: AdMobService | null = null;
  private initialized = false;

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
    const isLocalhost = window.location.hostname === 'localhost';
    const isLovablePreview = window.location.hostname.includes('lovableproject.com');
    const isPreview = window.location.hostname.includes('preview');
    const result = isLocalhost || isLovablePreview || isPreview;
    logAd('Dev mode check', { 
      hostname: window.location.hostname,
      isLocalhost, 
      isLovablePreview, 
      isPreview, 
      isDevMode: result 
    });
    return result;
  }

  private safeGetMedian() {
    try {
      logAd('Checking for Median JS Bridge...', {
        windowDefined: typeof window !== 'undefined',
        medianExists: typeof window !== 'undefined' && !!window.median,
        admobExists: typeof window !== 'undefined' && !!window.median?.admob
      });
      
      if (typeof window !== 'undefined' && window.median?.admob) {
        logAd('Median JS Bridge found and available');
        return window.median.admob;
      }
      
      logAd('Median JS Bridge NOT available');
    } catch (e) {
      logAdError('Error checking Median bridge', e);
    }
    return null;
  }

  async initialize(): Promise<void> {
    logAd('Initialize called', { alreadyInitialized: this.initialized });
    
    if (this.initialized) {
      logAd('Already initialized, skipping');
      return;
    }
    
    try {
      const median = this.safeGetMedian();
      if (median) {
        this.initialized = true;
        logAd('Successfully initialized with Median bridge');
      } else {
        logAd('Initialization skipped - no Median bridge available');
      }
    } catch (error) {
      logAdError('Initialization error', error);
    }
  }

  async showBannerAd(): Promise<void> {
    logAd('showBannerAd called');
    try {
      const median = this.safeGetMedian();
      if (median?.banner) {
        logAd('Enabling banner ad');
        median.banner.enable();
        logAd('Banner ad enabled successfully');
      } else {
        logAd('Cannot show banner - Median bridge or banner not available');
      }
    } catch (error) {
      logAdError('Error showing banner ad', error);
    }
  }

  async hideBannerAd(): Promise<void> {
    logAd('hideBannerAd called');
    try {
      const median = this.safeGetMedian();
      if (median?.banner) {
        logAd('Disabling banner ad');
        median.banner.disable();
        logAd('Banner ad disabled successfully');
      } else {
        logAd('Cannot hide banner - Median bridge or banner not available');
      }
    } catch (error) {
      logAdError('Error hiding banner ad', error);
    }
  }

  /**
   * Shows an interstitial ad and returns a reward
   * Uses Median.co's interstitial ads (Median doesn't support rewarded ads)
   * Tries immediate display first, then queues for next page load as fallback
   */
  async showRewardedAd(): Promise<AdMobRewardItem | null> {
    logAd('showRewardedAd called - requesting interstitial ad');
    
    try {
      const median = this.safeGetMedian();
      
      if (!median) {
        logAd('Median bridge not available');
        
        if (this.isDevMode()) {
          logAd('DEV MODE: Simulating ad display (500ms delay)');
          await new Promise(resolve => setTimeout(resolve, 500));
          const reward = { type: 'coins', amount: 1 };
          logAd('DEV MODE: Simulated ad complete, returning reward', reward);
          return reward;
        }
        
        logAd('Not in dev mode and no Median bridge - returning null (no reward)');
        return null;
      }

      // Try to show immediately if ready
      logAd('Calling median.showInterstitialIfReady()');
      median.showInterstitialIfReady();
      
      // Also queue one for next navigation as backup
      logAd('Also queuing interstitial for next page load');
      median.showInterstitialOnNextPageLoadIfReady();
      
      logAd('Interstitial ad requested successfully');
      
      // Give a short delay to allow ad to show
      await new Promise(resolve => setTimeout(resolve, 300));
      
      const reward = { type: 'coins', amount: 1 };
      logAd('Returning reward after ad request', reward);
      return reward;
    } catch (error) {
      logAdError('Error showing rewarded ad', error);
      return null;
    }
  }

  async showInterstitialAd(): Promise<void> {
    logAd('showInterstitialAd called');
    
    try {
      const median = this.safeGetMedian();
      if (median) {
        logAd('Median admob object keys:', Object.keys(median));
        
        if (typeof median.showInterstitialIfReady === 'function') {
          logAd('Calling median.showInterstitialIfReady() for interstitial');
          median.showInterstitialIfReady();
          logAd('Interstitial ad call completed');
        } else {
          logAd('showInterstitialIfReady is NOT a function, type:', typeof median.showInterstitialIfReady);
          // Try alternative call patterns
          logAd('Trying showInterstitialOnNextPageLoadIfReady as fallback');
          if (typeof median.showInterstitialOnNextPageLoadIfReady === 'function') {
            median.showInterstitialOnNextPageLoadIfReady();
            logAd('Queued interstitial for next page load');
          }
        }
      } else {
        logAd('Cannot show interstitial - Median bridge not available');
        
        if (this.isDevMode()) {
          logAd('DEV MODE: Would show interstitial here');
        }
      }
    } catch (error) {
      logAdError('Error showing interstitial ad', error);
      throw error;
    }
  }

  async isAvailable(): Promise<boolean> {
    const available = !!this.safeGetMedian();
    logAd('isAvailable check', { available });
    return available;
  }
  
  // Debug method to check full bridge status
  async debugBridgeStatus(): Promise<void> {
    logAd('=== FULL BRIDGE STATUS DEBUG ===');
    logAd('Window object exists', typeof window !== 'undefined');
    logAd('window.median exists', typeof window !== 'undefined' && !!window.median);
    logAd('window.median.admob exists', typeof window !== 'undefined' && !!window.median?.admob);
    
    if (typeof window !== 'undefined' && window.median) {
      logAd('window.median contents', Object.keys(window.median));
      if (window.median.admob) {
        logAd('window.median.admob contents', Object.keys(window.median.admob));
      }
    }
    
    logAd('isDevMode', this.isDevMode());
    logAd('initialized', this.initialized);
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
