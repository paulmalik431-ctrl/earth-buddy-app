/**
 * Universal Ad Service
 * Uses Median.co JS Bridge for GoNative wrapper apps
 * Includes simulator for browser/dev environments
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
    gonative?: {
      admob?: {
        showInterstitialIfReady?: () => void;
        showInterstitialOnNextPageLoadIfReady?: () => void;
        banner?: {
          enable: () => void;
          disable: () => void;
        };
      };
    };
    __medianSimulatorInitialized?: boolean;
  }
}

export interface AdMobRewardItem {
  type: string;
  amount: number;
}

// Always log in production for debugging ad issues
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

// ============= ENV HELPERS =============
const isMobileDevice = () => {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
};

const isMedianOrGoNative = () => {
  if (typeof window === 'undefined') return false;
  // Check both median and gonative objects
  return !!(window.median?.admob || window.gonative?.admob);
};

const getAdmobBridge = () => {
  if (typeof window === 'undefined') return null;
  // Try median first, then gonative
  return window.median?.admob || window.gonative?.admob || null;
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
    `;
    
    overlay.innerHTML = `
      <div style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); padding: 32px; border-radius: 16px; text-align: center; max-width: 320px;">
        <div style="width: 64px; height: 64px; background: linear-gradient(135deg, #4ade80, #22c55e); border-radius: 12px; margin: 0 auto 16px; display: flex; align-items: center; justify-content: center;">
          <span style="font-size: 32px;">🎬</span>
        </div>
        <div style="color: #fff; font-size: 18px; font-weight: 600; margin-bottom: 8px;">Simulated Ad</div>
        <div style="color: #94a3b8; font-size: 14px; margin-bottom: 20px;">Dev Mode</div>
        <div id="sim-countdown" style="color: #4ade80; font-size: 24px; font-weight: bold;">3</div>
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
        overlay.remove();
        resolve();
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
    background: #1e293b;
    z-index: 99998;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    font-family: system-ui;
    border-top: 1px solid #475569;
  `;
  
  banner.innerHTML = `
    <span style="font-size: 16px;">📢</span>
    <span style="color: #94a3b8; font-size: 12px;">Simulated Banner</span>
    <span style="color: #4ade80; font-size: 10px; background: #166534; padding: 2px 6px; border-radius: 4px;">DEV</span>
  `;
  
  document.body.appendChild(banner);
};

const removeSimulatedBanner = () => {
  const banner = document.getElementById('admob-sim-banner');
  if (banner) banner.remove();
};

class AdMobService {
  private static instance: AdMobService | null = null;
  private initialized = false;

  private constructor() {
    logAd('AdMobService instance created');
  }

  public static getInstance(): AdMobService {
    if (!AdMobService.instance) {
      AdMobService.instance = new AdMobService();
    }
    return AdMobService.instance;
  }

  private isDevMode(): boolean {
    if (typeof window === 'undefined') return false;
    const hostname = window.location.hostname;
    return hostname === 'localhost' || 
           hostname === '127.0.0.1' || 
           hostname.includes('lovableproject.com');
  }

  async initialize(): Promise<void> {
    if (this.initialized) return;
    
    logAd('Initializing AdMob service...', {
      userAgent: navigator.userAgent,
      hostname: window.location.hostname,
      isMedian: isMedianOrGoNative(),
      isMobile: isMobileDevice(),
      isDevMode: this.isDevMode(),
    });
    
    // Wait for bridge to be available (up to 10 seconds on mobile)
    if (isMobileDevice() && !this.isDevMode()) {
      await this.waitForBridge(10000);
    }
    
    this.initialized = true;
    logAd('AdMob service initialized', { bridgeAvailable: isMedianOrGoNative() });
  }

  private async waitForBridge(timeoutMs: number): Promise<void> {
    const start = Date.now();
    
    while (Date.now() - start < timeoutMs) {
      if (isMedianOrGoNative()) {
        logAd('Median/GoNative bridge detected');
        return;
      }
      await new Promise(r => setTimeout(r, 200));
    }
    
    logAd('Bridge wait timeout - bridge not found');
  }

  async showBannerAd(): Promise<void> {
    logAd('showBannerAd called');
    
    if (this.isDevMode() && !isMedianOrGoNative()) {
      createSimulatedBanner();
      return;
    }
    
    const bridge = getAdmobBridge();
    if (bridge?.banner?.enable) {
      logAd('Calling bridge.banner.enable()');
      bridge.banner.enable();
    } else {
      logAd('Banner not available', { bridge: !!bridge, banner: !!bridge?.banner });
    }
  }

  async hideBannerAd(): Promise<void> {
    logAd('hideBannerAd called');
    
    if (this.isDevMode() && !isMedianOrGoNative()) {
      removeSimulatedBanner();
      return;
    }
    
    const bridge = getAdmobBridge();
    if (bridge?.banner?.disable) {
      bridge.banner.disable();
    }
  }

  async showRewardedAd(): Promise<AdMobRewardItem | null> {
    logAd('showRewardedAd called');

    // Dev mode simulation
    if (this.isDevMode() && !isMedianOrGoNative()) {
      logAd('DEV MODE: Simulating rewarded ad');
      await createSimulatedInterstitial();
      return { type: 'coins', amount: 1 };
    }

    const bridge = getAdmobBridge();
    logAd('Bridge status for rewarded ad', {
      bridgeExists: !!bridge,
      showInterstitialIfReady: typeof bridge?.showInterstitialIfReady,
    });

    if (!bridge) {
      logAdError('No Median/GoNative bridge available');
      return null;
    }

    // Median uses interstitials (no rewarded video API)
    if (typeof bridge.showInterstitialIfReady === 'function') {
      logAd('Calling showInterstitialIfReady');
      bridge.showInterstitialIfReady();
      
      // Give time for ad to display
      await new Promise(r => setTimeout(r, 500));
      
      return { type: 'coins', amount: 1 };
    }

    logAdError('showInterstitialIfReady not available');
    return null;
  }

  async showInterstitialAd(): Promise<void> {
    logAd('showInterstitialAd called');

    if (this.isDevMode() && !isMedianOrGoNative()) {
      await createSimulatedInterstitial();
      return;
    }

    const bridge = getAdmobBridge();
    logAd('Bridge status for interstitial', {
      bridgeExists: !!bridge,
      showInterstitialIfReady: typeof bridge?.showInterstitialIfReady,
    });

    if (bridge?.showInterstitialIfReady) {
      logAd('Calling showInterstitialIfReady');
      bridge.showInterstitialIfReady();
    } else {
      logAdError('Interstitial not available on bridge');
    }
  }

  async isAvailable(): Promise<boolean> {
    return isMedianOrGoNative() || this.isDevMode();
  }
  
  async debugBridgeStatus(): Promise<object> {
    const status = {
      windowMedian: typeof window !== 'undefined' ? !!window.median : false,
      windowGonative: typeof window !== 'undefined' ? !!window.gonative : false,
      medianAdmob: typeof window !== 'undefined' ? !!window.median?.admob : false,
      gonativeAdmob: typeof window !== 'undefined' ? !!window.gonative?.admob : false,
      bridgeAvailable: isMedianOrGoNative(),
      isMobile: isMobileDevice(),
      isDevMode: this.isDevMode(),
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'N/A',
      hostname: typeof window !== 'undefined' ? window.location.hostname : 'N/A',
    };
    
    logAd('=== BRIDGE STATUS DEBUG ===', status);
    return status;
  }
}

// Singleton instance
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
